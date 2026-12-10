"""Factory Flask et commandes locales de maintenance du portfolio."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import click
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from werkzeug.middleware.proxy_fix import ProxyFix

from app.config import get_config

db = SQLAlchemy()
migrate = Migrate()


def create_app(config=None):
    app = Flask(__name__)
    app.config.from_object(get_config())
    if isinstance(config, dict):
        app.config.update(config)
    elif config is not None:
        app.config.from_object(config)

    proxy_count = app.config.get('TRUST_PROXY_COUNT', 0)
    if not isinstance(proxy_count, int) or not 0 <= proxy_count <= 5:
        raise RuntimeError('TRUST_PROXY_COUNT doit être un entier entre 0 et 5.')
    if app.config.get('IS_PRODUCTION'):
        secret = app.config.get('SECRET_KEY', '')
        if len(secret) < 32 or secret.startswith(('dev-only', 'change-me')):
            raise RuntimeError('En production, définissez une SECRET_KEY aléatoire de 32 caractères minimum.')
        if not app.config['RATELIMIT_STORAGE_URI'].startswith(('redis://', 'rediss://')):
            raise RuntimeError('En production, configurez un stockage Redis partagé pour la limitation de débit.')
    if proxy_count:
        # À activer uniquement si les requêtes passent obligatoirement par un
        # nombre connu de proxys de confiance, jamais sur une API exposée directement.
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=proxy_count, x_proto=proxy_count, x_host=proxy_count)

    upload_folder = Path(app.config['UPLOAD_FOLDER'])
    if not upload_folder.is_absolute():
        upload_folder = Path(app.root_path).parent / upload_folder
    app.config['UPLOAD_FOLDER'] = str(upload_folder.resolve())

    CORS(app, origins=app.config['CORS_ORIGINS'])
    db.init_app(app)
    migrate.init_app(app, db)

    from app import models  # noqa: F401
    from app.middleware import init_rate_limiter
    from app.routes import register_blueprints
    from app.utils import ValidationError
    from app.utils.content import export_content, replace_content, seed_database

    limiter = init_rate_limiter(app)
    register_blueprints(app, limiter)

    @app.get('/api/health')
    def health():
        return jsonify({'status': 'ok', 'service': 'portfolio-api'})

    @app.get('/uploads/<path:filename>')
    def uploaded_file(filename):
        # Fichiers placés par le propriétaire sur le serveur ; aucun upload HTTP.
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    @app.after_request
    def security_headers(response):
        response.headers.setdefault('X-Content-Type-Options', 'nosniff')
        if request.path.startswith('/api/'):
            response.headers.setdefault('Cache-Control', 'no-store')
        return response

    @app.errorhandler(ValidationError)
    def validation_error(error):
        return jsonify({'error': str(error)}), 400

    @app.errorhandler(413)
    def too_large(_error):
        return jsonify({'error': 'Requête trop volumineuse.'}), 413

    @app.errorhandler(404)
    def not_found(_error):
        return jsonify({'error': 'Ressource introuvable.'}), 404

    @app.errorhandler(405)
    def method_not_allowed(_error):
        return jsonify({'error': 'Méthode non autorisée.'}), 405

    @app.errorhandler(429)
    def too_many(error):
        response = error.get_response()
        response.data = app.json.dumps({'error': 'Trop de requêtes, réessayez plus tard.'})
        response.content_type = 'application/json'
        return response

    @app.errorhandler(500)
    def server_error(_error):
        return jsonify({'error': 'Erreur interne du serveur.'}), 500

    @app.cli.command('seed')
    def seed():
        """Créer le profil et les données initiales, sans écraser une base existante."""
        try:
            created = seed_database()
        except ValidationError as exc:
            raise click.ClickException(str(exc)) from exc
        click.echo('Contenu initial créé.' if created else 'Profil existant : aucune donnée remplacée.')

    @app.cli.command('import-content')
    @click.argument('path', required=False, type=click.Path(exists=True, dir_okay=False, path_type=Path))
    @click.option('--yes', is_flag=True, help='Confirmer le remplacement des contenus publics.')
    def import_content(path, yes):
        """Remplacer le contenu public depuis PATH ; les messages restent intacts."""
        if not yes:
            click.confirm('Remplacer le profil, les projets, les compétences, les services et les formations ?', abort=True)
        try:
            replace_content(path or app.config['CONTENT_FILE'])
        except ValidationError as exc:
            raise click.ClickException(str(exc)) from exc
        click.echo('Contenu public importé. Les messages ont été conservés.')

    @app.cli.command('export-content')
    def export_public_content():
        """Écrire le contenu public en JSON sur la sortie standard, sans les messages."""
        click.echo(json.dumps(export_content(), ensure_ascii=False, indent=2))

    @app.cli.command('list-messages')
    @click.option('--unnotified', is_flag=True, help='Afficher uniquement les messages non transmis par SMTP.')
    def list_messages(unnotified):
        """Afficher les messages privés sur le serveur, jamais par une API publique."""
        from app.models import Message
        query = Message.query.order_by(Message.created_at.desc(), Message.id.desc())
        if unnotified:
            query = query.filter(Message.notified_at.is_(None))
        click.echo(json.dumps([item.to_dict() for item in query.all()], ensure_ascii=False, indent=2))

    @app.cli.command('retry-notifications')
    @click.option('--limit', default=20, type=click.IntRange(1, 100), show_default=True)
    def retry_notifications(limit):
        """Retenter l'envoi SMTP des messages non notifiés, depuis le serveur."""
        from app.models import Message
        from app.services.notifications import notify_message, smtp_is_configured
        if not smtp_is_configured():
            raise click.ClickException('Configurez d’abord le service SMTP chiffré.')
        pending = Message.query.filter(Message.notified_at.is_(None)).order_by(Message.id).limit(limit).all()
        succeeded = sum(1 for item in pending if notify_message(item))
        click.echo(f'{succeeded} notification(s) acceptée(s), {len(pending) - succeeded} en échec.')
        if succeeded != len(pending):
            raise click.ClickException('Certaines notifications restent à réessayer.')

    @app.cli.command('delete-message')
    @click.argument('message_id', type=click.IntRange(1))
    @click.option('--yes', is_flag=True, help='Confirmer la suppression.')
    def delete_message(message_id, yes):
        """Supprimer un message privé à la demande de son auteur."""
        from app.models import Message
        item = db.session.get(Message, message_id)
        if item is None:
            raise click.ClickException('Message introuvable.')
        if not yes:
            click.confirm(f'Supprimer définitivement le message {message_id} ?', abort=True)
        db.session.delete(item)
        db.session.commit()
        click.echo('Message supprimé.')

    @app.cli.command('purge-messages')
    @click.option('--older-than', default=365, type=click.IntRange(1), show_default=True, help='Âge minimal en jours.')
    @click.option('--yes', is_flag=True, help='Confirmer la suppression.')
    def purge_messages(older_than, yes):
        """Supprimer les messages plus anciens que la durée indiquée."""
        from app.models import Message
        cutoff = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=older_than)
        query = Message.query.filter(Message.created_at < cutoff)
        count = query.count()
        if not yes:
            click.confirm(f'Supprimer définitivement {count} message(s) de plus de {older_than} jours ?', abort=True)
        query.delete(synchronize_session=False)
        db.session.commit()
        click.echo(f'{count} message(s) supprimé(s).')

    return app

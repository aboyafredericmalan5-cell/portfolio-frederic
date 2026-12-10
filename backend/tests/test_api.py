"""Tests Flask isolés en SQLite : python -m pytest tests -q."""
import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from sqlalchemy import inspect

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app import create_app, db  # noqa: E402
from app.models import Education, Message, Profile, Project, Service, Setting, Skill  # noqa: E402


@pytest.fixture()
def app(tmp_path):
    application = create_app({
        'TESTING': True,
        'IS_PRODUCTION': False,
        'SECRET_KEY': 'secret-de-test-assez-long-pour-les-tests',
        'SQLALCHEMY_DATABASE_URI': 'sqlite:///:memory:',
        'UPLOAD_FOLDER': str(tmp_path / 'uploads'),
        'RATELIMIT_STORAGE_URI': 'memory://',
        'TRUST_PROXY_COUNT': 0,
        'SMTP_HOST': '', 'SMTP_USERNAME': '', 'SMTP_PASSWORD': '',
        'SMTP_FROM': '', 'SMTP_TO': '', 'SMTP_PORT': 587, 'SMTP_TIMEOUT': 8,
        'SMTP_SECURITY': 'starttls',
    })
    with application.app_context():
        db.create_all()
        result = application.test_cli_runner().invoke(args=['seed'])
        assert result.exit_code == 0, result.output
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def valid_message(**overrides):
    return {'name': 'Visiteur', 'email': 'visiteur@example.org', 'subject': 'Bonjour',
            'body': 'Je souhaite vous contacter.', **overrides}


def smtp_config(app):
    app.config.update(SMTP_HOST='smtp.example.test', SMTP_PORT=587, SMTP_SECURITY='starttls',
                      SMTP_USERNAME='compte@example.test', SMTP_PASSWORD='un-secret-de-test',
                      SMTP_FROM='compte@example.test', SMTP_TO='')


def test_multiple_factories_and_production_configuration(app):
    second = create_app({'TESTING': True, 'IS_PRODUCTION': False, 'RATELIMIT_STORAGE_URI': 'memory://',
                         'SQLALCHEMY_DATABASE_URI': 'sqlite:///:memory:'})
    assert second.test_client().get('/api/health').json['status'] == 'ok'
    assert app.test_client().get('/api/health').json['status'] == 'ok'
    with pytest.raises(RuntimeError, match='SECRET_KEY'):
        create_app({'IS_PRODUCTION': True, 'SECRET_KEY': 'change-me', 'RATELIMIT_STORAGE_URI': 'redis://localhost:6379/0'})
    with pytest.raises(RuntimeError, match='Redis'):
        create_app({'IS_PRODUCTION': True, 'SECRET_KEY': 'x' * 40, 'RATELIMIT_STORAGE_URI': 'memory://'})
    with pytest.raises(RuntimeError, match='TRUST_PROXY_COUNT'):
        create_app({'TRUST_PROXY_COUNT': -1})


def test_seeded_profile_and_content_are_honest(client):
    profile = client.get('/api/profile').json
    assert profile['full_name'] == 'MALAN ABOYA FRÉDÉRIC'
    assert profile['title'] == ''
    assert profile['email'] == 'aboyafredericmalan5@gmail.com'
    assert profile['phone'] == '0768083321'
    assert profile['location'] == '' and profile['availability'] == ''
    assert client.get('/api/projects').json == []
    assert client.get('/api/education').json == []
    assert len(client.get('/api/skills').json) == 10
    assert len(client.get('/api/services').json) == 3
    assert 'admins' not in inspect(db.engine).get_table_names()


def test_public_filters_and_security_headers(client):
    assert client.get('/api/projects?featured=true').json == []
    assert all(s['category'] == 'Backend' for s in client.get('/api/skills?category=Backend').json)
    health = client.get('/api/health')
    assert health.headers['X-Content-Type-Options'] == 'nosniff'
    assert health.headers['Cache-Control'] == 'no-store'


@pytest.mark.parametrize('method,path', [
    ('POST', '/api/auth/login'), ('GET', '/api/auth/me'), ('GET', '/api/stats'),
    ('POST', '/api/upload'), ('PUT', '/api/profile'), ('GET', '/api/messages'),
    ('POST', '/api/projects'), ('PUT', '/api/projects/1'), ('DELETE', '/api/projects/1'),
    ('POST', '/api/skills'), ('PUT', '/api/skills/1'), ('DELETE', '/api/skills/1'),
    ('POST', '/api/education'), ('PUT', '/api/education/1'), ('DELETE', '/api/education/1'),
    ('POST', '/api/services'), ('PUT', '/api/services/1'), ('DELETE', '/api/services/1'),
    ('PUT', '/api/settings'), ('PATCH', '/api/messages/1'), ('DELETE', '/api/messages/1'),
])
def test_administration_endpoints_do_not_exist_even_with_token(client, method, path):
    response = client.open(path, method=method, json={}, headers={'Authorization': 'Bearer ancien-jeton'})
    assert response.status_code in (404, 405)
    assert response.is_json


def test_contact_is_saved_but_does_not_pretend_smtp_was_sent(client):
    response = client.post('/api/messages', json=valid_message())
    assert response.status_code == 201
    assert response.json['notification_sent'] is False
    assert 'écrivez' in response.json['message']
    saved = Message.query.one()
    assert saved.body == 'Je souhaite vous contacter.'
    assert saved.notified_at is None
    assert client.get('/api/messages').status_code == 405


@pytest.mark.parametrize('payload', [
    {'name': '', 'email': 'a@example.org', 'body': 'x'},
    {'name': 'A', 'email': 'not-an-email', 'body': 'x'},
    {'name': 'A', 'email': 'evil@example.org\nBcc:other@example.org', 'body': 'x'},
    {'name': 'A', 'email': 'a@example.org', 'body': ''},
    {'name': 'A', 'email': 'a@example.org', 'body': 'x', 'subject': 'a' * 201},
    ['not', 'an', 'object'],
])
def test_invalid_contacts_are_rejected(client, payload):
    assert client.post('/api/messages', json=payload).status_code == 400
    assert Message.query.count() == 0


def test_request_size_and_rate_limiting(client):
    assert client.post('/api/messages', data='x' * 150_000, content_type='application/json').status_code == 413
    # La première requête trop grande compte aussi dans la limite.
    for _ in range(4):
        assert client.post('/api/messages', json=valid_message()).status_code == 201
    limited = client.post('/api/messages', json=valid_message())
    assert limited.status_code == 429 and limited.is_json
    assert int(limited.headers['Retry-After']) > 0
    assert Message.query.count() == 4


class FakeSMTP:
    instances = []
    fail = False

    def __init__(self, host, port, timeout, context=None):
        self.host, self.port, self.timeout, self.context = host, port, timeout, context
        self.calls = []
        self.message = None
        self.__class__.instances.append(self)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False

    def ehlo(self):
        self.calls.append('ehlo')

    def starttls(self, context):
        assert context.check_hostname
        self.calls.append('starttls')

    def login(self, username, password):
        assert username == 'compte@example.test' and password == 'un-secret-de-test'
        self.calls.append('login')

    def send_message(self, message):
        self.message = message
        if self.fail:
            raise OSError('ne pas afficher les détails ou le secret')
        return {}


def test_smtp_notification_is_encrypted_and_targets_profile(app, client, monkeypatch):
    from app.services import notifications
    smtp_config(app)
    FakeSMTP.instances.clear()
    FakeSMTP.fail = False
    monkeypatch.setattr(notifications.smtplib, 'SMTP', FakeSMTP)
    response = client.post('/api/messages', json=valid_message(subject='Ligne 1\nLigne 2'))
    assert response.status_code == 201 and response.json['notification_sent'] is True
    saved = Message.query.one()
    assert saved.notified_at is not None
    server = FakeSMTP.instances[-1]
    assert server.calls == ['ehlo', 'starttls', 'ehlo', 'login']
    assert server.message['To'] == 'aboyafredericmalan5@gmail.com'
    assert server.message['Reply-To'] == 'visiteur@example.org'
    assert server.message['Subject'] == 'Nouveau message du portfolio'
    assert 'Ligne 1\nLigne 2' in server.message.get_content()


def test_smtp_ssl_and_override_recipient(app, client, monkeypatch):
    from app.services import notifications
    smtp_config(app)
    app.config.update(SMTP_SECURITY='ssl', SMTP_PORT=465, SMTP_TO='autre@example.test')
    FakeSMTP.instances.clear()
    FakeSMTP.fail = False
    monkeypatch.setattr(notifications.smtplib, 'SMTP_SSL', FakeSMTP)
    response = client.post('/api/messages', json=valid_message())
    assert response.json['notification_sent'] is True
    server = FakeSMTP.instances[-1]
    assert server.context.check_hostname and 'starttls' not in server.calls
    assert server.message['To'] == 'autre@example.test'


def test_smtp_failure_keeps_message_and_retry_sends_only_pending(app, client, monkeypatch, caplog):
    from app.services import notifications
    smtp_config(app)
    FakeSMTP.instances.clear()
    FakeSMTP.fail = True
    monkeypatch.setattr(notifications.smtplib, 'SMTP', FakeSMTP)
    response = client.post('/api/messages', json=valid_message(body='texte privé'))
    assert response.json['notification_sent'] is False
    assert Message.query.one().notified_at is None
    assert 'texte privé' not in caplog.text and 'un-secret-de-test' not in caplog.text
    FakeSMTP.fail = False
    runner = app.test_cli_runner()
    result = runner.invoke(args=['retry-notifications'])
    assert result.exit_code == 0 and '1 notification' in result.output
    assert Message.query.one().notified_at is not None
    result = runner.invoke(args=['retry-notifications'])
    assert result.exit_code == 0 and '0 notification' in result.output


def test_smtp_is_never_silently_sent_without_tls(app, client, monkeypatch):
    from app.services import notifications
    smtp_config(app)
    app.config['SMTP_SECURITY'] = 'none'
    monkeypatch.setattr(notifications.smtplib, 'SMTP', lambda *a, **kw: pytest.fail('SMTP non chiffré'))
    response = client.post('/api/messages', json=valid_message())
    assert response.json['notification_sent'] is False
    result = app.test_cli_runner().invoke(args=['retry-notifications'])
    assert result.exit_code != 0 and 'SMTP' in result.output


def test_message_maintenance_is_local(app, client):
    old = Message(**valid_message(), created_at=datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=400))
    recent = Message(**valid_message(body='Message récent'))
    db.session.add_all([old, recent]); db.session.commit()
    runner = app.test_cli_runner()
    listing = runner.invoke(args=['list-messages', '--unnotified'])
    assert listing.exit_code == 0 and 'Message récent' in listing.output
    aborted = runner.invoke(args=['purge-messages', '--older-than', '365'], input='n\n')
    assert aborted.exit_code != 0 and Message.query.count() == 2
    result = runner.invoke(args=['purge-messages', '--older-than', '365', '--yes'])
    assert result.exit_code == 0 and Message.query.count() == 1
    remaining = Message.query.one().id
    result = runner.invoke(args=['delete-message', str(remaining), '--yes'])
    assert result.exit_code == 0 and Message.query.count() == 0


def test_seed_is_idempotent_and_never_reintroduces_removed_demo(app, client):
    Project.query.delete(); Education.query.delete(); db.session.commit()
    result = app.test_cli_runner().invoke(args=['seed'])
    assert result.exit_code == 0 and 'aucune donnée remplacée' in result.output
    assert client.get('/api/projects').json == [] and client.get('/api/education').json == []


def test_seed_still_works_after_getting_profile_on_empty_db(app, client):
    for model in [Profile, Skill, Project, Service, Education]:
        model.query.delete()
    db.session.commit()
    fallback = client.get('/api/profile').json
    assert fallback['full_name'] == 'MALAN ABOYA FRÉDÉRIC'
    assert fallback['phone'] == '0768083321'
    assert Profile.query.count() == 0
    assert app.test_cli_runner().invoke(args=['seed']).exit_code == 0
    assert Profile.query.count() == 1 and Skill.query.count() == 10


def test_import_content_is_atomic_and_preserves_messages(app, client, tmp_path):
    source = Path(app.config['CONTENT_FILE'])
    data = json.loads(source.read_text(encoding='utf-8'))
    db.session.add(Message(**valid_message())); db.session.commit()
    data['profile']['full_name'] = 'Nom de test'
    data['profile']['title'] = 'Titre libre'
    data['projects'] = [{'title': 'Projet réel', 'tech_stack': 'Python', 'featured': True}]
    data['education'] = [{'degree': 'Licence', 'school': 'École', 'start_year': 2020, 'end_year': 2022}]
    path = tmp_path / 'content.json'
    path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    runner = app.test_cli_runner()
    aborted = runner.invoke(args=['import-content', str(path)], input='n\n')
    assert aborted.exit_code != 0 and client.get('/api/profile').json['full_name'] == 'MALAN ABOYA FRÉDÉRIC'
    result = runner.invoke(args=['import-content', str(path), '--yes'])
    assert result.exit_code == 0, result.output
    assert client.get('/api/profile').json['title'] == 'Titre libre'
    assert client.get('/api/projects').json[0]['title'] == 'Projet réel'
    assert client.get('/api/education').json[0]['degree'] == 'Licence'
    assert Message.query.count() == 1
    # Une erreur en fin de fichier ne doit rien modifier, même les champs valides.
    data['profile']['full_name'] = 'Ne doit pas être enregistré'
    data['education'][0]['end_year'] = 2019
    path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    result = runner.invoke(args=['import-content', str(path), '--yes'])
    assert result.exit_code != 0 and 'précéder' in result.output
    assert client.get('/api/profile').json['full_name'] == 'Nom de test'
    assert client.get('/api/projects').json[0]['title'] == 'Projet réel'
    assert Message.query.count() == 1


@pytest.mark.parametrize('field,value', [
    ('photo_url', 'javascript:alert(1)'), ('website', 'javascript:alert(1)'),
    ('email', 'bad-email'), ('full_name', ''), ('title', 'a' * 201),
])
def test_import_rejects_unsafe_profile_values_without_changing_db(app, client, tmp_path, field, value):
    data = json.loads(Path(app.config['CONTENT_FILE']).read_text(encoding='utf-8'))
    data['profile'][field] = value
    path = tmp_path / 'bad.json'
    path.write_text(json.dumps(data), encoding='utf-8')
    result = app.test_cli_runner().invoke(args=['import-content', str(path), '--yes'])
    assert result.exit_code != 0
    assert client.get('/api/profile').json['email'] == 'aboyafredericmalan5@gmail.com'


def test_export_public_content_never_contains_messages_and_can_be_reimported(app, tmp_path):
    db.session.add(Message(**valid_message(body='Ne pas exporter ce message privé')))
    db.session.commit()
    runner = app.test_cli_runner()
    result = runner.invoke(args=['export-content'])
    assert result.exit_code == 0 and 'Ne pas exporter ce message privé' not in result.output
    payload = json.loads(result.output)
    assert payload['profile']['email'] == 'aboyafredericmalan5@gmail.com'
    assert 'messages' not in payload and 'legal' in payload
    path = tmp_path / 'export.json'
    path.write_text(result.output, encoding='utf-8')
    assert runner.invoke(args=['import-content', str(path), '--yes']).exit_code == 0
    assert Message.query.count() == 1


def test_only_allowlisted_settings_are_public(client):
    db.session.add(Setting(key='legacy_secret', value='ne-pas-diffuser'))
    db.session.commit()
    result = client.get('/api/settings').json
    assert result['contact_email'] == 'aboyafredericmalan5@gmail.com'
    assert 'legacy_secret' not in result and 'ne-pas-diffuser' not in str(result)


def test_real_local_smtp_starttls_with_certificate_and_login(app, client, tmp_path, monkeypatch):
    """Serveur SMTP isolé : aucune connexion à Internet ni envoi réel."""
    import ipaddress
    import socket
    import ssl
    from email import policy
    from email.parser import BytesParser

    from aiosmtpd.controller import Controller
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.x509.oid import NameOID

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'localhost')])
    now = datetime.now(timezone.utc)
    certificate = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
        .serial_number(x509.random_serial_number()).not_valid_before(now - timedelta(minutes=1))
        .not_valid_after(now + timedelta(days=1))
        .add_extension(x509.SubjectAlternativeName([x509.DNSName('localhost'),
                      x509.IPAddress(ipaddress.ip_address('127.0.0.1'))]), critical=False)
        .sign(key, hashes.SHA256()))
    cert_path, key_path = tmp_path / 'cert.pem', tmp_path / 'key.pem'
    cert_path.write_bytes(certificate.public_bytes(serialization.Encoding.PEM))
    key_path.write_bytes(key.private_bytes(serialization.Encoding.PEM,
        serialization.PrivateFormat.TraditionalOpenSSL, serialization.NoEncryption()))
    monkeypatch.setenv('SSL_CERT_FILE', str(cert_path))
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(cert_path, key_path)

    class Inbox:
        received = []
        async def handle_DATA(self, server, session, envelope):
            self.received.append((session.authenticated, envelope.rcpt_tos, envelope.content))
            return '250 OK'

    # Le port n'est accessible qu'en local et disparaît à la fin du test.
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    inbox = Inbox()
    controller = Controller(inbox, hostname='127.0.0.1', port=port, tls_context=tls,
        require_starttls=True, auth_required=True, auth_require_tls=True,
        auth_callback=lambda mechanism, login, password: login == b'user@example.test' and password == b'localtest')
    controller.start()
    try:
        app.config.update(SMTP_HOST='localhost', SMTP_PORT=port, SMTP_SECURITY='starttls',
            SMTP_USERNAME='user@example.test', SMTP_PASSWORD='localtest',
            SMTP_FROM='user@example.test', SMTP_TO='recipient@example.test')
        response = client.post('/api/messages', json=valid_message())
        assert response.status_code == 201 and response.json['notification_sent'] is True
        assert Message.query.one().notified_at is not None
        authenticated, recipients, raw = inbox.received[0]
        assert authenticated and recipients == ['recipient@example.test']
        mail = BytesParser(policy=policy.default).parsebytes(raw)
        assert mail['Reply-To'] == 'visiteur@example.org'
        assert 'Je souhaite vous contacter.' in mail.get_body().get_content()
    finally:
        controller.stop()

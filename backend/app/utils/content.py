"""Lecture et validation du contenu éditable, sans point d'administration HTTP."""
import json
from pathlib import Path

from flask import current_app

from app import db
from app.models import Education, Profile, Project, Service, Setting, Skill
from app.utils import ValidationError, boolean_value, integer_value, is_valid_email, text_value, valid_url


MODELS = {'skills': Skill, 'services': Service, 'projects': Project, 'education': Education}


def _object(value, label):
    if not isinstance(value, dict):
        raise ValidationError(f"'{label}' doit être un objet.")
    return value


def _items(payload, field):
    value = payload.get(field)
    if not isinstance(value, list) or len(value) > 500:
        raise ValidationError(f"'{field}' doit être une liste de 500 éléments maximum.")
    return [_object(item, field) for item in value]


def _texts(data, specs, required=()):
    return {field: text_value(data, field, limit, required=field in required)
            for field, limit in specs.items()}


def _order(data, index):
    return integer_value(data, 'sort_order', default=index, minimum=0, maximum=2_147_483_647)


def normalize_content(payload):
    """Valide toutes les données avant toute modification de la base."""
    _object(payload, 'contenu')
    profile_data = _object(payload.get('profile'), 'profile')
    profile = _texts(profile_data, {
        'full_name': 150, 'title': 200, 'bio': 10000, 'email': 255,
        'phone': 50, 'location': 150, 'availability': 100,
    }, required=('full_name', 'email'))
    profile['title'] = profile['title'] or ''
    if profile['email'] and not is_valid_email(profile['email']):
        raise ValidationError("L'adresse email du profil est invalide.")
    for field in ('website', 'github_url', 'linkedin_url', 'twitter_url', 'photo_url'):
        profile[field] = valid_url(profile_data, field, allow_upload=(field == 'photo_url'))

    skills = []
    for index, item in enumerate(_items(payload, 'skills'), 1):
        row = _texts(item, {'name': 100, 'category': 50, 'icon': 100}, required=('name', 'category'))
        row['level'] = integer_value(item, 'level', default=0, minimum=0, maximum=100)
        row['sort_order'] = _order(item, index)
        skills.append(row)

    projects = []
    for index, item in enumerate(_items(payload, 'projects'), 1):
        row = _texts(item, {'title': 200, 'description': 5000, 'tech_stack': 500}, required=('title',))
        for field in ('image_url', 'demo_url', 'repo_url'):
            row[field] = valid_url(item, field, allow_upload=(field == 'image_url'))
        row['featured'] = boolean_value(item, 'featured', default=False)
        row['sort_order'] = _order(item, index)
        projects.append(row)

    services = []
    for index, item in enumerate(_items(payload, 'services'), 1):
        row = _texts(item, {'title': 200, 'description': 5000, 'icon': 100}, required=('title',))
        row['sort_order'] = _order(item, index)
        services.append(row)

    education = []
    for index, item in enumerate(_items(payload, 'education'), 1):
        row = _texts(item, {'degree': 200, 'school': 200, 'description': 5000}, required=('degree', 'school'))
        for field in ('start_year', 'end_year'):
            row[field] = integer_value(item, field, minimum=1000, maximum=9999)
        if row['start_year'] and row['end_year'] and row['end_year'] < row['start_year']:
            raise ValidationError("L'année de fin ne peut pas précéder l'année de début.")
        row['sort_order'] = _order(item, index)
        education.append(row)

    legal = payload.get('legal', {})
    _object(legal, 'legal')
    for field in ('host_name', 'host_address'):
        text_value(legal, field, 500)
    valid_url(legal, 'host_website')
    return {'profile': profile, 'skills': skills, 'projects': projects,
            'services': services, 'education': education}


def load_content(path=None):
    source = Path(path or current_app.config['CONTENT_FILE'])
    try:
        if source.stat().st_size > 1_000_000:
            raise ValidationError('Le fichier de contenu dépasse 1 Mo.')
        return normalize_content(json.loads(source.read_text(encoding='utf-8')))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValidationError('Impossible de lire le fichier de contenu JSON.') from exc


def seed_database():
    """Initialise seulement si aucun profil n'existe ; ne remplace jamais les données."""
    if Profile.query.first():
        return False
    content = load_content()
    db.session.add(Profile(**content['profile']))
    for key, model in MODELS.items():
        if not model.query.first():
            db.session.add_all(model(**row) for row in content[key])
    for key, value in [('site_title', 'Portfolio — ' + content['profile']['full_name']),
                       ('contact_email', content['profile']['email'] or '')]:
        if not Setting.query.filter_by(key=key).first():
            db.session.add(Setting(key=key, value=value))
    db.session.commit()
    return True


def replace_content(path):
    """Remplace seulement le contenu public, en une transaction ; jamais les messages."""
    content = load_content(path)  # validation complète avant toute écriture
    try:
        profile = Profile.query.order_by(Profile.id).first()
        if profile is None:
            profile = Profile(**content['profile'])
            db.session.add(profile)
        else:
            for key, value in content['profile'].items():
                setattr(profile, key, value)
        for key, model in MODELS.items():
            model.query.delete(synchronize_session=False)
            db.session.add_all(model(**row) for row in content[key])
        contact = Setting.query.filter_by(key='contact_email').first()
        if contact:
            contact.value = content['profile']['email'] or ''
        db.session.commit()
    except Exception:
        db.session.rollback()
        raise


def export_content():
    """Exporte les données publiques courantes, sans les messages privés."""
    from app.services import get_profile
    fields = {
        'profile': ('full_name', 'title', 'bio', 'photo_url', 'email', 'phone', 'location', 'website', 'github_url', 'linkedin_url', 'twitter_url', 'availability'),
        'skills': ('name', 'category', 'level', 'icon', 'sort_order'),
        'services': ('title', 'description', 'icon', 'sort_order'),
        'projects': ('title', 'description', 'tech_stack', 'featured', 'image_url', 'demo_url', 'repo_url', 'sort_order'),
        'education': ('degree', 'school', 'start_year', 'end_year', 'description', 'sort_order'),
    }
    profile = get_profile()
    result = {'profile': {key: getattr(profile, key) for key in fields['profile']}}
    for name, model in MODELS.items():
        result[name] = [{key: getattr(item, key) for key in fields[name]}
                        for item in model.query.order_by(model.sort_order, model.id).all()]
    try:
        source = json.loads(Path(current_app.config['CONTENT_FILE']).read_text(encoding='utf-8'))
        result['legal'] = source.get('legal', {}) if isinstance(source, dict) else {}
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        result['legal'] = {}
    return result

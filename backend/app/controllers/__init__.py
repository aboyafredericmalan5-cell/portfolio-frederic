"""Contrôleurs HTTP publics : lectures et formulaire de contact uniquement."""
from flask import jsonify, request

from app.models import Education, Service, Setting
from app.services import create_message, get_profile, list_projects, list_skills
from app.services.notifications import notify_message
from app.utils import ValidationError, is_valid_email, json_data, text_value


def get_profile_route():
    return jsonify(get_profile().to_dict())


def get_projects():
    featured = request.args.get('featured', '').lower() in ('1', 'true')
    return jsonify([item.to_dict() for item in list_projects(featured)])


def get_skills():
    return jsonify([item.to_dict() for item in list_skills(request.args.get('category'))])


def get_education():
    return jsonify([item.to_dict() for item in Education.query.order_by(Education.sort_order, Education.id).all()])


def get_services():
    return jsonify([item.to_dict() for item in Service.query.order_by(Service.sort_order, Service.id).all()])


def get_settings():
    # Les éventuels anciens paramètres privés ne sont jamais exposés.
    public = Setting.query.filter(Setting.key.in_(('site_title', 'contact_email'))).all()
    return jsonify({item.key: item.value for item in public})


def send_message():
    data = json_data()
    name = text_value(data, 'name', 150, required=True)
    email = text_value(data, 'email', 255, required=True)
    subject = text_value(data, 'subject', 200)
    body = text_value(data, 'body', 10000, required=True)
    if not is_valid_email(email):
        raise ValidationError('Adresse email invalide.')
    message = create_message(name, email, subject, body)
    sent = notify_message(message)
    if sent:
        response = 'Votre message est enregistré et transmis au service de messagerie. Merci !'
    else:
        response = ('Votre message est enregistré. Pour garantir sa réception, '
                    'écrivez aussi directement à l’adresse indiquée ci-contre.')
    return jsonify({'message': response, 'notification_sent': sent}), 201

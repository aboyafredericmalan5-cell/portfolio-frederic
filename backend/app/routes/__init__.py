"""API publique : aucune route de connexion ou de gestion en ligne."""
from flask import Blueprint
from app import controllers as c


def register_blueprints(app, limiter):
    api = Blueprint('api', __name__, url_prefix='/api')
    api.add_url_rule('/profile', 'get_profile', c.get_profile_route, methods=['GET'])
    api.add_url_rule('/projects', 'get_projects', c.get_projects, methods=['GET'])
    api.add_url_rule('/skills', 'get_skills', c.get_skills, methods=['GET'])
    api.add_url_rule('/education', 'get_education', c.get_education, methods=['GET'])
    api.add_url_rule('/services', 'get_services', c.get_services, methods=['GET'])
    api.add_url_rule('/settings', 'get_settings', c.get_settings, methods=['GET'])
    api.add_url_rule('/messages', 'send_message', limiter.limit('5 per minute')(c.send_message), methods=['POST'])
    app.register_blueprint(api)

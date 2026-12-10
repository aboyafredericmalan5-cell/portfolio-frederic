"""Services métier du portfolio public."""
from app import db
from app.models import Message, Profile, Project, Skill


def get_profile():
    # Ne pas créer automatiquement de profil : la commande seed reste idempotente.
    return Profile.query.order_by(Profile.id).first() or Profile(
        full_name='MALAN ABOYA FRÉDÉRIC', title='', email='aboyafredericmalan5@gmail.com', phone='0768083321'
    )


def list_projects(featured_only=False):
    query = Project.query
    if featured_only:
        query = query.filter(Project.featured.is_(True))
    return query.order_by(Project.sort_order, Project.id).all()


def list_skills(category=None):
    query = Skill.query
    if category:
        query = query.filter(Skill.category == category)
    return query.order_by(Skill.sort_order, Skill.id).all()


def create_message(name, email, subject, body):
    message = Message(name=name, email=email, subject=subject, body=body)
    db.session.add(message)
    db.session.commit()
    return message

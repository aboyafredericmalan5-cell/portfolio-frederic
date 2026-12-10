"""Retirer les comptes administrateurs et suivre les notifications.

Revision ID: 41f986b6a3d2
Revises: 11e0b0c8a461

La suppression des comptes est irréversible : sauvegarder la base avant migration.
Les profils, projets, compétences et messages ne sont pas supprimés.
"""
from alembic import op
import sqlalchemy as sa

revision = '41f986b6a3d2'
down_revision = '11e0b0c8a461'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('messages', sa.Column('notified_at', sa.DateTime(), nullable=True))
    op.drop_table('admins')


def downgrade():
    # Cette table est recréée vide : les anciens mots de passe ne sont pas récupérables.
    op.create_table(
        'admins',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('email', sa.String(255), nullable=False, unique=True),
        sa.Column('password_hash', sa.String(255), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('(CURRENT_TIMESTAMP)')),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('(CURRENT_TIMESTAMP)')),
    )
    op.drop_column('messages', 'notified_at')

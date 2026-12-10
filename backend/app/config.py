"""Configuration Flask depuis les variables d'environnement."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
CONTENT_FILE = BASE_DIR.parent / 'frontend' / 'src' / 'content' / 'portfolio.json'


class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-only-change-me')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL', 'sqlite:///' + str(BASE_DIR / 'portfolio.db'))
    SQLALCHEMY_ENGINE_OPTIONS = {'pool_pre_ping': True}
    CORS_ORIGINS = [item.strip() for item in os.getenv(
        'CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173'
    ).split(',') if item.strip()]
    CONTENT_FILE = os.getenv('CONTENT_FILE', str(CONTENT_FILE))
    UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', str(BASE_DIR / 'uploads'))
    MAX_CONTENT_LENGTH = 128 * 1024  # les seules écritures HTTP sont des messages texte
    RATELIMIT_STORAGE_URI = os.getenv('RATELIMIT_STORAGE_URI', 'memory://')
    RATELIMIT_HEADERS_ENABLED = True
    TRUST_PROXY_COUNT = int(os.getenv('TRUST_PROXY_COUNT', '0'))
    SMTP_HOST = os.getenv('SMTP_HOST', '').strip()
    SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
    SMTP_SECURITY = os.getenv('SMTP_SECURITY', 'starttls').strip().lower()
    SMTP_USERNAME = os.getenv('SMTP_USERNAME', '').strip()
    SMTP_PASSWORD = os.getenv('SMTP_PASSWORD', '')
    SMTP_FROM = os.getenv('SMTP_FROM', '').strip()
    SMTP_TO = os.getenv('SMTP_TO', '').strip()
    SMTP_TIMEOUT = int(os.getenv('SMTP_TIMEOUT', '8'))


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False
    IS_PRODUCTION = True


def get_config():
    return ProductionConfig if os.getenv('FLASK_ENV', 'development').lower() == 'production' else DevelopmentConfig

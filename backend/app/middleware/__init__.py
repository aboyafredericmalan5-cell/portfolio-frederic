"""Limitation de débit partagée en production (Redis)."""
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address


def init_rate_limiter(app):
    # Une instance par application, y compris dans les tests/factories multiples.
    return Limiter(
        key_func=get_remote_address,
        app=app,
        storage_uri=app.config['RATELIMIT_STORAGE_URI'],
        default_limits=[],
        headers_enabled=True,
    )

"""Validation des données d'entrée de l'API."""
import re
from urllib.parse import urlsplit

from flask import request

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
LOCAL_IMAGE_RE = re.compile(r"^/uploads/images/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|gif)$", re.I)
PUBLIC_IMAGE_RE = re.compile(r"^/(?:images|demo)/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|gif)$", re.I)


class ValidationError(ValueError):
    """Erreur de validation à renvoyer au client avec le statut 400."""


def json_data():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ValidationError("Le corps de la requête doit être un objet JSON valide.")
    return data


def text_value(data, field, max_len, *, required=False, default=None):
    if field not in data or data[field] is None:
        if required:
            raise ValidationError(f"Le champ '{field}' est requis.")
        return default
    value = data[field]
    if not isinstance(value, str):
        raise ValidationError(f"Le champ '{field}' doit être du texte.")
    value = value.strip()
    if required and not value:
        raise ValidationError(f"Le champ '{field}' est requis.")
    if len(value) > max_len:
        raise ValidationError(f"Le champ '{field}' ne peut pas dépasser {max_len} caractères.")
    return value


def integer_value(data, field, *, default=None, minimum=None, maximum=None):
    value = data.get(field, default)
    if value is None or value == "":
        return default
    text = str(value).strip()
    if isinstance(value, bool) or not re.fullmatch(r"-?\d+", text) or len(text.lstrip('-')) > 10:
        raise ValidationError(f"Le champ '{field}' doit être un nombre entier.")
    number = int(text)
    if (minimum is not None and number < minimum) or (maximum is not None and number > maximum):
        raise ValidationError(f"Le champ '{field}' doit être entre {minimum} et {maximum}.")
    return number


def boolean_value(data, field, *, default=False):
    value = data.get(field, default)
    if not isinstance(value, bool):
        raise ValidationError(f"Le champ '{field}' doit être un booléen.")
    return value


def is_valid_email(value):
    return isinstance(value, str) and bool(EMAIL_RE.fullmatch(value.strip()))


def is_valid_url(value, *, allow_upload=False):
    if not value:
        return True
    if not isinstance(value, str) or any(c.isspace() or ord(c) < 32 for c in value):
        return False
    if allow_upload and (LOCAL_IMAGE_RE.fullmatch(value) or PUBLIC_IMAGE_RE.fullmatch(value)):
        return True
    try:
        parts = urlsplit(value)
        return parts.scheme.lower() in {"http", "https"} and bool(parts.netloc and parts.hostname)
    except ValueError:
        return False


def valid_url(data, field, *, allow_upload=False):
    value = text_value(data, field, 500)
    if value and not is_valid_url(value, allow_upload=allow_upload):
        raise ValidationError(f"URL invalide pour '{field}' (utilisez http ou https).")
    return value

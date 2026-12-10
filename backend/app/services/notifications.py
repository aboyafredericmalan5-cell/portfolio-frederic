"""Notification SMTP chiffrée ; un échec ne supprime jamais le message enregistré."""
import smtplib
import ssl
from datetime import datetime, timezone
from email.message import EmailMessage

from flask import current_app

from app import db
from app.services import get_profile
from app.utils import is_valid_email


def smtp_is_configured():
    cfg = current_app.config
    sender = cfg.get('SMTP_FROM') or cfg.get('SMTP_USERNAME')
    recipient = cfg.get('SMTP_TO') or get_profile().email
    return bool(
        cfg.get('SMTP_HOST') and cfg.get('SMTP_USERNAME') and cfg.get('SMTP_PASSWORD')
        and is_valid_email(sender) and is_valid_email(recipient)
        and cfg.get('SMTP_SECURITY') in ('ssl', 'starttls')
        and 1 <= cfg.get('SMTP_PORT', 0) <= 65535
        and 1 <= cfg.get('SMTP_TIMEOUT', 0) <= 60
    )


def notify_message(message):
    """Retourne True seulement après acceptation SMTP ; une reprise peut être nécessaire."""
    cfg = current_app.config
    if not smtp_is_configured():
        current_app.logger.warning('Notification non envoyée : service SMTP non configuré.')
        return False

    recipient = cfg.get('SMTP_TO') or get_profile().email
    mail = EmailMessage()
    mail['Subject'] = 'Nouveau message du portfolio'
    mail['From'] = cfg.get('SMTP_FROM') or cfg['SMTP_USERNAME']
    mail['To'] = recipient
    # L'adresse a été validée par l'API ; les champs libres restent dans le corps.
    mail['Reply-To'] = message.email
    mail.set_content(
        f"Nouveau message reçu sur le portfolio.\n\nNom : {message.name}\n"
        f"Email : {message.email}\nObjet : {message.subject or '(non précisé)'}\n\n{message.body}\n"
    )
    try:
        context = ssl.create_default_context()
        host, port, timeout = cfg['SMTP_HOST'], cfg['SMTP_PORT'], cfg['SMTP_TIMEOUT']
        if cfg['SMTP_SECURITY'] == 'ssl':
            connection = smtplib.SMTP_SSL(host, port, timeout=timeout, context=context)
        else:
            connection = smtplib.SMTP(host, port, timeout=timeout)
        with connection as server:
            if cfg['SMTP_SECURITY'] == 'starttls':
                server.ehlo()
                server.starttls(context=context)
                server.ehlo()
            server.login(cfg['SMTP_USERNAME'], cfg['SMTP_PASSWORD'])
            rejected = server.send_message(mail)
            if rejected:
                current_app.logger.warning('Le serveur SMTP a refusé le destinataire.')
                return False
    except (OSError, smtplib.SMTPException, ValueError):
        # Aucun détail du message ou identifiant de connexion dans les journaux.
        current_app.logger.warning('Notification non envoyée : erreur du service SMTP.')
        return False

    message.notified_at = datetime.now(timezone.utc).replace(tzinfo=None)
    db.session.commit()
    return True

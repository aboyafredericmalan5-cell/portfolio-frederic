"""Point d'entrée — lancement du serveur Flask."""
import os

from dotenv import load_dotenv

load_dotenv()

from app import create_app, db  # noqa: E402

app = create_app()

if __name__ == "__main__":
    if app.debug:
        with app.app_context():
            db.create_all()  # dépannage en développement uniquement ; préférer les migrations
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_ENV", "development") == "development",
    )

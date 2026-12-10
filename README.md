# Portfolio — MALAN ABOYA FRÉDÉRIC

Portfolio en français, responsive, construit avec **React, Python/Flask, SQLAlchemy et MySQL**. Les coordonnées de contact fournies sont `aboyafredericmalan5@gmail.com` et `0768083321`. Le site public et les pages légales sont accessibles sans compte. **La connexion, le tableau de bord et les API d'administration ont été supprimés à la demande du propriétaire.** Il n'existe plus d'interface web pour modifier les contenus ni lire les messages.

Le contenu est modifié à partir d'un fichier JSON et de commandes exécutées sur la machine du propriétaire. Les projets et formations fictifs ont été retirés ; le projet présenté est le portfolio lui-même. Les compétences et services déjà présents ont été conservés, mais doivent être confirmés par le propriétaire. Les anciens pourcentages de compétences ne sont plus affichés. Le CV PDF reprend les informations actuellement disponibles : il reste à compléter avec le vrai parcours, les formations et les autres réalisations.

> **Avant publication :** choisir l'hébergeur et le domaine, configurer sa base MySQL et un service d'envoi SMTP, renseigner les coordonnées de l'hébergeur, vérifier les textes légaux et compléter les informations personnelles. Le site n'est pas publié automatiquement par cette archive.

## Fonctions

- Site monopage : présentation, compétences filtrables, services, projets, formations et contact ; navigation mobile et thèmes clair/sombre.
- Nom, email, contenu de secours et CV PDF personnalisés. Le bouton PDF fonctionne même lorsque l'API est momentanément indisponible, si le site et ses fichiers sont chargés.
- Pages « Mentions légales » et « Politique de confidentialité » reliées au pied de page et au formulaire. Ce sont des modèles à compléter et à faire vérifier selon la situation et la législation applicable.
- API REST Flask : lecture des contenus et réception des messages. Aucun endpoint HTTP de consultation des messages ou de modification du contenu.
- Les messages sont enregistrés en base. Si SMTP chiffré est correctement configuré, une notification est transmise au service de messagerie ; sinon le visiteur est invité à écrire directement à l'adresse affichée. L'acceptation par le serveur SMTP ne garantit pas l'arrivée en boîte de réception.
- Limite anti-abus : mémoire en développement, Redis partagé obligatoire en production. Pas de suivi publicitaire ni d'outil de mesure d'audience dans la configuration fournie.

## Structure

```text
portfolio/
├── backend/
│   ├── app/                  # API Flask, modèles, validation, SMTP, commandes locales
│   ├── migrations/           # migrations Alembic / Flask-Migrate
│   ├── tests/                # tests API et SMTP chiffré sur serveur local isolé
│   ├── .env.example          # configuration de développement, sans secret
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/content/portfolio.json   # contenu commun à la base initiale et au mode secours
│   ├── public/images/              # photo et images ajoutées par le propriétaire
│   ├── src/                        # pages et composants React
│   ├── tests/                      # tests navigateur Playwright
│   └── package.json
├── database/schema.sql       # schéma MySQL complet pour une base vide uniquement
├── deploy/                   # Dockerfiles, Caddy HTTPS, script de sauvegarde
├── compose.yaml              # MySQL, Redis, Flask/Gunicorn et site/Caddy
├── .env.production.example
└── README.md
```

Le backend applicatif est exclusivement écrit en Python/Flask ; PHP figure seulement parmi les compétences conservées, pas dans la logique du site.

## Installation en local

### Prérequis

Python 3.11 ou plus récent ; Node.js 20.19+ dans la série 20 ou 22.12+ ; npm ; MySQL 8 pour la configuration cible. SQLite reste possible pour une démonstration locale. Sous Windows, adapter les commandes d'activation et de copie.

### 1. Créer une base MySQL vide

Dans MySQL, avec un compte habilité :

```sql
CREATE DATABASE portfolio_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'portfolio'@'localhost' IDENTIFIED BY 'un_mot_de_passe_fort_a_changer';
GRANT ALL PRIVILEGES ON portfolio_db.* TO 'portfolio'@'localhost';
```

Choisir son propre mot de passe. MySQL 8 `caching_sha2_password` est pris en charge par `PyMySQL[rsa]`.

### 2. Installer et lancer Flask

```bash
cd backend
python -m venv .venv
source .venv/bin/activate              # Windows PowerShell : .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env                    # Windows : copy .env.example .env
```

Modifier `backend/.env`, notamment :

```dotenv
FLASK_ENV=development
DATABASE_URL=mysql+pymysql://portfolio:VOTRE_MOT_DE_PASSE@localhost:3306/portfolio_db?charset=utf8mb4
SECRET_KEY=une-cle-aleatoire-a-remplacer
RATELIMIT_STORAGE_URI=memory://
TRUST_PROXY_COUNT=0
```

Encoder dans l'URL les caractères spéciaux du mot de passe (par exemple `@` devient `%40`). Ne jamais publier le fichier `.env`. Pour une démo locale sans MySQL, utiliser `DATABASE_URL=sqlite:///portfolio.db` : la base relative sera créée dans `backend/instance/`.

```bash
flask --app run db upgrade     # créer/mettre à jour le schéma
flask --app run seed           # remplir seulement si aucun profil n'existe
python run.py                  # API de développement, port 5000
```

Le dépôt de migrations existe déjà : **ne pas** lancer `flask db init`. `seed` ne remplace pas une base déjà personnalisée et ne recrée pas les rubriques volontairement vides. `database/schema.sql` est une alternative à `db upgrade` **uniquement pour une base MySQL vide** ; il contient déjà la version de migration. Après import, exécuter `seed`.

**Mise à niveau depuis l'ancienne version avec administration :** sauvegarder d'abord la base et les fichiers. La migration `41f986b6a3d2` supprime définitivement la table des comptes administrateurs et ajoute le suivi des notifications. Les profils, projets, compétences, services, formations et messages existants ne sont pas effacés. Si vous voulez remplacer les anciens exemples par le nouveau fichier de contenu, utilisez ensuite explicitement `import-content` après sauvegarde.

### 3. Installer et lancer React

Dans un second terminal :

```bash
cd frontend
npm ci
npm run dev
```

Ouvrir l'adresse affichée par Vite, généralement `http://localhost:5173`. Vite relaie `/api` et `/uploads` vers Flask sur le port 5000. Le frontend utilise Fetch, sans dépendre d'une API PHP.

## Modifier le contenu sans administration

Le fichier de référence est `frontend/src/content/portfolio.json`. Il contient le profil, les compétences, services, projets, formations et coordonnées de l'hébergeur. N'ajouter que des informations vérifiées. Le champ `title` peut rester vide pour ne pas afficher de titre professionnel. Les pourcentages `level` sont conservés en base pour compatibilité mais ne sont pas affichés.

Pour exporter d'abord le contenu public actuellement enregistré, sans les messages :

```bash
cd backend
flask --app run export-content > ../contenu-exporte.json
```

Conserver ce fichier et une sauvegarde de la base. Modifier ensuite `frontend/src/content/portfolio.json` ; pour y réinjecter la base de données active :

```bash
cd backend
flask --app run import-content              # demande confirmation
# ou : flask --app run import-content --yes
```

La commande valide d'abord tout le fichier, puis remplace **en une transaction** le profil et les listes de projets, compétences, services et formations. Elle ne supprime pas les messages. Les valeurs invalides ou une URL non sûre sont refusées. Si une base contenait déjà des modifications personnelles, l'export et la sauvegarde sont importants : l'import remplace les listes par celles du fichier. Pour le mode secours et le CV côté navigateur, reconstruire également le frontend après modification.

Pour ajouter une photo ou une image, placer un fichier PNG, JPEG, WebP ou GIF dans `frontend/public/images/`, avec un nom simple (lettres, chiffres, tirets ou underscores), puis indiquer par exemple `/images/portrait.webp` dans `photo_url` ou `image_url`. Reconstruire le frontend après ajout. Les anciens fichiers dans `backend/uploads/` restent lisibles via `/uploads/`, mais aucun téléversement HTTP n'est proposé.

Pour les mentions légales, renseigner `legal.host_name`, `legal.host_address` et, si disponible, `legal.host_website` dans le JSON. Ces champs sont intégrés au frontend lors du build. L'adresse et les informations obligatoires dépendent de la situation : faire vérifier les textes avant publication.

## Notifications email et messages

L'adresse de contact affichée est `aboyafredericmalan5@gmail.com`. **Une adresse de réception ne suffit pas à envoyer des emails automatiquement.** Il faut configurer un service SMTP. Ne partagez jamais son mot de passe dans une conversation ni dans le dépôt.

Dans l'environnement du backend, configurer par exemple pour Gmail :

```dotenv
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURITY=starttls
SMTP_USERNAME=VOTRE_ADRESSE_GMAIL
SMTP_FROM=VOTRE_ADRESSE_GMAIL
SMTP_PASSWORD=VOTRE_MOT_DE_PASSE_APPLICATION
SMTP_TO=
```

`SMTP_TO` vide utilise l'adresse du profil. Avec Gmail, un mot de passe d'application peut nécessiter la validation en deux étapes et n'est pas disponible pour tous les types de comptes ; un autre fournisseur SMTP peut aussi être utilisé. Pour TLS implicite, utiliser `SMTP_SECURITY=ssl` et le port adapté, souvent 465. Les connexions non chiffrées ne sont pas acceptées. Redémarrer Flask après avoir modifié l'environnement et effectuer un essai réel vers sa propre boîte.

Si SMTP n'est pas configuré ou échoue, le message reste en base et le visiteur voit un avertissement l'invitant à écrire directement. Les messages ne sont **pas** consultables sur le web ; seul le propriétaire disposant d'un accès au serveur peut les consulter :

```bash
cd backend
flask --app run list-messages                 # messages privés au format JSON
flask --app run list-messages --unnotified    # SMTP non accepté ou non configuré
flask --app run retry-notifications           # renvoyer les notifications en attente après configuration SMTP
flask --app run delete-message 12              # confirmation demandée
flask --app run purge-messages --older-than 365 # confirmation demandée
```

`retry-notifications` peut envoyer de vrais messages : l'exécuter uniquement après avoir vérifié le destinataire. Des doublons peuvent survenir après une panne entre l'acceptation SMTP et la mise à jour en base. Les journaux et sorties de `list-messages` contiennent potentiellement des données personnelles ; limiter l'accès au serveur et ne pas les publier. La purge n'est pas programmée automatiquement : choisir une durée adaptée, mettre en place une tâche planifiée et mettre la politique de confidentialité en cohérence.

## Mise en ligne avec Docker Compose et HTTPS

Une configuration est fournie pour un serveur disposant de Docker et du plugin Compose : MySQL 8, Redis, Gunicorn et Caddy. Caddy peut obtenir automatiquement un certificat HTTPS pour un **vrai domaine** pointant déjà vers le serveur, avec les ports 80 et 443 ouverts. Aucun hébergement, domaine, certificat public ou compte SMTP n'est fourni par ce projet.

1. Copier les fichiers sur le serveur et, à la racine du projet :

   ```bash
   cp .env.production.example .env
   chmod 600 .env
   ```

2. Compléter `SITE_DOMAIN`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `DATABASE_URL` et `SECRET_KEY` dans `.env`. Choisir des secrets longs, distincts et aléatoires. Par exemple, `openssl rand -hex 32` génère une valeur utilisable. Le mot de passe dans `DATABASE_URL` doit correspondre à `MYSQL_PASSWORD` et être encodé pour une URL si nécessaire. Ajouter la configuration SMTP pour activer les notifications.
3. Renseigner l'hébergeur dans `frontend/src/content/portfolio.json`, vérifier les mentions légales, les compétences, les services et le CV, puis démarrer :

   ```bash
   docker compose config --quiet
   docker compose up -d --build
   docker compose logs -f site api
   ```

   Au premier démarrage, l'API applique les migrations puis initialise le contenu si aucun profil n'existe. MySQL et Redis ne publient pas de ports sur l'hôte. Caddy sert React et relaie `/api` et `/uploads` à l'API, sur une même origine. Vérifier le certificat HTTPS, le formulaire, la réception effective du mail et les pages légales après démarrage.
4. Pour mettre à jour le JSON et les médias après le premier démarrage : sauvegarder, modifier les fichiers, puis reconstruire et importer explicitement :

   ```bash
   docker compose up -d --build
   docker compose exec -T api flask --app run import-content --yes
   ```

   `seed` ne modifie jamais une base possédant déjà un profil. La commande d'import remplace les contenus publics, pas les messages.

Pour les commandes locales sur le serveur Docker, remplacer `flask --app run …` par `docker compose exec -T api flask --app run …`. Par exemple :

```bash
docker compose exec -T api flask --app run list-messages --unnotified
docker compose exec -T api flask --app run retry-notifications
```

### Sauvegardes

```bash
./deploy/backup.sh                # fichiers protégés dans backups/, base MySQL + médias
# ou : ./deploy/backup.sh /chemin/prive/vers/sauvegardes
```

Les fichiers contiennent les messages et doivent être protégés, chiffrés et copiés hors du serveur. Le script ne sauvegarde pas `.env` ni les certificats ; conservez séparément les secrets de manière sûre. Programmer les sauvegardes, vérifier régulièrement qu'elles sont exploitables et tester la restauration sur une base isolée. Après sauvegarde de la base courante, restauration MySQL **destructive** :

```bash
gzip -dc backups/portfolio-DATE.sql.gz | docker compose exec -T db sh -c 'export MYSQL_PWD="$MYSQL_PASSWORD"; exec mysql -u "$MYSQL_USER" "$MYSQL_DATABASE"'
# Restaurer les médias sur la copie appropriée :
docker compose exec -T api tar -C /app/backend/uploads -xzf - < backups/medias-DATE.tar.gz
```

Adapter `DATE` aux noms réels et vérifier le résultat avant toute utilisation. Ne pas supprimer les volumes Docker par inadvertance (`docker compose down -v` efface les données persistées).

### Sécurité

- Production : `FLASK_ENV=production`, clé forte et Redis partagé sont exigés au démarrage. Les variables SMTP restent côté serveur. Ne pas exposer MySQL, Redis ou Gunicorn directement sur Internet.
- La configuration Docker fait confiance à **un** proxy, Caddy, et garde l'API non publiée. Modifier `TRUST_PROXY_COUNT` uniquement si le nombre de proxys de confiance est connu ; ne jamais faire confiance aux en-têtes transmis directement par les visiteurs. Si un CDN ou un second proxy est ajouté, revoir la configuration.
- Caddy ajoute une politique CSP, HSTS et des en-têtes de sécurité. Si vous hébergez l'API sur un autre domaine, adapter explicitement CSP, `VITE_API_URL` au build et `CORS_ORIGINS` côté Flask.
- Maintenir les dépendances à jour, appliquer les mises à jour de sécurité du serveur, restreindre SSH, prévoir un pare-feu et protéger les sauvegardes. La limitation de débit et ces réglages ne remplacent pas un audit de sécurité.
- Le formulaire stocke des données personnelles. Définir une politique de conservation, programmer les purges et faire vérifier les mentions légales et la confidentialité selon la réglementation applicable.

## API publique

| Méthode | Route | Fonction |
|---|---|---|
| GET | `/api/health` | Santé du service |
| GET | `/api/profile` | Profil public |
| GET | `/api/projects` | Projets (`?featured=true` disponible) |
| GET | `/api/skills` | Compétences (`?category=Backend` disponible) |
| GET | `/api/services` | Services |
| GET | `/api/education` | Formations |
| GET | `/api/settings` | Paramètres publics, sans secrets |
| POST | `/api/messages` | Contact : validation, enregistrement, notification si configurée |
| GET | `/uploads/<chemin>` | Médias existants placés sur le serveur |

Aucune route d'authentification, de consultation des messages ou de modification du contenu n'est exposée. Le statut `notification_sent` indique l'acceptation SMTP, pas une garantie de livraison finale.

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest tests -q

cd ../frontend
npm ci
npx playwright install chromium --only-shell
# Si besoin sous Linux : npx playwright install-deps chromium
npm run test:e2e
npm run build
```

Les tests navigateur utilisent une base et des serveurs temporaires sur `5011` et `5191` et ne modifient pas la base personnelle. Les scénarios couvrent notamment le mobile, le PDF, la confidentialité, les données de secours, le formulaire et l'absence des routes d'administration. Les migrations, le schéma SQL et le parcours Flask ont aussi été vérifiés sur MySQL 8.0.46, la limitation partagée sur Redis et le SMTP avec un serveur local chiffré. La configuration Compose doit être vérifiée sur votre propre hébergement.

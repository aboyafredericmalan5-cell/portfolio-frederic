#!/usr/bin/env bash
# Sauvegarde locale de MySQL et des médias d'un déploiement docker compose.
# Les sauvegardes contiennent des données personnelles : les protéger et les
# copier séparément vers un stockage chiffré. À lancer depuis la racine du projet.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
outdir="${1:-backups}"
mkdir -p "$outdir"
# Ne pas changer les permissions d'un répertoire déjà existant choisi par l'utilisateur.
stamp="$(date -u +%Y%m%dT%H%M%SZ)-$$"
db_tmp="$(mktemp "$outdir/.db-XXXXXX")"
media_tmp="$(mktemp "$outdir/.media-XXXXXX")"
cleanup() { rm -f "$db_tmp" "$media_tmp"; }
trap cleanup EXIT

docker compose exec -T db sh -c 'export MYSQL_PWD="$MYSQL_PASSWORD"; exec mysqldump --single-transaction --quick --no-tablespaces --set-gtid-purged=OFF -u "$MYSQL_USER" "$MYSQL_DATABASE"' | gzip -9 > "$db_tmp"
docker compose exec -T api sh -c 'tar -C "$UPLOAD_FOLDER" -czf - .' > "$media_tmp"
mv "$db_tmp" "$outdir/portfolio-$stamp.sql.gz"
mv "$media_tmp" "$outdir/medias-$stamp.tar.gz"
chmod 600 "$outdir/portfolio-$stamp.sql.gz" "$outdir/medias-$stamp.tar.gz"
printf 'Sauvegardes créées dans %s\n' "$outdir"
printf 'Conservez-en une copie chiffrée hors du serveur et testez la restauration.\n'

#!/bin/bash
set -euo pipefail

BACKUP_DIR=/home/ubuntu/backups
MYSQL_DIR=$BACKUP_DIR/mysql
ENV_DIR=$BACKUP_DIR/env
STORAGE_DIR=$BACKUP_DIR/storage
mkdir -p "$MYSQL_DIR" "$ENV_DIR" "$STORAGE_DIR"

DATE=$(date +%F)
TS=$(date +%F-%H%M)
FILE="$MYSQL_DIR/app-$TS.sql.gz"

export MYSQL_PWD="$(grep '^DB_PASSWORD=' /var/www/app/.env | cut -d= -f2- | tr -d '"')"

mysqldump -u app \
  --single-transaction --routines --triggers \
  --no-tablespaces \
  app | gzip > "$FILE"

[ -s "$FILE" ] || { echo "[backup] FAIL: db file empty"; exit 1; }
gunzip -t "$FILE" || { echo "[backup] FAIL: db gzip corrupt"; exit 1; }

tar czf "$ENV_DIR/env-$DATE.tar.gz" -C /var/www/app .env
chmod 600 "$ENV_DIR"/env-*.tar.gz

tar czf "$STORAGE_DIR/storage-$DATE.tar.gz" -C /var/www/app storage/app

find "$MYSQL_DIR"   -name "app-*.sql.gz"      -mtime +7 -delete
find "$ENV_DIR"     -name "env-*.tar.gz"      -mtime +7 -delete
find "$STORAGE_DIR" -name "storage-*.tar.gz"  -mtime +7 -delete

echo "[backup] $(date) -> $FILE ($(du -h "$FILE" | cut -f1)), env+storage ok"

if command -v coscmd >/dev/null 2>&1; then
  coscmd upload -r "$MYSQL_DIR/"   /mysql/   >/dev/null && \
  coscmd upload -r "$ENV_DIR/"     /env/     >/dev/null && \
  coscmd upload -r "$STORAGE_DIR/" /storage/ >/dev/null && \
  echo "[backup] COS sync ok" || echo "[backup] WARN: COS sync failed"
else
  echo "[backup] WARN: coscmd not found, skip COS sync"
fi

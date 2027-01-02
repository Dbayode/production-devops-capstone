#!/usr/bin/env bash

set -euo pipefail
umask 077

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

BACKUP_DIR="$PROJECT_DIR/database/backups"
TIMESTAMP=$(date -u +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="$BACKUP_DIR/ecommerce_${TIMESTAMP}.dump"

mkdir -p "$BACKUP_DIR"

TEMP_FILE=$(mktemp "$BACKUP_DIR/.backup.XXXXXX")

trap 'rm -f "$TEMP_FILE"' EXIT

echo "Starting PostgreSQL backup..."

docker compose exec -T postgres \
pg_dump -U postgres -d ecommerce -Fc \
> "$TEMP_FILE"

if [ ! -s "$TEMP_FILE" ]; then
    echo "Backup failed: empty backup file"
    exit 1
fi

docker compose exec -T postgres \
pg_restore --list < "$TEMP_FILE" > /dev/null

mv "$TEMP_FILE" "$BACKUP_FILE"

sha256sum "$BACKUP_FILE" > "$BACKUP_FILE.sha256"

echo "Backup completed successfully"
echo "Backup location: $BACKUP_FILE"
echo "Backup size: $(du -h "$BACKUP_FILE" | cut -f1)"

echo "Removing backups older than seven days..."

find "$BACKUP_DIR" -maxdepth 1 -type f \
  \( -name 'ecommerce_*.dump' -o \
     -name 'ecommerce_*.dump.sha256' \) \
  -mmin +10080 -delete

echo "Backup process completed"

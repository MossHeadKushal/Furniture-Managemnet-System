#!/usr/bin/env bash
set -euo pipefail

# Automated PostgreSQL Backup Script for Swastik Interior
# Usage: DB_NAME=swastik_interior DB_USER=postgres BACKUP_DIR=/var/backups/swastik-interior ./backup-db.sh

DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-swastik_interior}"
DB_USER="${DB_USER:-postgres}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"

echo "[Backup] Starting pg_dump for database '${DB_NAME}'..."
pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -F p --no-owner --no-acl "$DB_NAME" | gzip > "$BACKUP_FILE"

echo "[Backup] Created: ${BACKUP_FILE}"

# Prune backups older than RETENTION_DAYS
find "$BACKUP_DIR" -name "${DB_NAME}_*.sql.gz" -type f -mtime +"$RETENTION_DAYS" -delete
echo "[Backup] Pruned backups older than ${RETENTION_DAYS} days."

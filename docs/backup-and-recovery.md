# Swastik Interior — Backup and Recovery Guide

## Automated Backups
Use [backup-db.sh](file:///home/kus/swastik-interior/deploy/scripts/backup-db.sh) via cron (daily at 02:00 AM):

```cron
0 2 * * * DB_NAME=swastik_interior DB_USER=postgres BACKUP_DIR=/var/backups/swastik-interior /var/www/swastik-interior/deploy/scripts/backup-db.sh >> /var/log/swastik-backup.log 2>&1
```

- Compresses SQL dumps with `gzip` (`swastik_interior_YYYYMMDD_HHMMSS.sql.gz`).
- Automatically prunes backups older than `RETENTION_DAYS` (default `14`).

## Safe Restore Procedure
1. **Always** take a fresh backup before running destructive migrations or restores.
2. Stop the Node.js API service (`sudo systemctl stop swastik-interior-api`).
3. Run [restore-db.sh](file:///home/kus/swastik-interior/deploy/scripts/restore-db.sh):
   ```bash
   ./deploy/scripts/restore-db.sh /var/backups/swastik-interior/swastik_interior_20261210_020000.sql.gz
   ```
4. Verify `GET /api/v1/health` after restarting `swastik-interior-api`.

#!/usr/bin/env bash
set -euo pipefail
cd /var/www/app

TARGET="${1:?用法: scripts/rollback.sh <git-commit> [db-backup.sql.gz]}"
BACKUP="${2:-}"

echo "[rollback] 目标 commit: $TARGET"
git fetch origin
git checkout "$TARGET"
git log -1 --oneline

echo "[rollback] 安装依赖与构建"
composer install --no-dev --optimize-autoloader --no-interaction
npm ci
npm run build

if [ -n "$BACKUP" ]; then
  [ -f "$BACKUP" ] || { echo "[rollback] FAIL: 备份不存在 $BACKUP"; exit 1; }
  echo "[rollback] 恢复数据库: $BACKUP"
  export MYSQL_PWD="$(grep '^DB_PASSWORD=' /var/www/app/.env | cut -d= -f2- | tr -d '"')"
  gunzip -c "$BACKUP" | mysql -u app app
else
  echo "[rollback] 未提供数据库备份，跳过恢复（如需回滚迁移请手动 migrate:rollback）"
fi

php artisan optimize:clear
sudo nginx -t && sudo systemctl reload nginx
sudo systemctl reload php8.6-fpm
sudo supervisorctl restart app-worker

echo "[rollback] 健康检查"
./healthcheck.sh || true
echo "[rollback] 完成"

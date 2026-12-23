# 部署与回滚

> 适用环境：`/var/www/app`（Ubuntu，nginx + PHP-FPM + MySQL + Redis + Supervisor）

## 环境事实

| 项 | 实际值 |
|---|---|
| 项目路径 | `/var/www/app` |
| Web 服务 | `nginx.service`（1.28.3），站点 `/etc/nginx/sites-enabled/app` |
| FastCGI | `unix:/run/php/php8.6-fpm.sock` → `php8.6-fpm.service` |
| PHP CLI | **8.5.12**（与 FPM 8.6 不一致，发布前确认 `composer.json` platform） |
| 数据库 | `mysql.service`，库 `app`，用户 `app` |
| 缓存/队列 | `redis-server.service` |
| 队列 worker | Supervisor `app-worker`，`queue:work --sleep=3 --tries=3 --max-time=3600` |
| 定时任务 | `daily-health.sh` 09:00、`db-backup.sh` 02:00、`schedule:run` 每分钟 |
| 备份目录 | `/home/ubuntu/backups/{mysql,env,storage}`，保留 7 天 |
| Git 远端 | `origin` = GitHub，`gitee` = Gitee |

## 发布步骤

```bash
cd /var/www/app
git status --short
./scripts/doc-sync-check.sh
php artisan test --compact
./scripts/deploy-check.sh
./scripts/db-backup.sh
git fetch origin
git checkout <tag-or-commit>
composer install --no-dev --optimize-autoloader --no-interaction
npm ci && npm run build
php artisan migrate --force
php artisan optimize:clear
sudo nginx -t && sudo systemctl reload nginx
sudo systemctl reload php8.6-fpm
sudo supervisorctl restart app-worker
./healthcheck.sh
curl -fsS https://xiaoxia.ren >/dev/null && echo "HTTP OK"
```

## 回滚

```bash
# 用法：scripts/rollback.sh <commit> [db-backup.sql.gz]
./scripts/rollback.sh <commit> /home/ubuntu/backups/mysql/app-YYYY-MM-DD-HHMM.sql.gz
```

优先 `php artisan migrate:rollback --step=N`（仅可逆迁移）；不可逆或数据已坏才用备份全量恢复，恢复前再备份当前库。

## 注意事项

- 两个 PHP-FPM（8.5/8.6）同时运行，nginx 实际用 `php8.6-fpm.sock`
- worker 当前无 Job 来源（`LLEN queues:default` = 0），见 KI-P2-09
- 上线前核对 `docs/known-issues.md` 第六节 Go-Live 清单

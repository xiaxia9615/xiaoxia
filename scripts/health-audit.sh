#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."
R=reports/health-$(date +%Y%m%d-%H%M)
mkdir -p "$R"

echo "== 1. 后端门禁 ==" | tee "$R/01-composer-check.log"
composer check >>"$R/01-composer-check.log" 2>&1

echo "== 2. 前端门禁 ==" | tee "$R/02-npm-verify.log"
npm run verify >>"$R/02-npm-verify.log" 2>&1
npm run test:coverage >>"$R/02-npm-verify.log" 2>&1
npm run build >>"$R/02-npm-verify.log" 2>&1

echo "== 3. 路由对照 ==" | tee "$R/03-routes.log"
php artisan route:list --json >"$R/routes-backend.json" 2>&1
ls src/routes/ >"$R/routes-frontend.txt"

echo "== 4. 数据源分裂 ==" | tee "$R/04-datasource.log"
grep -rn "getProduct\|data/products\|fetchProduct\|fetchGoodsList" src/ >>"$R/04-datasource.log" 2>&1

echo "== 5. 债务标记 ==" | tee "$R/05-debt.log"
grep -rn "TODO\|FIXME\|HACK\|XXX" src/ app/ routes/ config/ >>"$R/05-debt.log" 2>&1

echo "== 6. 配置一致性 ==" | tee "$R/06-config.log"
grep -nE "APP_ENV|ALLOW_MOCK_PAYMENT|PAYMENT_GATEWAY" .env .env.example phpunit.xml >>"$R/06-config.log" 2>&1

echo "报告目录：$R"

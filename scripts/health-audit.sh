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

echo "== 7. 文档一致性 ==" | tee "$R/07-doc-consistency.log"
ACTUAL=$(php artisan test 2>&1 | grep -oE '[0-9]+ passed' | head -1)
echo "实际测试数: $ACTUAL" | tee -a "$R/07-doc-consistency.log"
if grep -q "$ACTUAL" README.md docs/progress.md 2>/dev/null; then
    echo "✅ README / progress.md 测试数与实际一致" | tee -a "$R/07-doc-consistency.log"
else
    echo "⚠️ 文档测试数与实际不符（实际: $ACTUAL）" | tee -a "$R/07-doc-consistency.log"
    grep -nE '[0-9]+ passed' README.md docs/progress.md | head -5 | tee -a "$R/07-doc-consistency.log"
fi

echo "== 8. 前后端路由对齐 ==" | tee "$R/08-route-contract.log"
bash scripts/check-route-contract.sh >>"$R/08-route-contract.log" 2>&1 || true

echo "== 9. schema.d.ts 路径对齐 ==" | tee "$R/09-schema-paths.log"
bash scripts/check-schema-paths.sh >>"$R/09-schema-paths.log" 2>&1 || true

echo "== 10. schema.d.ts 字段级漂移 ==" | tee "$R/10-schema-drift.log"
bash scripts/check-schema-drift.sh >>"$R/10-schema-drift.log" 2>&1 || true

echo "报告目录：$R"

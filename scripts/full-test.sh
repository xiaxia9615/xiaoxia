#!/bin/bash
set -e
cd /var/www/app

echo "=== ① Pint ===" && ./vendor/bin/pint --test
echo "=== ② PHPStan ===" && ./vendor/bin/phpstan analyse --no-progress
echo "=== ③ PHPUnit ===" && php artisan config:clear > /dev/null && php artisan test --compact
echo "=== ④ TypeScript ===" && npm run typecheck
echo "=== ⑤ ESLint ===" && npm run lint
echo "=== ⑥ 架构检查 ===" && npm run arch:check
echo "=== ⑦ Vitest ===" && npm run test:coverage
echo "=== ⑧ Vite 构建 ===" && npm run build

echo ""
echo "=== ✅ 全量测试通过（8 层） ==="

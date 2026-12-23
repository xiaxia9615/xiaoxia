#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== 实际值 =="
TESTS=$(php artisan test --compact 2>/dev/null | grep -oE '[0-9]+ passed' | tail -1 | cut -d' ' -f1 || echo "?")
MODULES=$(ls -d app/Modules/*/ | wc -l)
ROUTES=$(php artisan route:list --json | python3 -c "import sys,json;print(len(json.load(sys.stdin)))")
echo "tests=$TESTS modules=$MODULES routes=$ROUTES"

echo "== progress.md 记录 =="
grep -oE '[0-9]+ passed' docs/progress.md | head -1 || true
grep -oE '[0-9]+ 个目录 / [0-9]+ 个注册' docs/progress.md | head -1 || true
grep -oE '[0-9]+ 条（`artisan route:list' docs/progress.md | head -1 || true

echo "== README 徽章 =="
grep -oE 'tests-[0-9]+%20passed' README.md | head -1 || true

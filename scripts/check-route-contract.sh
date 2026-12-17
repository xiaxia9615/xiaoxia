#!/usr/bin/env bash
# 检查前端 PATH_MAP 声明的所有路径是否都在后端路由中存在
# 用法：bash scripts/check-route-contract.sh
set -e
cd "$(dirname "$0")/.."

python3 - <<'PY'
import re, subprocess, json, sys

s = open('src/lib/api/request.ts', encoding='utf-8').read()
frontend = sorted(set(re.findall(r'"(/v1/[a-z0-9/_-]+)"', s)))

out = subprocess.check_output(['php', 'artisan', 'route:list', '--json'], text=True)
routes = json.loads(out)
backend = set()
for r in routes:
    uri = r.get('uri', '')
    if uri.startswith('api/v1/'):
        backend.add('/' + uri[4:])

missing = [p for p in frontend if p not in backend]
if missing:
    print(f"❌ {len(missing)} 个前端路径后端不存在:")
    for p in missing:
        print(f"  {p}")
    sys.exit(1)
print(f"✅ 前后端路由对齐（{len(frontend)} 条）")
PY

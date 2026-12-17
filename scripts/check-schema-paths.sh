#!/usr/bin/env bash
# 检查 schema.d.ts 的 paths 声明是否与后端 route:list 一致（只比路径名，忽略字段/example）
set -e
cd "$(dirname "$0")/.."

# 生成最新 openapi.yaml（不修改 schema.d.ts）
php artisan scribe:generate >/dev/null 2>&1

python3 - <<'PY'
import re, sys

# 从 openapi.yaml 提取所有 /api/ 路径
yaml_text = open('storage/app/private/scribe/openapi.yaml', encoding='utf-8').read()
# openapi.yaml 的 path 无引号，2 空格缩进（如：  /api/v1/auth/register:）
# 兼容有引号（路径含 {id} 时 YAML 必须加引号）和无引号
actual = set(re.findall(r"^\s*['\"]?(/api/[^'\"\s:]+)['\"]?\s*:", yaml_text, re.MULTILINE))
# 过滤 SPA fallback 路由（不是真实 API）
actual = {p for p in actual if "{fallbackPlaceholder}" not in p}

# 从 schema.d.ts 提取所有 /api/ 路径
ts_text = open('src/lib/api/schema.d.ts', encoding='utf-8').read()
declared = set(re.findall(r'^\s+"(/api/[^"]+)"', ts_text, re.MULTILINE))
# 过滤 SPA fallback 路由（不是真实 API）
declared = {p for p in declared if "{fallbackPlaceholder}" not in p}

missing = actual - declared
extra = declared - actual

if missing:
    print(f"❌ 后端有、schema.d.ts 未声明（{len(missing)} 条）:")
    for p in sorted(missing):
        print(f"  {p}")

if extra:
    print(f"⚠️  schema.d.ts 有、后端已不存在（{len(extra)} 条）:")
    for p in sorted(extra):
        print(f"  {p}")

if not missing and not extra:
    print(f"✅ schema.d.ts 路径与后端对齐（{len(actual)} 条）")
    sys.exit(0)

sys.exit(1)
PY

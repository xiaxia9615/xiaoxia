#!/usr/bin/env bash
# 检查 schema.d.ts 的字段级漂移（忽略 @example 注释的随机噪音）
# 逻辑：提取 HEAD 版本 + 重新生成 → 两边都去掉 @example 行 → diff
# 无论结果如何都恢复工作区（避免 example 噪音污染）
set -e
cd "$(dirname "$0")/.."

# 1. 提取 HEAD 版本的 schema.d.ts
git show HEAD:src/lib/api/schema.d.ts > /tmp/schema-committed.d.ts

# 2. 重新生成（会真的调 GET 接口拿响应，约 30 秒）
php artisan scribe:generate >/dev/null 2>&1
npm run api:generate >/dev/null 2>&1

# 3. 两边都去掉 @example 行（随机噪音）
grep -v '@example' /tmp/schema-committed.d.ts > /tmp/schema-a.d.ts || true
grep -v '@example' src/lib/api/schema.d.ts > /tmp/schema-b.d.ts || true

# 4. 比较
if diff -q /tmp/schema-a.d.ts /tmp/schema-b.d.ts >/dev/null 2>&1; then
    echo "✅ schema.d.ts 无字段级漂移（忽略 example）"
    RC=0
else
    echo "❌ schema.d.ts 有字段级漂移（忽略 example）:"
    diff -u /tmp/schema-a.d.ts /tmp/schema-b.d.ts | head -60
    echo ""
    echo "请运行 npm run api:generate 同步后提交"
    RC=1
fi

# 5. 恢复工作区（避免 example 噪音污染）
git checkout -- src/lib/api/schema.d.ts

exit $RC

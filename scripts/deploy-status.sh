#!/usr/bin/env bash
# 查看生产发布状态（2026-12-24 起：Cloudflare Pages，不再看 Vercel）
# 输出：最近一次 CF Preview workflow 结果 + 待发布 commit 数 + 线上 title/接口抽查
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1

SITE="https://www.tradego-fasteners.com"

git fetch -q origin 2>/dev/null || true
PENDING=$(git rev-list --count origin/cf-pages-preview..origin/main 2>/dev/null || echo "?")
WORKER=$(git rev-parse --short origin/cf-pages-preview 2>/dev/null || echo "?")
MAIN=$(git rev-parse --short origin/main 2>/dev/null || echo "?")

echo "仓库: main=${MAIN}  cf-pages-preview=${WORKER}  待发布 commit=${PENDING}"

LAST=$(gh run list --workflow=cf-preview.yml --limit 1 \
  --json databaseId,status,conclusion,headSha,createdAt \
  -q '.[0]|"\(.databaseId) \(.status)/\(.conclusion//"-") sha=\(.headSha[0:7]) \(.createdAt)"' 2>/dev/null)
[ -n "${LAST:-}" ] && echo "最近构建: ${LAST}" || echo "最近构建: 取不到（检查 gh 登录）"

CODE=$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$SITE/en/" || echo "000")
TITLE=$(curl -s -m 20 "$SITE/en/" | grep -o '<title>[^<]*' | head -1 | sed 's/<title>//')
API=$(curl -sI -m 20 "$SITE/api/steel-prices/" | tr -d '\r' | grep -i '^x-cf-api-local' || true)
echo "线上: HTTP=${CODE} title=${TITLE:-<无>} ${API:-<无 api 标记>}"

if [ "${PENDING}" = "0" ] && [ "${CODE}" = "200" ] && [ -n "${API:-}" ]; then
  echo "建议: 线上与 main 一致且健康，可直接发布新内容"
else
  echo "建议: 有待发布 commit 或线上异常 → 跑 bash scripts/cf-deploy.sh（只读检查用 --check）"
fi

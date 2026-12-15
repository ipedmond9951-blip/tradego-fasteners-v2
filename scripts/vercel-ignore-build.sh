#!/usr/bin/env bash
# vercel-ignore-build.sh — Vercel "Ignored Build Step"（2026-12-15 加）
#
# 退出码：0 = 跳过构建（Vercel 记一条 CANCELED，不跑 Build Step、不烧 CPU、不占额度）
#         非 0 = 照常构建
#
# 为什么放到构建侧：本机 .githooks/pre-push 只覆盖这台 Mac。2026-12-14 19:18 / 19:22 两次
# 真实构建（1075ea2d、afa28a0a）来自另一台机器/克隆，那边没读 scripts/deploy-freeze.json，
# 冻结形同不存在。写进 vercel.json 的 ignoreCommand 后由 Vercel 执行，任何来源（任何机器、
# 任何 agent、Dashboard 手动 Redeploy、GitHub 网页提交）都必须先过这里。
#
# 判定顺序：
#   1. 冻结生效（active=true 且未到 until）→ 跳过构建
#      解冻方式：把 deploy-freeze.json 的 active 改 false 后提交，那个提交自己会正常构建
#      （判定读的是该提交里的开关文件，不会自我锁死）
#   2. 只改了 docs/scripts 等非构建路径 → 跳过（沿用 2026-11-25 口径）
#   3. 其余 → 构建
#
# 逃生口：DEPLOY_FREEZE_BYPASS=1（在 Vercel 项目环境变量里临时加，或本地 VERCEL_SKIP_FREEZE=1 调试）
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1

# ---------- 1) 部署冻结 ----------
FREEZE_FILE="${DEPLOY_FREEZE_FILE:-$ROOT/scripts/deploy-freeze.json}"
if [ "${DEPLOY_FREEZE_BYPASS:-0}" != "1" ] && [ -f "$FREEZE_FILE" ] \
   && grep -Eq '"active"[[:space:]]*:[[:space:]]*true' "$FREEZE_FILE"; then
  UNTIL=$(sed -n 's/.*"until"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$FREEZE_FILE" | head -1)
  FROZEN=1   # 日期解析不出来时按"仍冻结"处理（宁可少发一次版，也不烧超额额度）
  if [ -n "$UNTIL" ]; then
    # GNU date（Vercel 构建镜像）与 BSD date（本机调试）都试一遍
    BSD_UNTIL=$(printf '%s' "$UNTIL" | sed 's/\([+-][0-9][0-9]\):\([0-9][0-9]\)$/\1\2/')
    UE=$(date -d "$UNTIL" +%s 2>/dev/null || date -j -f "%Y-%m-%dT%H:%M:%S%z" "$BSD_UNTIL" +%s 2>/dev/null || echo "")
    if [ -n "$UE" ] && [ "$(date +%s)" -ge "$UE" ]; then FROZEN=0; fi
  fi
  if [ "$FROZEN" = "1" ]; then
    echo "❄️  部署冻结生效（until ${UNTIL:-未标注}）→ 跳过构建，本部署记 CANCELED、不占额度。"
    echo "   解冻：把 scripts/deploy-freeze.json 的 active 改为 false 后一并提交。"
    exit 0
  fi
  echo "ℹ️  冻结已到期（${UNTIL}），继续按正常规则判定。"
fi

# ---------- 2) 非构建路径变更 ----------
# 只有 content/ src/ public/ next.config.ts package.json 变动才值得构建；
# 纯 docs/scripts 推送返回 0 让 Vercel 跳过（2026-11-25 口径，省额度）。
if [ -n "${VERCEL_GIT_PREVIOUS_SHA:-}" ] && git cat-file -e "$VERCEL_GIT_PREVIOUS_SHA" 2>/dev/null; then
  if git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- content src public next.config.ts package.json; then
    echo "ℹ️  仅 docs/scripts 变更 → 跳过构建。"
    exit 0
  fi
fi

# ---------- 3) 需要构建 ----------
echo "🔨 有构建相关变更 → 正常构建。"
exit 1

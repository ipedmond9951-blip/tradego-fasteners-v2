#!/usr/bin/env bash
# vercel-promote-guard.sh — 兜底修复"部署 READY 但没人 promote"的缺口 (2026-11-30)
#
# 背景：push 只产生 git-main 别名部署，生产域名必须显式 promote 才会切。
# deploy-flush 会挂 promote-wait，但**绕过 deploy-flush 的裸 push**（其它 Agent/管线
# 直接 git push）不会挂，于是出现 "最新 READY 是 fa82d9b3，域名还指 db6937da" ——
# 修复内容实际没上线，审计 9 项里也看不到（线上 commit 仍是 origin/main 祖先）。
#
# 本脚本每 10 分钟由 launchd (com.tradego.vercel-promote-guard) 跑一次：
#   1) 取最新 READY 的 production 部署 与 域名当前指向的部署
#   2) 一致 → 什么都不做
#   3) 不一致 → 仅当 (a) 该 commit 在 origin/main 上 (b) 部署落地已超过 120s（避免与
#      deploy-flush 的 promote-wait 抢跑）时，才 promote 到三个生产域名
#
# 用法：
#   bash scripts/vercel-promote-guard.sh            # 只检查，不切（人为核对用）
#   bash scripts/vercel-promote-guard.sh --apply    # 发现缺口就切（launchd 用这个）
#
# 退出码：0 = 一致或已处理；3 = 发现缺口但未 apply；1 = 出错

set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

APPLY=0
[ "${1:-}" = "--apply" ] && APPLY=1

LOG="$ROOT/logs/promote-guard.log"
mkdir -p "$ROOT/logs"
say() { echo "[promote-guard $(date '+%F %T')] $*" | tee -a "$LOG"; }

# 2026-12-05 加：保留数兜底。裸 push（不经 deploy-flush）不会跑尾部 prune，
# 12-03→12-05 保留数就从 3 一路漂到 5。这里每 10 分钟顺手收一次，与 promote 同一处兜底。
maybe_prune() {
  [ "${SKIP_PRUNE:-0}" = "1" ] && return 0
  [ -x scripts/vercel-prune.sh ] || return 0
  bash scripts/vercel-prune.sh --apply 2>&1 | tail -3 | sed "s/^/[promote-guard prune] /" | tee -a "$LOG" >/dev/null
}

INFO=$(python3 - <<'PY'
import json, os, sys, time
sys.path.insert(0, os.path.abspath("scripts"))
from vercel_auth import api_get
from vercel_deployments import list_deployments

PROD_DOMAINS = {"www.tradego-fasteners.com", "tradego-fasteners.com", "tradego-fasteners.vercel.app"}

deps = list_deployments(limit=20, target="production")["deployments"]
ready = next((d for d in deps if d.get("readyState") == "READY"), None)
if not ready:
    print("ERR no-ready"); raise SystemExit

aliases = api_get("https://api.vercel.com/v4/aliases?limit=100").get("aliases", [])
cur = ""
for a in aliases:
    if a.get("alias") == "www.tradego-fasteners.com":
        cur = a.get("deploymentId") or ""
        break

print("NEW %s %s %s" % (
    ready.get("uid", ""),
    ((ready.get("meta") or {}).get("githubCommitSha") or "")[:8],
    ready.get("createdAt", 0),
))
print("CUR %s" % cur)
print("AGE %d" % int((time.time() * 1000 - ready.get("createdAt", 0)) / 1000))
PY
)

NEW_UID=$(echo "$INFO" | awk '/^NEW /{print $2}')
NEW_SHA=$(echo "$INFO" | awk '/^NEW /{print $3}')
CUR_UID=$(echo "$INFO" | awk '/^CUR /{print $2}')
AGE=$(echo "$INFO" | awk '/^AGE /{print $2}')

if echo "$INFO" | grep -q '^ERR'; then
  say "❌ 取不到 READY 部署（可能 token 失效）"
  exit 1
fi

say "最新 READY=$NEW_SHA 域名指向=${CUR_UID:-未知}（部署落地 ${AGE}s）"
if [ -n "$CUR_UID" ] && [ "$NEW_UID" = "$CUR_UID" ]; then
  maybe_prune
  exit 0
fi

# 只 promote 已经进了 origin/main 的提交，防止把本地实验分支的部署顶上生产
git fetch -q origin main 2>/dev/null || true
if ! git merge-base --is-ancestor "$NEW_SHA" origin/main 2>/dev/null; then
  say "⚠️  $NEW_SHA 不在 origin/main 上，跳过（需要人工确认）"
  exit 3
fi

if [ "$AGE" -lt 120 ]; then
  say "⏳ 部署刚落 ${AGE}s，留给 promote-wait，本轮跳过"
  exit 0
fi

if [ "$APPLY" != "1" ]; then
  say "⚠️  发现 promote 缺口（未 apply）"
  exit 3
fi

say "🔧 检测到 promote 缺口，切到 $NEW_SHA"
if bash scripts/vercel-promote.sh --apply 2>&1 | tee -a "$LOG" | tail -6; then
  say "✅ 域名已指向 $NEW_SHA"
  maybe_prune
  exit 0
fi
say "❌ promote 失败"
exit 1

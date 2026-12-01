#!/usr/bin/env bash
# vercel-promote.sh — 把生产域名指向「最新 READY 的 production 部署」并抽检
#
# 背景：本项目三个生产域名（tradego-fasteners.com / www / .vercel.app）曾被手工
# 钉在某一个部署上，git push 产生的新部署只会拿到 git-main 别名，域名不动，
# 于是「push 成功 + 构建 READY」但线上还是旧内容（2026-11-25 踩到）。
#
# 用法：
#   bash scripts/vercel-promote.sh            # 只看状态，不切换
#   bash scripts/vercel-promote.sh --apply    # 切换域名到最新 READY 部署
#   bash scripts/vercel-promote.sh --apply --slug coach-screws-buying-guide
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT_ID="prj_3D7E2O74NPWtxH9vQM5zWkGy9lVZ"
TOKEN="${VERCEL_TOKEN:-$(python3 "$(dirname "$0")/vercel-token.py")}"
DOMAINS="tradego-fasteners.vercel.app tradego-fasteners.com www.tradego-fasteners.com"
APPLY=0; SLUG="coach-screws-buying-guide"
while [ $# -gt 0 ]; do
  case "$1" in
    --apply) APPLY=1 ;;
    --slug) SLUG="$2"; shift ;;
  esac; shift
done

latest=$(python3 scripts/vercel_deployments.py --limit 10 --target production | python3 -c '
import json,sys
d=json.load(sys.stdin)["deployments"]
for x in d:
    if x.get("readyState")=="READY":
        print(x["uid"], (x.get("meta") or {}).get("githubCommitSha","")[:8], x["url"]); break
')
[ -z "$latest" ] && { echo "❌ 没有 READY 的 production 部署"; exit 2; }
uid=$(echo "$latest" | cut -d' ' -f1); sha=$(echo "$latest" | cut -d' ' -f2); url=$(echo "$latest" | cut -d' ' -f3)
echo "最新 READY 部署: $uid  提交 $sha"

cur=$(curl -s "https://api.vercel.com/v4/aliases?limit=100" -H "Authorization: Bearer $TOKEN" | python3 -c '
import json,sys
for a in json.load(sys.stdin).get("aliases",[]):
    if a.get("alias")=="tradego-fasteners.vercel.app": print((a.get("deploymentId") or "")[:12])
')
echo "域名当前指向: ${cur:-未知}"

if [ "$APPLY" = "1" ]; then
  for d in $DOMAINS; do
    if out=$(npx vercel alias set "$url" "$d" --token="$TOKEN" 2>&1); then
      echo "  ✅ $d -> $sha"
    else
      echo "  ❌ $d 切换命令失败：$(printf '%s' "$out" | tail -1)"
    fi
  done
  sleep 5

  # 2026-12-02: "命令成功" ≠ "域名真的指过去了"。12-02 00:22 那次 promote-guard 只切了
  # tradego-fasteners.vercel.app，apex 与 www 的 alias set 静默失败却仍记 ✅，
  # 结果线上继续吃旧版缓存（www 才是 SEO 主域）。这里逐个回读 alias 校验，不齐就 exit 1。
  MISS=0
  AJSON=$(curl -s "https://api.vercel.com/v4/aliases?limit=100" -H "Authorization: Bearer $TOKEN")
  for d in $DOMAINS; do
    got=$(printf '%s' "$AJSON" | D="$d" python3 -c '
import json,os,sys
want=os.environ["D"]
try: al=json.load(sys.stdin).get("aliases",[])
except Exception: al=[]
print(next((a.get("deploymentId") or "" for a in al if a.get("alias")==want), ""))
')
    if [ "$got" = "$uid" ]; then
      echo "  ✅ 校验 $d 已指向 $sha"
    else
      echo "  ❌ 校验 $d 仍指向 ${got:-未知}（期望 $uid）"
      MISS=$((MISS+1))
    fi
  done
  if [ "$MISS" -gt 0 ]; then
    echo "❌ promote 未全部生效：$MISS 个域名没切，线上仍是旧版本"
    exit 1
  fi
fi

body=$(curl -s "https://tradego-fasteners.vercel.app/en/industry/$SLUG/?promote=$RANDOM")
echo "抽检 /en/industry/$SLUG/: ${#body} 字节, FAQPage=$([ "${body#*FAQPage}" != "$body" ] && echo yes || echo no)"

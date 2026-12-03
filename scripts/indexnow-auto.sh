#!/usr/bin/env bash
# 上线后自动通知 Bing（IndexNow），由 deploy-flush.sh 在推送成功后后台调用。
#
# 为什么：ChatGPT 的网页检索走 Bing 索引。改完内容光等自然重抓，通常要几天到几周；
# IndexNow 能把它压到小时级，而且不需要登录任何后台（只要根目录 key 文件可访问）。
#
# 安全约束：
#   - key 文件没上线（404/内容不符）就退出，不空提交
#   - 同一部署 sha 只提交一次（marker 文件去重），避免每次 promote/轮询都刷一遍
#   - 任何失败都只是记日志，绝不阻塞发布流程
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

HOST="www.tradego-fasteners.com"
KEY_FILE="$ROOT/scripts/.indexnow-key"
MARKER_DIR="$ROOT/logs/indexnow"
SHA="$(git rev-parse --short=8 HEAD 2>/dev/null || echo unknown)"

mkdir -p "$MARKER_DIR"
MARKER="$MARKER_DIR/$SHA.done"
[ -f "$MARKER" ] && exit 0
[[ -f "$KEY_FILE" ]] || exit 0
KEY="$(tr -d '[:space:]' < "$KEY_FILE")"

echo "[indexnow-auto $(date '+%F %T')] 等 key 文件上线（sha=${SHA} ）"
for i in $(seq 1 40); do
  LIVE="$(curl -sS --max-time 15 "https://$HOST/$KEY.txt" 2>/dev/null | tr -d '[:space:]')"
  if [ "$LIVE" = "$KEY" ]; then
    echo "[indexnow-auto] key 已上线，开始提交"
    if bash "$ROOT/scripts/indexnow-submit.sh" >>"$ROOT/logs/indexnow-auto.log" 2>&1; then
      date '+%F %T' > "$MARKER"
      echo "[indexnow-auto $(date '+%F %T')] ✅ 提交完成"
    else
      echo "[indexnow-auto $(date '+%F %T')] ❌ 提交失败，下次部署再试"
    fi
    exit 0
  fi
  sleep 90
done
echo "[indexnow-auto $(date '+%F %T')] key 文件 60 分钟内未上线，跳过（下次部署再试）"

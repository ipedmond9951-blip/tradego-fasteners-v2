#!/bin/bash
# 短正文扩写批次 6 —— WorkBuddy headless CLI 托管运行
# 由 launchd 调起（com.tradego.wb-shortbody6），不依赖交互会话，session 退出不回收。
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$HOME/.local/bin"

REPO="/Users/zhangming/workspace/tradego-fasteners-v2"
ORDER="$HOME/WorkBuddy/GEO-SEO-派工单-短正文批次6-20261230.md"
LOG="$HOME/Library/Logs/tradego/wb-shortbody-batch6.log"
LOCK="/tmp/wb-shortbody-batch6.lock"
mkdir -p "$(dirname "$LOG")"

# 单实例
if ! mkdir "$LOCK" 2>/dev/null; then
  echo "[$(date '+%F %T')] 已有实例在跑，退出" >> "$LOG"
  exit 0
fi
trap 'rmdir "$LOCK" 2>/dev/null' EXIT

cd "$REPO" || { echo "[$(date '+%F %T')] 仓库不存在，退出" >> "$LOG"; exit 1; }

# 已完成则不重跑（防重启后重复扩写）
if [ -f "$HOME/WorkBuddy/reports/wb-shortbody-batch6-2026-12-30.md" ]; then
  echo "[$(date '+%F %T')] 批次6 报告已存在，跳过" >> "$LOG"; exit 0
fi

echo "[$(date '+%F %T')] start batch6 pid=$$ model=hy4.1-flash fallback=glm-5.3" >> "$LOG"

"$HOME/.local/bin/wb" \
  -p "$(cat "$ORDER")" \
  -y \
  --tools "Bash,Read,Edit,Write,Glob,Grep" \
  --add-dir "$HOME/WorkBuddy" \
  --model hy4.1-flash \
  --fallback-model glm-5.3 \
  --session-id "wb-geo-shortbody-b6" \
  >> "$LOG" 2>&1

rc=$?
echo "[$(date '+%F %T')] end batch6 rc=$rc" >> "$LOG"
exit $rc

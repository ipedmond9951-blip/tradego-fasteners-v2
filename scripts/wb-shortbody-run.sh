#!/bin/bash
# 通用 WorkBuddy 短正文托管 runner（launchd 调起，不随交互会话退出）
# 指针文件 ~/.cache/tg-wb/current：
#   第 1 行 = 工单路径；第 2 行 = session-id；第 3 行 = 批次名（仅用于日志）
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$HOME/.local/bin"

PTR="$HOME/.cache/tg-wb/current"
[ -f "$PTR" ] || { echo "[$(date '+%F %T')] 指针文件缺失 $PTR" ; exit 1; }
ORDER=$(sed -n 1p "$PTR"); SESSION=$(sed -n 2p "$PTR"); BATCH=$(sed -n 3p "$PTR")
[ -f "$ORDER" ] || { echo "[$(date '+%F %T')] 工单不存在: $ORDER"; exit 1; }

REPO="/Users/zhangming/workspace/tradego-fasteners-v2"
LOG="$HOME/Library/Logs/tradego/wb-shortbody.log"
LOCK="/tmp/wb-shortbody-$SESSION.lock"
DONE="$ORDER.done"
mkdir -p "$(dirname "$LOG")"

if [ -f "$DONE" ]; then echo "[$(date '+%F %T')] $BATCH 已完成（$DONE 存在），跳过" >> "$LOG"; exit 0; fi
if ! mkdir "$LOCK" 2>/dev/null; then echo "[$(date '+%F %T')] $BATCH 已有实例，退出" >> "$LOG"; exit 0; fi
trap 'rmdir "$LOCK" 2>/dev/null' EXIT

cd "$REPO" || { echo "[$(date '+%F %T')] 仓库缺失" >> "$LOG"; exit 1; }

echo "===== [$(date '+%F %T')] $BATCH start pid=$$ session=$SESSION order=$ORDER" >> "$LOG"
"$HOME/.local/bin/wb" -p "$(cat "$ORDER")" -y \
  --tools "Bash,Read,Edit,Write,Glob,Grep" \
  --add-dir "$HOME/WorkBuddy" \
  --model hy4.1-flash --fallback-model glm-5.3 \
  --session-id "$SESSION" >> "$LOG" 2>&1
rc=$?
echo "===== [$(date '+%F %T')] $BATCH end rc=$rc" >> "$LOG"
if [ "$rc" -eq 0 ]; then touch "$DONE"; fi
exit "$rc"

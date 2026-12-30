#!/bin/bash
# retry-push-deploy.sh - GitHub 恢复可达后自动 push main 并走唯一发布入口 cf-deploy.sh
#
# 背景：2026-12-29 家宽到 github.com:443 被阻断（SSL_ERROR_SYSCALL），
# 本地已提交的批次内容推不上去、也就无法发布。本脚本由 launchd
# com.tradego.retry-push 每 5 分钟唤醒一次，直到成功一次为止（写 done 标记后自动空跑）。
#
# 只做两件事：git push origin main -> scripts/cf-deploy.sh（不改内容、不改线上配置）
# 日志：~/Library/Logs/tradego/retry-push.log

set -u
REPO=/Users/zhangming/workspace/tradego-fasteners-v2
LOG_DIR="$HOME/Library/Logs/tradego"
LOG="$LOG_DIR/retry-push.log"
DONE="$REPO/logs/.retry-push.done"
LOCK="$REPO/logs/.retry-push.lock"

mkdir -p "$LOG_DIR" "$REPO/logs"
[ -f "$DONE" ] && exit 0

# 单实例：抢不到锁就直接退出，避免两次唤醒叠跑
mkdir "$LOCK" 2>/dev/null || exit 0
trap 'rmdir "$LOCK" 2>/dev/null' EXIT

cd "$REPO" || exit 0
# launchd 的 PATH 不含 Homebrew，cf-deploy.sh 里 command -v gh 会判死，必须显式补
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

echo "== $(date '+%F %T') 尝试 push ==" >> "$LOG"
if ! /opt/homebrew/bin/timeout 90 git -c http.version=HTTP/1.1 push origin main >> "$LOG" 2>&1; then
  echo "push 失败 $(date '+%T')，5 分钟后再试" >> "$LOG"
  exit 0
fi

echo "PUSH OK $(date '+%F %T')，开始 cf-deploy" >> "$LOG"
if env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY bash scripts/cf-deploy.sh >> "$LOG" 2>&1; then
  echo "DEPLOY OK $(date '+%F %T')" >> "$LOG"
  echo "$(date '+%F %T') push+deploy ok" > "$DONE"
else
  echo "DEPLOY FAIL $(date '+%F %T')，下轮继续（push 已成功，不会重复推）" >> "$LOG"
fi
exit 0

#!/bin/bash
# ctr-health.sh - 每日一次 GSC CTR 体检（只读，不部署、不改文章）
#
# 背景：对照"谷歌考试/CTR 试用"口径——新文章上线第 5 天看前十位零点击词，
# 第 14 天后再定去留。本脚本只取 GSC Search Analytics 数据出报告，
# 标题/正文改写交内容管线（见 docs/geo-remediation-20261217/CTR-PIPELINE-BRIEF-20261219.md）。
#
# 调度：launchd 每小时唤醒一次（StartInterval，不受本机时区影响），
# 脚本内部按 CST 日期去重，每天只跑一遍；失败不写 marker，下一小时重试。
#
# 用法:
#   bash scripts/ctr-health.sh          # 日常被 launchd 调用
#   bash scripts/ctr-health.sh --force   # 忽略 marker 立即跑一遍（人工排查用）

set -u
REPO=/Users/zhangming/workspace/tradego-fasteners-v2
cd "$REPO" || exit 0

MARKER_DIR="$REPO/data"
MARKER="$MARKER_DIR/ctr-health.last"
LOG_DIR="$HOME/Library/Logs/tradego"
mkdir -p "$MARKER_DIR" "$LOG_DIR"

TODAY=$(TZ=Asia/Shanghai date +%Y%m%d)
if [ "${1:-}" != "--force" ] && [ -f "$MARKER" ] && [ "$(cat "$MARKER")" = "$TODAY" ]; then
  exit 0
fi

LOG="$LOG_DIR/ctr-health-$TODAY.log"
echo "== $(TZ=Asia/Shanghai date '+%F %T CST') ctr-health ==" >> "$LOG"

# 外层 90s 兜底：GSC/Token 接口不通时 node 可能挂起，超时即杀，不写 marker，下一小时重试。
/opt/homebrew/bin/timeout 90 /opt/homebrew/bin/node scripts/gsc-ctr-health.mjs 30 --json >> "$LOG" 2>&1
RC=$?

if [ "$RC" -eq 0 ]; then
  echo "$TODAY" > "$MARKER"
else
  echo "[$(TZ=Asia/Shanghai date '+%F %T CST')] ctr-health 失败 exit=${RC}，详见 $LOG" >> "$LOG_DIR/ctr-health.err"
fi
# 体检脚本失败不算守护任务失败，退出码恒 0，避免 launchd 反复标红。
exit 0

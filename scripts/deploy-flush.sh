#!/bin/bash
# deploy-flush.sh - 唯一的推送入口 (2026-11-24)
#
# 背景: 这台机器上有两套东西往同一个 main 推 —— 豆包 Agent(手工修站) + OpenClaw 夜间管线
# (seo-ai-pipeline.sh / publish-queue.sh)。两边各推一次就是两次 Vercel 构建,
# 每次多一份 1–1.9GB 产物、重写 4400 页预渲染缓存, Hobby 免费额度扛不住。
# 而且 pre-push 钩子里的预算闸门被管线硬编码的 DEPLOY_FORCE=1 直接绕过。
#
# 做法: 所有推送收敛到本脚本。谁想上线都调它, 由它统一决定"现在能不能推":
#   1) 目录锁 —— 同一时刻只有一个部署在跑
#   2) 没有未推提交 → 直接退出
#   3) 落后 origin → 先 rebase, 冲突就停手交给人
#   4) 跑 deploy-budget.sh(查 Vercel API 真实当日部署数), 超预算就保留提交、等下一个窗口
#   5) 推成功后立刻 prune 到最近 3 条部署
#
# 用法:
#   bash scripts/deploy-flush.sh            # 正常推送(受预算约束)
#   bash scripts/deploy-flush.sh --force    # 人工明确要求立即上线, 跳过预算
#
# 退出码: 0 = 已推送 / 无可推送 / 预算内暂缓(都算正常结束, 调用方不必当失败)
#         1 = 需要人工介入(rebase 冲突、push 失败)

set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
LOCK="$ROOT/logs/.deploy-flush.lock"
LOG_PREFIX="[deploy-flush $(date '+%F %T')]"

mkdir -p "$ROOT/logs"

if ! mkdir "$LOCK" 2>/dev/null; then
  echo "$LOG_PREFIX 另一个部署流程正在运行，本次跳过"
  exit 0
fi
trap 'rmdir "$LOCK" 2>/dev/null' EXIT

FORCE=0
[ "${1:-}" = "--force" ] && FORCE=1

# 守卫自检：hook 没挂上时自动补齐（新克隆最常漏这一步）
if [ "$(git config core.hooksPath 2>/dev/null)" != ".githooks" ]; then
  git config core.hooksPath .githooks && echo "$LOG_PREFIX 已自动挂载 core.hooksPath=.githooks"
fi

git fetch -q origin main || { echo "$LOG_PREFIX fetch 失败"; exit 1; }

UNPUSHED=$(git rev-list --count origin/main..HEAD 2>/dev/null || echo 0)
BEHIND=$(git rev-list --count HEAD..origin/main 2>/dev/null || echo 0)

if [ "$BEHIND" -gt 0 ]; then
  echo "$LOG_PREFIX 本地落后 origin $BEHIND 个提交，先 rebase"
  if ! git rebase -q origin/main; then
    echo "$LOG_PREFIX ❌ rebase 冲突，已中止，需要人工解决（不影响线上）"
    git rebase --abort 2>/dev/null
    exit 1
  fi
fi

if [ "$UNPUSHED" -eq 0 ]; then
  echo "$LOG_PREFIX 没有待推送提交"
  exit 0
fi

echo "$LOG_PREFIX 待推送提交: $UNPUSHED 个"

# 只改 docs/scripts 等非构建路径时, vercel.json 的 ignoreCommand 会跳过构建 →
# 不产生新部署、不占部署预算。按真实构建计数, 而不是按 push 次数。
# 判定依据是 vercel.json 里 ignoreCommand 的实际口径: 上一次成功部署的 sha .. HEAD。
# 不能用 origin/main..HEAD：中间若有别人推的 content 变更没上线, 这次 push 会连带构建。
WILL_BUILD=1
PREV_SHA=$(python3 scripts/_prev-prod-sha.py)
if [ -n "$PREV_SHA" ] && git cat-file -e "$PREV_SHA" 2>/dev/null; then
  [ -z "$(git diff --name-only "$PREV_SHA"..HEAD -- content src public next.config.ts package.json 2>/dev/null)" ] && WILL_BUILD=0
fi

# 2026-12-14: 冻结期一律不发版（连 --force 也拦，避免顺手烧超额额度）。
# 只放行不产生构建的 docs/scripts 推送 —— 这类由 ignoreCommand 跳过，不占额度。
if [ "$WILL_BUILD" -eq 1 ] && [ "${DEPLOY_FREEZE_BYPASS:-0}" != "1" ] && python3 scripts/deploy-freeze.py; then
  echo "$LOG_PREFIX ⏸ 冻结期，$UNPUSHED 个提交留在本地，等解冻后一次发版"
  exit 0
fi

# 零点窗口让路 2026-12-02: 00:00-01:00(CST) 留给零点定时任务，守护进程本轮不抢当日第 1 次额度
# 调用方是 launchd 守护进程时由 plist 传 DEPLOY_CALLER=daemon
if [ "${DEPLOY_CALLER:-}" = "daemon" ] && [ "$(TZ=Asia/Shanghai date +%H%M)" -lt 0100 ]; then
  echo "$LOG_PREFIX ⏸ 零点窗口留给零点定时任务，守护进程本轮跳过"
  exit 0
fi

if [ "$FORCE" -eq 0 ]; then
  if [ "$WILL_BUILD" -eq 0 ]; then
    COUNT_FILE="logs/deploy-pushless.json"
    PUSHES=$(python3 -c "
import json,os,datetime
p='$COUNT_FILE'
try: d=json.load(open(p))
except Exception: d={}
today=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y-%m-%d')
print(d['count'] if d.get('date')==today else 0)
")
    if [ "$PUSHES" -ge 5 ]; then
      echo "$LOG_PREFIX ⏸ 今日无构建推送已达 5 次，先停手（避免刷屏部署记录）"
      exit 0
    fi
    echo "$LOG_PREFIX 本次仅 docs/scripts 改动，ignoreCommand 会跳过构建，不占部署预算（今日无构建推送 ${PUSHES}/5）"
    python3 -c "
import json,datetime
p='$COUNT_FILE'; today=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%Y-%m-%d')
try: d=json.load(open(p))
except Exception: d={}
d={'date':today,'count':(d.get('count',0) if d.get('date')==today else 0)+1}
json.dump(d,open(p,'w'),ensure_ascii=False)
"
  elif ! bash scripts/deploy-budget.sh; then
    echo "$LOG_PREFIX ⏸ 今日部署预算已用完，$UNPUSHED 个提交保留在本地，等下一个部署窗口或人工 --force"
    exit 0
  elif ! bash scripts/deploy-window.sh; then
    echo "$LOG_PREFIX $UNPUSHED 个提交留在本地，等下一个窗口"
    exit 0
  fi
fi

# 本地构建体检（2026-11-25 加）：远端失败一次就烧一次额度 + 生产停留旧版 + 一封失败邮件。
# 体检项见 scripts/deploy-preflight.sh；明确要跳过时用 PREFLIGHT_SKIP=1。
if ! bash scripts/deploy-preflight.sh; then
  echo "$LOG_PREFIX ❌ 本地体检未通过，$UNPUSHED 个提交保留在本地（修好后再推）"
  exit 1
fi

# 2026-11-30: 钩子里的预算是硬闸门，只有本脚本 --force 频道能显式放行；
# 纯 docs/scripts 推送传 DEPLOY_PUSHLESS=1（ignoreCommand 跳过构建，不占额度）。
PUSH_ENV="DEPLOY_FORCE=1"
if [ "$FORCE" -eq 1 ] && [ "$WILL_BUILD" -eq 1 ]; then
  PUSH_ENV="$PUSH_ENV DEPLOY_BUDGET_BYPASS=1"
fi
[ "$WILL_BUILD" -eq 0 ] && PUSH_ENV="$PUSH_ENV DEPLOY_PUSHLESS=1"

if ! env $PUSH_ENV DEPLOY_FLUSH_TOKEN=deploy-flush git push -q origin main; then
  echo "$LOG_PREFIX ❌ push 失败"
  exit 1
fi
echo "$LOG_PREFIX ✅ 已推送 $UNPUSHED 个提交，Vercel 开始构建"

# 上线后通知 Bing（IndexNow）：ChatGPT 检索走 Bing 索引，这条能把"改完被看到"从天级压到小时级。
# 后台跑，失败只记日志，不阻塞发布。
nohup bash "$ROOT/scripts/indexnow-auto.sh" >>"$ROOT/logs/indexnow-auto.log" 2>&1 &

# 台账：push 即记一笔，之后默认由 API sync 校准（pod 删了也不丢计数）
if [ "$WILL_BUILD" -eq 1 ]; then
  python3 scripts/deploy-ledger.py record --sha "$(git rev-parse --short=8 HEAD)" --kind build >/dev/null 2>&1 || true
else
  python3 scripts/deploy-ledger.py record --sha "$(git rev-parse --short=8 HEAD)" --kind pushless >/dev/null 2>&1 || true
fi

if [ -x scripts/vercel-prune.sh ]; then
  bash scripts/vercel-prune.sh --apply 2>&1 | tail -2
fi

# 上线最后一公里：push 只会拿到 git-main 别名，生产域名钉在旧部署上不动。
# 起一个后台等待进程，等本次提交 READY 后执行 promote（见 scripts/vercel-promote-wait.sh）。
if [ "$WILL_BUILD" -eq 1 ] && [ -x scripts/vercel-promote-wait.sh ]; then
  nohup bash scripts/vercel-promote-wait.sh --sha "$(git rev-parse HEAD)" >> logs/promote.log 2>&1 &
  echo "$LOG_PREFIX 已挂起 promote 等待进程（logs/promote.log）"
fi

# push 之后要有"人"去盯结果（2026-11-26 加）：构建失败 / 站点被停用 / 额度告警
# 全都只出现在 Vercel 邮件里，2026-11-25 就吃过"构建 ERROR 十几个小时没人发现"的亏。
# 这里只登记盯梢，实际巡检由 launchd 的 com.tradego.vercel-mail-watch 每 10 分钟跑。
if [ "$WILL_BUILD" -eq 1 ] && [ -x scripts/vercel-mail-watch.py ]; then
  python3 scripts/vercel-mail-watch.py --register "$(git rev-parse HEAD)" >/dev/null 2>&1 || true
  echo "$LOG_PREFIX 已登记 push 后盯梢（logs/vercel-mail-watch.log）"
fi

# 纯 docs/scripts 推送：ignoreCommand 跳过构建，但 CANCELED 记录要十几秒后才落到 API。
# 立刻 prune 抓不到它，线上就会短暂多一条，被审计计成"保留 4 条"。等记录落地后再收一次。
if [ "$WILL_BUILD" -eq 0 ] && [ -x scripts/vercel-prune.sh ]; then
  sleep 25
  bash scripts/vercel-prune.sh --apply 2>&1 | tail -2
fi

exit 0

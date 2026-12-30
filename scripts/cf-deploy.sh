#!/bin/bash
# cf-deploy.sh — TradeGo 唯一发布入口（Cloudflare Pages，2026-12-23 起）
#
# 背景：2026-12-24 站点与 9 个 /api 全部迁到 Cloudflare Pages（项目 tradego-preview），
# Vercel 只剩域名注册商角色（暂停至 2027-01-22）。原 deploy-flush.sh / vercel-promote.sh /
# vercel-audit.sh 全部作废；CF Pages 没有每日部署次数上限，不再有预算闸门。
#
# 唯一发布路径（写死在这里，别再发明第二条）：
#   1) 内容/代码提交留在 main
#   2) 把 origin/main 合进 cf-pages-preview（worker + CI 在这个分支）并 push
#   3) gh workflow run cf-preview.yml --ref cf-pages-preview -f branch=main
#   4) 等 run success，再回读线上 title / 接口标记验收
#
# 用法：
#   bash scripts/cf-deploy.sh            # 完整发布（合并+push+dispatch+等结果+验收）
#   bash scripts/cf-deploy.sh --no-wait  # 触发后不等
#   bash scripts/cf-deploy.sh --check    # 只做线上只读验收，不发布
#   bash scripts/cf-deploy.sh --force    # 兼容旧调用方，等同默认（无预算闸门）
#
# fail-closed：任何一步读不到/合并冲突/run 失败，都不谎报成功，退出码非 0。
set -uo pipefail

REPO="${TG_REPO:-$HOME/workspace/tradego-fasteners-v2}"
WT="${TG_CF_WORKTREE:-$HOME/.cache/tg-cf-deploy}"
BRANCH_SRC="main"
BRANCH_WORKER="cf-pages-preview"
WF_NAME="CF Preview (Pages)"
WF_FILE="cf-preview.yml"
SITE="https://www.tradego-fasteners.com"
LOG_DIR="$REPO/logs"
LOG="$LOG_DIR/cf-deploy.log"
mkdir -p "$LOG_DIR"

log() { echo "[$(TZ=Asia/Shanghai date '+%F %T %Z')] $*" | tee -a "$LOG"; }
die() { log "FATAL: $*"; exit 1; }

CHECK_ONLY=0; NO_WAIT=0; FORCE=0
for a in "$@"; do
  case "$a" in
    --check) CHECK_ONLY=1 ;;
    --no-wait) NO_WAIT=1 ;;
    --force) FORCE=1 ;;
    *) die "未知参数 $a" ;;
  esac
done
MARK_FILE="$REPO/logs/.cf-deploy-last"
LOCK_DIR="$REPO/logs/.cf-deploy.lock"

# 互斥锁：CF workflow 带 concurrency cancel-in-progress，两个发布进程同时跑会互相取消对方的 run。
# 只读验收（--check）不加锁；陈旧锁超过 40 分钟自动清理。
if [ "$CHECK_ONLY" != "1" ]; then
  if ! mkdir "$LOCK_DIR" 2>/dev/null; then
    if find "$LOCK_DIR" -maxdepth 0 -mmin +40 >/dev/null 2>&1 && [ -z "$(find "$LOCK_DIR" -maxdepth 0 -mmin -40 2>/dev/null)" ]; then
      rmdir "$LOCK_DIR" 2>/dev/null || true
    fi
    if ! mkdir "$LOCK_DIR" 2>/dev/null; then
      log "已有发布进程在跑 ${LOCK_DIR}，本次跳过（避免两次 dispatch 互相取消）"
      exit 0
    fi
  fi
  trap 'rmdir "$LOCK_DIR" 2>/dev/null || true' EXIT
fi

verify_live() {
  # 家宽到 CF 边缘偶发 SSL_ERROR_SYSCALL / 空响应，验收重试 3 轮再判失败
  local title code hdr try
  for try in 1 2 3; do
    code=$(curl -s --http1.1 -o /dev/null -m 20 -w '%{http_code}' "$SITE/en/" 2>/dev/null) || code=000
    title=$(curl -s --http1.1 -m 20 "$SITE/en/" 2>/dev/null | grep -o "<title>[^<]*" | head -1)
    hdr=$(curl -sI --http1.1 -m 20 "$SITE/api/steel-prices/" 2>/dev/null | tr -d '\r' | grep -i '^x-cf-api-local' || true)
    [ "$code" = "200" ] && [ -n "$title" ] && [ -n "$hdr" ] && break
    [ "$try" -lt 3 ] && { log "验收第 $try 轮未过（code=$code title=${title:-<无>} api=${hdr:-<无>}），8 秒后重试"; sleep 8; }
  done
  log "线上: HTTP=$code title=${title:-<无>} api标记=${hdr:-<无>}"
  [ "$code" = "200" ] && [ -n "$title" ] && [ -n "$hdr" ] || return 1
  return 0
}

if [ "$CHECK_ONLY" = "1" ]; then
  verify_live || die "线上只读验收未通过"
  log "只读验收通过"
  exit 0
fi

[ -d "$REPO/.git" ] || die "仓库不可达 $REPO"
command -v gh >/dev/null || die "gh 不可用"
cd "$REPO" || die "cd 失败"

# 0) 单实例锁（2026-12-24 补）：两次发布并跑会抢同一个 worktree 并互相踢掉 push
#    （实测报 "cannot lock ref 'refs/heads/cf-pages-preview'"），也会重复 dispatch。
#    macOS 没有 flock，用 mkdir 原子锁 + pid 存活判断；进程死了视为陈旧锁自动接管。
LOCK_DIR="$REPO/logs/.cf-deploy.lock"
acquire_lock() {
  if mkdir "$LOCK_DIR" 2>/dev/null; then
    echo $$ >"$LOCK_DIR/pid"
    trap 'rm -rf "$LOCK_DIR"' EXIT INT TERM
    return 0
  fi
  local pid=""
  pid=$(cat "$LOCK_DIR/pid" 2>/dev/null || echo "")
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    log "已有发布进程在跑（pid $pid），本实例直接退出，避免并发推送冲突"
    exit 0
  fi
  log "发现陈旧发布锁（pid ${pid:-未知} 已不存在），接管"
  rm -rf "$LOCK_DIR"
  mkdir "$LOCK_DIR" 2>/dev/null && echo $$ >"$LOCK_DIR/pid" || die "无法获取发布锁 $LOCK_DIR"
  trap 'rm -rf "$LOCK_DIR"' EXIT INT TERM
}
acquire_lock

# 1) 先确保 main 已推到远端（内容源）
if [ "$(git branch --show-current)" = "$BRANCH_SRC" ]; then
  if [ -n "$(git status --porcelain --untracked-files=no | head -1)" ]; then
    log "注意：工作区有未提交改动，本次只发布已提交内容"
  fi
  if ! git push origin "$BRANCH_SRC" >>"$LOG" 2>&1; then
    if git merge-base --is-ancestor HEAD origin/main 2>/dev/null; then
      log "本地 main 落后于远端，发布以 origin/main 为准（本地可稍后 git pull 对齐）"
    else
      log "WARN: 本地 main 有提交但推送失败，发布仍用已推送的 origin/main，请人工检查"
    fi
  fi
fi
# git fetch 带 3 次重试（家宽/代理抖动时会偶发 fetch 失败，重试比直接中止更稳）
git_fetch_retry() {
  local target_dir="$1"
  shift
  local attempt
  for attempt in 1 2 3; do
    if git -C "$target_dir" fetch "$@" >>"$LOG" 2>&1; then
      [ "$attempt" -gt 1 ] && log "git fetch 第 ${attempt} 次尝试成功（$(basename "$target_dir")）"
      return 0
    fi
    log "WARN: git fetch 第 ${attempt} 次失败，$((attempt * 2)) 秒后重试（$(basename "$target_dir")）"
    sleep $((attempt * 2))
  done
  log "FATAL: git fetch 连续 3 次失败（$target_dir）"
  return 1
}

git_fetch_retry "$REPO" origin --prune || die "git fetch 失败"

# 2) 在独立 worktree 上把 main 合进 worker 分支（不碰当前工作区的脏改动）
# 若 worker 分支已被别的 worktree 检出（如迁移期遗留的 /private/tmp 目录），直接复用那个路径
EXISTING_WT=$(git -C "$REPO" worktree list --porcelain | awk -v b="refs/heads/$BRANCH_WORKER" '/^worktree /{p=substr($0,10)} $0=="branch "b{print p}')
if [ -n "$EXISTING_WT" ] && [ -d "$EXISTING_WT" ]; then
  WT="$EXISTING_WT"
  log "复用已存在的 worktree: $WT"
fi
if [ ! -d "$WT/.git" ] && [ ! -f "$WT/.git" ]; then
  mkdir -p "$(dirname "$WT")"
  git worktree add "$WT" "$BRANCH_WORKER" >>"$LOG" 2>&1 || die "worktree add 失败 ${WT}"
fi
git_fetch_retry "$WT" origin || die "worktree fetch 失败"
git -C "$WT" checkout "$BRANCH_WORKER" >>"$LOG" 2>&1 || die "checkout $BRANCH_WORKER 失败"
git -C "$WT" reset --hard "origin/$BRANCH_WORKER" >>"$LOG" 2>&1 || die "reset $BRANCH_WORKER 失败"

if ! git -C "$WT" merge --no-edit "origin/$BRANCH_SRC" >>"$LOG" 2>&1; then
  # 只允许「纯文档/纯本地钩子冲突」自动收敛：冲突文件全在 docs/ 或 .githooks/ 下才取 origin/main 版本
  # （docs 迁移记录以 main 为准；.githooks 只影响本地推送闸，不影响构建产物）。
  # 任何代码/内容冲突一律 abort 并 fail-closed，交人工处理。
  CONFLICTS=$(git -C "$WT" diff --name-only --diff-filter=U)
  if [ -n "$CONFLICTS" ] && ! printf '%s\n' "$CONFLICTS" | grep -qvE '^(docs/|\.githooks/|\.gitignore$)'; then
    log "仅文档/钩子/gitignore 冲突，自动收敛: $(printf '%s ' $CONFLICTS)"
    for f in $CONFLICTS; do
      if [ "$f" = ".gitignore" ]; then
        # .gitignore 是追加型文件，两边各自加的规则都要留：take theirs 后补回 ours 独有的行
        git -C "$WT" show ":2:$f" > "$WT/.gitignore.ours" 2>/dev/null || true
        git -C "$WT" checkout --theirs -- "$f"
        if [ -s "$WT/.gitignore.ours" ]; then
          while IFS= read -r line; do
            [ -z "$line" ] && continue
            grep -qxF -- "$line" "$WT/$f" 2>/dev/null || printf '%s\n' "$line" >> "$WT/$f"
          done < "$WT/.gitignore.ours"
          rm -f "$WT/.gitignore.ours"
        fi
        git -C "$WT" add -- "$f"
      else
        git -C "$WT" checkout --theirs -- "$f" && git -C "$WT" add -- "$f"
      fi
    done
    git -C "$WT" commit --no-edit >>"$LOG" 2>&1 || true
  else
    git -C "$WT" merge --abort >>"$LOG" 2>&1 || true
    die "合并 origin/$BRANCH_SRC → $BRANCH_WORKER 冲突 ${CONFLICTS}，已 abort，需人工处理"
  fi
fi

BEFORE=$(git -C "$WT" rev-parse "origin/$BRANCH_WORKER")
AFTER=$(git -C "$WT" rev-parse HEAD)
if [ "$BEFORE" != "$AFTER" ]; then
  if ! git -C "$WT" push origin "$BRANCH_WORKER" >>"$LOG" 2>&1; then
    # 远端被推进（并发/别的机器）时 push 会被拒，按最新远端重算一次再推，仍失败才 fail-closed
    log "push 被拒，按最新 origin/$BRANCH_WORKER 重算后重试一次"
    git -C "$WT" fetch origin >>"$LOG" 2>&1 || die "重试前 fetch 失败"
    git -C "$WT" reset --hard "origin/$BRANCH_WORKER" >>"$LOG" 2>&1 || die "重试前 reset 失败"
    if ! git -C "$WT" merge --no-edit "origin/$BRANCH_SRC" >>"$LOG" 2>&1; then
      git -C "$WT" merge --abort >>"$LOG" 2>&1 || true
      die "重试合并 origin/$BRANCH_SRC 冲突，已 abort，需人工处理"
    fi
    AFTER=$(git -C "$WT" rev-parse HEAD)
    git -C "$WT" push origin "$BRANCH_WORKER" >>"$LOG" 2>&1 || die "push $BRANCH_WORKER 失败（重试后仍失败）"
  fi
  log "worker 分支已更新 ${BEFORE:0:8} → ${AFTER:0:8}"
else
  log "worker 分支无新提交"
fi

# 幂等闸：launchd 每 30 分钟调本脚本，没有新内容就不该重复构建（避免一天几十次无意义部署）
LAST=$(cat "$MARK_FILE" 2>/dev/null || echo "")
if [ "$AFTER" = "$LAST" ] && [ "$FORCE" != "1" ]; then
  log "该 commit 已发布过 ${AFTER}，跳过 dispatch。需要强制重发用 --force"
  exit 0
fi

# 3) 触发生产发布（内容取 main）
gh workflow run "$WF_FILE" --ref "$BRANCH_WORKER" -f branch=main >>"$LOG" 2>&1 || die "workflow dispatch 失败"
log "已 dispatch ${WF_NAME}（branch=main）"
sleep 6

if [ "$NO_WAIT" = "1" ]; then
  log "已触发，未等待结果（--no-wait）"
  exit 0
fi

# 4) 等结果（最多 30 分钟）
RUN_ID=""
for _ in $(seq 1 20); do
  RUN_ID=$(gh run list --workflow "$WF_NAME" --limit 1 --json databaseId,status --jq '.[0].databaseId' 2>/dev/null)
  [ -n "$RUN_ID" ] && [ "$RUN_ID" != "null" ] && break
  sleep 6
done
[ -n "$RUN_ID" ] || die "拿不到 run id"

CANCELLED_STREAK=0
for i in $(seq 1 90); do
  # 同一 sha 可能被重复触发（push 触发 vs dispatch 触发），workflow 有 concurrency cancel-in-progress。
  # 2026-12-24 修：gh run list --commit 有时先返回被取代的 cancelled run，旧逻辑会一直对着那一行空转
  # （今天实测 51491922425 已 success，脚本还在刷 51491921743 cancelled 直到 30 分钟超时）。
  # 现在直接在「该 sha 的 run 列表」里挑第一条没被 cancelled 的；全被取消时退回最新一条。
  INFO=$(gh run list --workflow "$WF_NAME" --commit "$AFTER" --limit 20 \
    --json databaseId,status,conclusion \
    --jq '[.[]|select(.conclusion!="cancelled")]|.[0]|"\(.databaseId) \(.status) \(.conclusion//"")"' 2>/dev/null)
  RID=""; STATE=""
  if [ -n "$INFO" ] && [ "$INFO" != "null" ]; then
    RID=$(echo "$INFO" | awk '{print $1}'); STATE=$(echo "$INFO" | cut -d' ' -f2-)
  else
    RID=$(gh run list --workflow "$WF_NAME" --commit "$AFTER" --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null)
    [ -z "$RID" ] && RID="$RUN_ID"
    STATE=$(gh run view "$RID" --json status,conclusion --jq '.status+" "+(.conclusion//"")' 2>/dev/null)
  fi
  case "$STATE" in
    "completed success") log "run $RID success（sha ${AFTER:0:8}）"; RUN_ID="$RID"; break ;;
    "completed cancelled")
      # 该 sha 的全部 run 都被 concurrency 取消：只可能是这之后又有新提交推上来
      # （2026-12-24 实测：卡在这里空转 15 分钟，直到人工杀进程）。三次确认后快速失败，
      # 把新 sha 报出来让调用方重跑，不再等满 30 分钟。
      CANCELLED_STREAK=$((CANCELLED_STREAK + 1))
      if [ "$CANCELLED_STREAK" -ge 3 ]; then
        NEWEST=$(git -C "$WT" ls-remote origin "refs/heads/$BRANCH_WORKER" 2>/dev/null | awk '{print $1}')
        die "该 sha（${AFTER:0:8}）的 run 全部被取消，说明之后又有新提交（远端 ${BRANCH_WORKER:0:9}=${NEWEST:0:8}）；请重跑 cf-deploy.sh，本次不再空等"
      fi
      log "该 sha 只有被取代的 run（$RID），等最新一次出现（$CANCELLED_STREAK/3）" ;;
    "completed "*)
      log "run 失败：$STATE"
      gh run view "$RID" --log-failed 2>/dev/null | tail -30 | tee -a "$LOG"
      exit 1 ;;
  esac
  [ $((i % 10)) -eq 0 ] && log "等待中… run=${RID:-未知} state=${STATE:-无}"
  sleep 20
done
[ "${STATE:-}" = "completed success" ] || die "等待超时，run=${RUN_ID:-未知} state=${STATE:-unknown}"

# 5) 验收
sleep 5
verify_live || die "部署完成但线上验收未通过"
echo "$AFTER" > "$MARK_FILE"
log "发布完成并验收通过（记录 ${AFTER}）"

# 6) 上线后通知 Bing/Yandex（IndexNow）
# 2026-12-24：原来由 deploy-flush.sh 在推送后后台调用；deploy-flush 已随 Vercel 退役，
# 改挂到这里，否则新文章只能等自然重抓（GEO 靠 Bing 索引，不能断）。
if [ -x "$REPO/scripts/indexnow-auto.sh" ]; then
  nohup bash "$REPO/scripts/indexnow-auto.sh" >>"$REPO/logs/indexnow-auto.log" 2>&1 &
  log "已后台触发 IndexNow 提交（见 logs/indexnow-auto.log）"
fi


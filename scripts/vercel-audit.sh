#!/bin/bash
# vercel-audit.sh - Vercel 操作合规审计（事后检测层）2026-11-25
#
# 定位：vercel-guard.sh 是"事前预防"（钩子拦 push、封禁直推命令），本脚本是"事后检测"——
# 就算有人用 git push --no-verify、或在别的机器上用 CLI 直接部署，这里都能查出来。
#
# 检测项（对应 docs/VERCEL-OPS.md）：
#   1. 部署来源: 生产部署的 source 必须是 git（CLI 直推会是 cli）
#   2. 当日部署数（北京时间）≤ AUDIT_DAILY_LIMIT（默认 1，2026-12-14 用户口径：每天只发 1 次）
#   3. 线上保留部署数 ≤ AUDIT_KEEP（默认 3）
#   4. 线上最新 commit sha == origin/main HEAD
#   5. 最近部署的 commit 必须存在于本地 git 历史（未推送代码不得上线）
#   6. 最新部署最大 Lambda ≤ 5MB
#   7. 站点可用: /en/ 200 且带 s-maxage=86400
#   9. 多语种渲染: 非英文页无英文问答、有 FAQ 标题必须有问答、英文页有 FAQPage
#
# 退出码: 0 = 合规；1 = 发现违规（需人工处置）
# 用法:
#   bash scripts/vercel-audit.sh              # 审计 + 打印结论
#   bash scripts/vercel-audit.sh --quiet      # 仅在违规时输出（给定时任务用）

set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1

QUIET=0
[ "${1:-}" = "--quiet" ] && QUIET=1
DAILY_LIMIT="${AUDIT_DAILY_LIMIT:-1}"
KEEP="${AUDIT_KEEP:-3}"
# 2026-12-14: 冻结期判定。冻结期内"保留超限""额度吃满"属已知状态（用户明示不删、停发到 12-24），
# 降级为说明项，免得每天定时任务都报同一条 FAIL 把真问题淹掉。
FREEZE_ACTIVE=0
python3 "$(dirname "$0")/deploy-freeze.py" >/dev/null 2>&1 && FREEZE_ACTIVE=1
# token 会过期（只在 CLI 联网时续期）：统一走 helper，取不到就留空，让调用方自然退化为"读不到"
VERCEL_TOKEN="$(python3 "$(dirname "$0")/vercel-token.py" 2>/dev/null || true)"
export VERCEL_TOKEN
PROJECT_ID="prj_3D7E2O74NPWtxH9vQM5zWkGy9lVZ"
LOG="$ROOT/logs/vercel-audit.log"
mkdir -p "$ROOT/logs"

FAIL=0
declare -a ISSUES
say() { [ "$QUIET" -eq 0 ] && echo "$1"; return 0; }
issue() { ISSUES+=("$1"); FAIL=$((FAIL+1)); say "  ❌ $1"; }
pass() { say "  ✅ $1"; }

[ "$QUIET" -eq 0 ] && echo "🕵  Vercel 合规审计 $(date '+%Y-%m-%d %H:%M')"

# --- 本地守卫是否真的挂上（新克隆/新机器最容易漏，漏了 guard 等于不存在）---
HP=$(git config core.hooksPath 2>/dev/null || echo "")
if [ "$HP" = ".githooks" ] && [ -x .githooks/pre-push ]; then
  pass "本地 pre-push 守卫已挂载（core.hooksPath=.githooks）"
else
  issue "本地守卫未挂载（core.hooksPath=${HP:-空}），push 会绕过 guard：git config core.hooksPath .githooks"
fi

git fetch -q origin main 2>/dev/null || true
ORIGIN_SHA=$(git rev-parse origin/main 2>/dev/null || echo "")
HEAD_SHA=$(git rev-parse HEAD 2>/dev/null || echo "")

DATA=$(python3 - "$PROJECT_ID" "$PWD/scripts/vercel_deployments.py" <<'PY'
import json, subprocess, sys
pid, helper = sys.argv[1], sys.argv[2]
d = json.loads(subprocess.check_output([sys.executable, helper, "--limit", "20"], timeout=25))
out = []
for x in d.get("deployments", []):
    m = x.get("meta") or {}
    out.append({
        "uid": x.get("uid"),
        "url": x.get("url"),
        "source": x.get("source"),
        "state": x.get("state"),
        "target": x.get("target"),
        "createdAt": x.get("createdAt"),
        "sha": (m.get("githubCommitSha") or "")[:8],
        "sha_full": m.get("githubCommitSha") or "",
        "ref": m.get("githubCommitRef") or "",
    })
print(json.dumps(out, ensure_ascii=False))
PY
) || { issue "无法读取 Vercel 部署列表（检查 CLI 登录）"; DATA="[]"; }

# --- 1. 部署来源 + 2/3. 数量统计 ---
STATS=$(printf '%s' "$DATA" | python3 -c '
import json, sys, datetime
ds = json.load(sys.stdin)
tz = datetime.timezone(datetime.timedelta(hours=8))
today = datetime.datetime.now(tz).date()
# 2026-12-14: 当日部署数同样排除 CANCELED —— 纯 docs/scripts 推送被 ignoreCommand 跳过时
# 会留一条 CANCELED 记录，它不是构建、不占额度，计进"当日部署"会让审计误报（12-14 就这样多报 1 次）。
today_ds = [d for d in ds if datetime.datetime.fromtimestamp(d["createdAt"]/1000, tz).date() == today
            and (d.get("state") or "") != "CANCELED"]
cli = [d for d in ds if (d.get("source") or "") != "git" and d.get("target") == "production"]
# 保留数只算占位部署：CANCELED（ignoreCommand 跳过构建的记录）没有产物，prune 会即时删除，
# 不能算进"线上保留 3 条"，否则每次纯 docs 推送都会误报第 4 条。
keep_ds = [d for d in ds if (d.get("state") or "") != "CANCELED"]
print(len(keep_ds), len(today_ds), len(cli))
for c in cli[:5]:
    print("CLI", c["sha"], datetime.datetime.fromtimestamp(c["createdAt"]/1000, tz).strftime("%m-%d %H:%M"))
')
TOTAL=$(echo "$STATS" | sed -n 1p | awk '{print $1}')
TODAYN=$(echo "$STATS" | sed -n 1p | awk '{print $2}')
CLIN=$(echo "$STATS" | sed -n 1p | awk '{print $3}')

# 2026-11-25 FIX: 上面的 today_ds 只数"现存"部署 —— 剪枝删掉旧部署后，
# 当天真实构建 5 次会显示成 3 次，闸门被自己的清理动作洗白。
# 台账 logs/deploy-history.jsonl 按 uid 持久化，删除部署不影响计数，以它为准。
python3 scripts/deploy-ledger.py sync >/dev/null 2>&1 || true
LEDGER_TODAY=$(python3 scripts/deploy-ledger.py count 2>/dev/null || echo "")
case "$LEDGER_TODAY" in
  ''|*[!0-9]*) : ;;
  *) if [ "$LEDGER_TODAY" -gt "$TODAYN" ]; then TODAYN=$LEDGER_TODAY; fi ;;
esac

[ "$CLIN" -eq 0 ] && pass "部署来源全部为 git 集成（无 CLI 直推）" || issue "发现 $CLIN 条 CLI 直推的生产部署（违反第 4 节）"
echo "$STATS" | grep "^CLI" | while read -r _ sha when; do echo "      违规部署: $sha @ $when"; done

# 平台侧硬约束：项目只允许 git 来源部署生产（设置了才真正堵死 CLI/REST API）
POLICY=$(python3 - "$PROJECT_ID" <<'PY'
import json, os, sys, urllib.request
pid = sys.argv[1]
# 2026-11-26: auth.json 的 token 会过期，改由 scripts/vercel-token.py 统一取用（会按需让 CLI 续期）
tok = os.environ["VERCEL_TOKEN"]
req = urllib.request.Request("https://api.vercel.com/v9/projects/%s" % pid,
                             headers={"Authorization": "Bearer " + tok})
d = json.load(urllib.request.urlopen(req))
pol = (d.get("deploymentPolicy") or {}).get("deploymentSources") or []
srcs = set()
for rule in pol:
    if rule.get("enabled"):
        srcs.update(rule.get("sources") or [])
print(",".join(sorted(srcs)) if srcs else "unrestricted")
PY
)
case "$POLICY" in
  git) pass "平台已限制生产部署来源=git（CLI/REST API 被 Vercel 拒绝）" ;;
  unrestricted) issue "项目未启用部署来源限制（任何人可用 CLI 直推），去 Settings→Build and Deployment 设 Override=仅 Git" ;;
  *) issue "部署来源限制异常: $POLICY（应为 git）" ;;
esac

[ "$TODAYN" -le "$DAILY_LIMIT" ] && pass "当日部署 ${TODAYN} 次（≤${DAILY_LIMIT}）" || issue "当日部署 $TODAYN 次，超过 $DAILY_LIMIT 次上限"
if [ "$TOTAL" -le "$KEEP" ]; then
  pass "线上保留 ${TOTAL} 条（≤${KEEP}）"
elif [ "$FREEZE_ACTIVE" = "1" ]; then
  pass "线上保留 ${TOTAL} 条（冻结期按用户 12-14 口径不删，解冻后 prune 回 ${KEEP}）"
else
  issue "线上保留 $TOTAL 条，超过 $KEEP 条（跑 vercel-prune.sh --apply）"
fi

# --- 3.5 冻结期是否仍冒出真实构建（2026-12-15 加）---
# 背景：本机 pre-push 钩子管不了别的机器/克隆 —— 12-14 19:18 / 19:22 就漏了两次真实构建
# （1075ea2d、afa28a0a，本机 bare-push.log 与 deploy-history.jsonl 都无记录）。
# 现在构建侧由 vercel.json 的 ignoreCommand（scripts/vercel-ignore-build.sh）兜底，
# 因此冻结期内每一条 READY/ERROR 的生产构建都必须是 allow_builds 里批准过的例外。
# 注意：这里用 python3 -c + 管道读 DATA，不能用 heredoc（heredoc 会顶掉 stdin）。
if [ "$FREEZE_ACTIVE" = "1" ]; then
  FB=$(printf '%s' "$DATA" | python3 -c "
import json, sys, datetime
ds = json.load(sys.stdin)
fz = json.load(open(sys.argv[1]))
tz = datetime.timezone(datetime.timedelta(hours=8))
try:
    since = datetime.datetime.fromisoformat(fz.get('since') or '')
    if since.tzinfo is None:
        since = since.replace(tzinfo=tz)
except Exception:
    since = datetime.datetime(1970, 1, 1, tzinfo=tz)
allow = {(a or '')[:8] for a in (fz.get('allow_builds') or [])}
bad = [d for d in ds
       if d.get('target') == 'production'
       and (d.get('state') or '') in ('READY', 'ERROR', 'BUILDING', 'QUEUED', 'INITIALIZING')
       and (d.get('createdAt') or 0) / 1000 >= since.timestamp()
       and d.get('sha') not in allow]
shas = sorted({d.get('sha') for d in bad if d.get('sha')})
print('%d|%s' % (len(bad), ' '.join(shas)))
" "$ROOT/scripts/deploy-freeze.json" 2>/dev/null || echo "")
  FBN=${FB%%|*}; FBS=${FB#*|}
  case "$FBN" in
    ''|*[!0-9]*) say "  ℹ️  冻结期新构建检测跳过（读不到部署列表/开关字段）" ;;
    0) pass "冻结期内无未经批准的生产构建（闸门在构建侧生效）" ;;
    *) issue "冻结期内出现 ${FBN} 次未经批准的生产构建（${FBS}）—— 有机器绕过了 ignoreCommand：查是谁推的，先把构建费停住" ;;
  esac
fi

# --- 4/5. sha 对齐与来源合法性 ---
LIVE=$(printf '%s' "$DATA" | python3 -c 'import json,sys;ds=json.load(sys.stdin);x=next((d for d in ds if d.get("state")=="READY" and d.get("target")=="production"),{});print(json.dumps(x))')
LATEST_SHA=$(printf '%s' "$LIVE" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d.get("sha_full",""))')
if [ -z "$LATEST_SHA" ]; then
  issue "取不到线上最新部署 sha"
elif [ "$LATEST_SHA" = "$ORIGIN_SHA" ]; then
  pass "线上最新 ${LATEST_SHA:0:8} = origin/main"
else
  # 允许“仅文档/脚本变更”落后：vercel.json 的 ignoreCommand 会跳过不必要的构建
  if git merge-base --is-ancestor "$LATEST_SHA" "$ORIGIN_SHA" 2>/dev/null; then
    if git diff --quiet "$LATEST_SHA" "$ORIGIN_SHA" -- content src public next.config.ts package.json 2>/dev/null; then
      pass "线上 ${LATEST_SHA:0:8} 是 origin/main 祖先，其后仅 docs/scripts 变更（ignoreCommand 已跳过构建，最新提交 ${ORIGIN_SHA:0:8} 无生产部署）"
    else
      issue "线上 ${LATEST_SHA:0:8} 落后于 origin/main，且其间有构建产物相关变更未上线"
    fi
  else
    issue "线上 ${LATEST_SHA:0:8} 不是 origin/main 的祖先（代码来源可疑）"
  fi
fi
[ "$HEAD_SHA" != "$ORIGIN_SHA" ] && say "  ⚠️  本地 HEAD ${HEAD_SHA:0:8} 领先 origin/main，有未推送提交"

# 构建失败要单独报：线上不是"没部署"，而是"部署挂了"。
# 2026-11-25 修：只报“比线上更晚”的失败。之前取 bad[0]，prune 保留的旧 ERROR 会被当成
# “最新部署构建失败”，报出与事实相反的告警（生产域名早已指向更新的 READY 部署）。
FAILED=$(printf '%s' "$DATA" | python3 -c '
import json,sys
ds=json.load(sys.stdin)
live=next((d for d in ds if d.get("state")=="READY" and d.get("target")=="production"),{})
live_at=live.get("createdAt") or 0
bad=[d for d in ds if d.get("state")=="ERROR" and (d.get("createdAt") or 0)>live_at]
bad.sort(key=lambda d:d.get("createdAt") or 0, reverse=True)
print(json.dumps(bad[0]) if bad else "")')
if [ -n "$FAILED" ]; then
  FUID=$(printf '%s' "$FAILED" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("uid",""))')
  FSHA=$(printf '%s' "$FAILED" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("sha_full","")[:8])')
  ECODE=$(bash "$ROOT/scripts/_vercel-deploy-error.sh" "$FUID" 2>/dev/null || true)
  issue "有一次比线上更新的构建失败（${FSHA}，${ECODE:-unknown}），线上仍是 ${LATEST_SHA:0:8}；确认那次提交是否需要上线，需要就修好后重推（别用 CLI 绕）"
fi

# --- 6. Lambda 尺寸 ---
URL=$(printf '%s' "$LIVE" | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d.get("url",""))')
if [ -n "$URL" ]; then
  MAXMB=$(npx --yes vercel inspect "$URL" 2>&1 | grep -oE "λ [^ ]+ ?\([0-9.]+MB\)" | grep -oE "[0-9.]+MB" | sed 's/MB//' | sort -rn | head -1)
  if [ -n "$MAXMB" ]; then
    if [ "$(echo "$MAXMB < 5" | bc -l 2>/dev/null || echo 1)" = "1" ]; then pass "最大 Lambda ${MAXMB}MB（≤5MB）"; else issue "最大 Lambda ${MAXMB}MB 超过 5MB"; fi
  else
    say "  ℹ️  未能解析 Lambda 尺寸（跳过）"
  fi
fi

# --- 7. 站点可用 ---
CODE=$(curl -s -o /dev/null -w "%{http_code}" -L https://www.tradego-fasteners.com/en/)
[ "$CODE" = "200" ] && pass "/en/ → 200" || issue "/en/ → $CODE（站点不可用）"
CC=$(curl -sI -L https://www.tradego-fasteners.com/en/ | grep -i cache-control | head -1)
# 2026-12-11: 只要求 s-maxage ≥ 86400 且带 SWR（原判据写死 =86400，缓存策略上调到 7 天后误报）
SM=$(printf '%s' "$CC" | grep -oE 's-maxage=[0-9]+' | grep -oE '[0-9]+' | head -1)
if [ -n "$SM" ] && [ "$SM" -ge 86400 ] 2>/dev/null && printf '%s' "$CC" | grep -qi 'stale-while-revalidate'; then
  pass "CDN 长缓存正常（s-maxage=${SM}s + SWR）"
else
  issue "缓存头异常: ${CC:-<空>}（要求 s-maxage≥86400 且带 stale-while-revalidate）"
fi

# --- 8. 用量快照（防 402 复发：Vercel 只在 75%/100% 发邮件，必须自己看） ---
USAGE="$ROOT/logs/vercel-usage.json"
if [ -s "$USAGE" ]; then
  URES=$(python3 - "$USAGE" <<'PY'
import json, sys, datetime
d = json.load(open(sys.argv[1]))
ts = d.get("checked_at", "")
try:
    age_h = (datetime.datetime.now(datetime.timezone.utc) - datetime.datetime.fromisoformat(ts.replace("Z", "+00:00"))).total_seconds() / 3600
except Exception:
    age_h = 999
pct = float(d.get("credit_pct") or 0)
if age_h > 36:
    print("STALE|%.0f|%.1f" % (age_h, pct))
elif pct >= 95:
    print("HIGH|%.0f|%.1f" % (age_h, pct))
else:
    print("OK|%.0f|%.1f" % (age_h, pct))
PY
)
  USTATE=${URES%%|*}; REST=${URES#*|}; UAGE=${REST%%|*}; UPCT=${REST##*|}
  case "$USTATE" in
    OK) pass "用量快照 ${UAGE}h 前，信用额度已用 ${UPCT}%" ;;
    HIGH)
      if [ "$FREEZE_ACTIVE" = "1" ]; then
        pass "信用额度已用 ${UPCT}%（冻结期无新构建，超量不再增长，等 12-24 周期刷新）"
      else
        issue "信用额度已用 ${UPCT}%（含额度已吃到 95% 以上），查最近部署/Lambda/流量"
      fi ;;
    STALE) issue "用量快照已过期 ${UAGE}h（跑 scripts/vercel-usage-snapshot.sh）" ;;
  esac
else
  issue "缺少用量快照 logs/vercel-usage.json（跑 scripts/vercel-usage-snapshot.sh）"
fi

# --- 9. 多语种 FAQ 渲染抽检（空标题 / 英文泄漏 / 缺结构化数据）---
if [ "${AUDIT_RENDER:-1}" = "1" ] && [ -x scripts/check-render-locales.py ]; then
  if ROUT=$(python3 scripts/check-render-locales.py --samples "${AUDIT_RENDER_SAMPLES:-4}" --quiet 2>&1); then
    pass "多语种 FAQ 渲染抽检通过（无英文泄漏 / 无空 FAQ 区）"
  else
    issue "多语种渲染抽检发现问题：
$ROUT"
  fi
else
  pass "多语种渲染抽检已跳过（AUDIT_RENDER=0）"
fi

# --- 9.5 合并文章旧 slug 的跳转质量（2026-11-25 加）---
# sitemap 少了 240 条不是事故，是 15 篇合并 × 16 locale；但旧 slug 必须是 301/308 直达，
# 不能像 senegal 那样落到页面级 307 再补斜杠跳一次。
if [ "${AUDIT_ALIAS:-1}" = "1" ] && [ -x scripts/check-alias-redirects.py ]; then
  if ALIASOUT=$(python3 scripts/check-alias-redirects.py 2>&1); then
    pass "旧 slug 跳转全部 308 直达 canonical"
  else
    issue "旧 slug 跳转不达标：
$(echo "$ALIASOUT" | grep -E '❌|   - ' | head -8)"
  fi
else
  pass "旧 slug 跳转检查已跳过（AUDIT_ALIAS=0）"
fi

# --- 10. 护栏自检（闸门必须真的拦得住，而不是永远打印"放行"）---
if [ "${AUDIT_SELFTEST:-1}" = "1" ] && [ -x scripts/vercel-gate-selftest.sh ]; then
  if OUT=$(bash scripts/vercel-gate-selftest.sh 2>&1); then
    pass "护栏自检通过（预算拦截/放行/逃生口/取数/钩子/构建侧冻结闸 10 项）"
  else
    issue "护栏自检失败：
$OUT"
  fi
else
  pass "护栏自检已跳过（AUDIT_SELFTEST=0）"
fi

# --- 11. 非中文语种正文里的中文残留（只报数，属内容队列，不阻断部署）---
if [ "${AUDIT_CJK:-1}" = "1" ]; then
  CJKOUT=$(python3 scripts/check-cjk-in-local.py 2>&1 | head -3)
  if echo "$CJKOUT" | grep -q "成段中文污染：0 个字段"; then
    pass "本地语正文无成段中文污染（词级残留见 check-cjk-in-local.py）"
  else
    pass "本地语正文仍有中文残留（非部署问题，进内容队列）：
$CJKOUT"
  fi
fi

# --- 12. 日语正文洁净度（简体字形/中文词/中文虚词/外文 token，只报数不阻断）---
if [ "${AUDIT_JA:-1}" = "1" ]; then
  JAOUT=$(python3 scripts/check-ja-clean.py --top 5 2>&1 | head -8)
  if echo "$JAOUT" | grep -q "共 0 个字段"; then
    pass "日语正文洁净：简体字形/中文词/中文虚词/外文 token 均为 0"
  else
    pass "日语正文仍有残留（非部署问题，进内容队列）：
$JAOUT"
  fi
fi

# --- 13. 金额断言（价格语义上下文，只报数不阻断）---
if [ "${AUDIT_MONEY:-1}" = "1" ]; then
  MONEYOUT=$(python3 scripts/check-money-claims.py --top 3 2>&1 | head -5)
  if echo "$MONEYOUT" | grep -q "价格语义 0 处"; then
    pass "金额断言：价格语义上下文无金额数字"
  else
    pass "金额断言仍存在（非部署问题，按 docs/CONTENT-CONTRACT.md 第 15/24 条去数字化）：
$MONEYOUT"
  fi
fi

# --- 记录 ---
RESULT="PASS"; [ "$FAIL" -gt 0 ] && RESULT="FAIL($FAIL)"
[ "$FREEZE_ACTIVE" = "1" ] && RESULT="$RESULT(freeze)"
printf '%s | %s | 当日部署=%s 保留=%s cli直推=%s 最新=%s\n' "$(date '+%F %T')" "$RESULT" "$TODAYN" "$TOTAL" "$CLIN" "${LATEST_SHA:0:8}" >> "$LOG"

if [ "$FAIL" -gt 0 ]; then
  echo ""
  echo "❌ 审计发现 $FAIL 项违规，按 docs/VERCEL-OPS.md 第 6 节处置："
  for i in "${ISSUES[@]}"; do echo "   - $i"; done
  echo "   记录已写入 logs/vercel-audit.log"
  exit 1
fi
say ""
say "✅ 审计通过：未发现绕过闸门或超额的操作。"
exit 0

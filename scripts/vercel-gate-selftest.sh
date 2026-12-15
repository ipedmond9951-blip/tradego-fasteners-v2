#!/bin/bash
# 护栏自检：证明预算闸门真的「拦得住」，而不是任何情况下都打印"放行"。
# 背景：2026-11-25 一天真实构建推到 10 次，闸门因为 fail-open（API 读不到就跳过拦截）全程没拦。
# 用法：bash scripts/vercel-gate-selftest.sh   （0=护栏正常，1=护栏坏了）
set -u
FAIL=0
ok()  { echo "  ✅ $1"; }
bad() { echo "  ❌ $1"; FAIL=1; }

# 0) 冻结期必须一律拦（2026-12-14 加）
DEPLOY_BUDGET_READONLY=1 bash scripts/deploy-budget.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -eq 1 ] && ok "冻结期拦下（额度饱和不发版）" || bad "冻结期没拦（rc=${rc}）"

# 1) 预算压到 0 → 必须拦（不依赖 API 是否可读/当日是否已有部署）
#    以下三条测的是"冻结核下面的"预算逻辑，必须显式 DEPLOY_FREEZE_BYPASS=1 才能看到预算本身
DEPLOY_FREEZE_BYPASS=1 DEPLOY_DAILY_LIMIT=0 DEPLOY_BUDGET_READONLY=1 bash scripts/deploy-budget.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -eq 1 ] && ok "预算=0 时拦下（fail-closed）" || bad "预算=0 时没拦（rc=${rc}，护栏 fail-open）"

# 2) 预算放大 → 必须放行（防止修成"永远拦"）
DEPLOY_FREEZE_BYPASS=1 DEPLOY_DAILY_LIMIT=9999 DEPLOY_BUDGET_READONLY=1 bash scripts/deploy-budget.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -eq 0 ] && ok "预算充足时放行" || bad "预算充足仍被拦（rc=${rc}，闸门写死）"

# 3) 逃生口有效
DEPLOY_FREEZE_BYPASS=1 DEPLOY_FORCE=1 bash scripts/deploy-budget.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -eq 0 ] && ok "DEPLOY_FORCE=1 可放行" || bad "DEPLOY_FORCE=1 失效（rc=${rc}）"

# 4) 统一取数脚本可用（promote/prune/audit/ledger 都依赖它）
tmp="$(mktemp)"
python3 scripts/vercel_deployments.py --limit 5 > "$tmp" 2>/dev/null
if python3 - "$tmp" <<'PY'
import json,sys
d=json.load(open(sys.argv[1]))
assert isinstance(d.get("deployments"), list) and len(d["deployments"]) > 0, "无部署记录"
PY
then ok "vercel_deployments.py 取数正常"; else bad "vercel_deployments.py 取数失败（403/空结果）"; fi
rm -f "$tmp"

# 5) 预推送钩子存在且可用
if [ -x .githooks/pre-push ] && [ "$(git config core.hooksPath)" = ".githooks" ]; then
  ok "pre-push 钩子已挂载"
else
  bad "pre-push 未挂载（git config core.hooksPath .githooks）"
fi

# 6) 构建侧冻结闸（2026-12-15 加）：vercel.json 的 ignoreCommand 必须在冻结期跳过构建
#    这是唯一能管住"别的机器/克隆"的拦截点，本机 pre-push 管不到那边。
bash scripts/vercel-ignore-build.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -eq 0 ] && ok "构建侧冻结闸生效（冻结期 → 跳过构建）" || bad "构建侧冻结闸没生效（rc=${rc}，会照常烧额度）"

# 7) 冻结闸必须能放行：开关置 false + 有 content 变更 → 必须构建（防止修成"永远跳过"）
tmpf="$(mktemp)"
printf '{"active": false, "until": "2026-12-24T00:00:00+08:00"}\n' > "$tmpf"
# 取「倒数第二个动过 content 的提交」当 VERCEL_GIT_PREVIOUS_SHA，保证 content 确有差异
prev="$(git log -1 --skip=1 --format=%H -- content 2>/dev/null)"
DEPLOY_FREEZE_FILE="$tmpf" VERCEL_GIT_PREVIOUS_SHA="$prev" bash scripts/vercel-ignore-build.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -ne 0 ] && ok "解冻 + content 变更时正常构建" || bad "解冻后仍跳过构建（rc=${rc}，会发布不了）"

# 8) 解冻 + 与上一部署无差异（仅 docs/scripts）→ 仍应跳过（省额度的老规则不能丢）
DEPLOY_FREEZE_FILE="$tmpf" VERCEL_GIT_PREVIOUS_SHA="$(git rev-parse HEAD)" bash scripts/vercel-ignore-build.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -eq 0 ] && ok "解冻后纯 docs/scripts 变更仍跳过构建" || bad "纯 docs 变更也要构建（rc=${rc}，白烧额度）"

# 9) 到期自动失效：until 在过去 + active=true → 允许构建，不能把站点永久锁死
printf '{"active": true, "until": "2020-01-01T00:00:00+08:00"}\n' > "$tmpf"
DEPLOY_FREEZE_FILE="$tmpf" VERCEL_GIT_PREVIOUS_SHA="$prev" bash scripts/vercel-ignore-build.sh >/dev/null 2>&1
rc=$?; [ "${rc}" -ne 0 ] && ok "冻结到期后自动放行构建" || bad "冻结过期仍拦（rc=${rc}，站点会被永久锁在旧版本）"
rm -f "$tmpf"

[ "$FAIL" -eq 0 ] && echo "✅ 护栏自检通过" || echo "❌ 护栏自检失败"
exit "$FAIL"

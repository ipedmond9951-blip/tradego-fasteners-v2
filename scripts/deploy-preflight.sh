#!/bin/bash
# deploy-preflight.sh — push 之前的本地构建体检（fail-closed）
#
# 背景（2026-11-25）：Vercel 通知邮件显示当天两次生产构建因为同一类本地问题挂掉
# （058ea10 12:51 UTC、a48bd40 11:44 UTC，根因是 favicon.ico 的 PNG 帧不是 RGBA）。
# 每次远端失败都：① 烧掉一次部署额度 ② 让生产域名继续停在旧版本 ③ 触发一封失败邮件。
# 本地先跑一遍 `next build` 的代价远小于一次远端失败，所以把体检前置到 push 之前。
#
# 检查项：
#   0. 产品 GEO 文案脏数据闸门（scripts/check-geo-copy.py）—— 永远跑
#      2026-12-11 加：批 2 千问产出把「正在生成回答 已用 1 分 45 秒」粘进 Meta，
#      人工截短兜底过一次；这类脏数据不该靠人眼，进 push 前一律拦住。
#   1. 品牌资产二进制体检（scripts/check-build-assets.py）—— 永远跑
#   2. 文章 schema 体检（scripts/check-article-schema.sh）—— 本批改了 content/articles 时跑
#   3. 本地 next build —— 本批改了 src/ public/ next.config.ts package.json 时跑
#
# 用法：
#   bash scripts/deploy-preflight.sh                 # 自动判断要跑哪些
#   PREFLIGHT_BUILD=always bash scripts/deploy-preflight.sh   # 强制本地构建
#   PREFLIGHT_SKIP=1 bash scripts/deploy-flush.sh    # 跳过体检（只在明确知道后果时用）
#
# 退出码：0 = 可以推；1 = 体检未通过，别推

set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1

BASELINE="${PREFLIGHT_BASELINE:-$(python3 scripts/_prev-prod-sha.py 2>/dev/null || echo '')}"
BUILD_MODE="${PREFLIGHT_BUILD:-auto}"
FAIL=0

say() { echo "[preflight $(date '+%F %T')] $*"; }

if [ "${PREFLIGHT_SKIP:-0}" = "1" ]; then
  say "⚠️  PREFLIGHT_SKIP=1，跳过本地体检（远端失败将直接烧部署额度）"
  exit 0
fi

say "本地构建体检开始（baseline=${BASELINE:0:8}${BASELINE:+...}）"

# 远端只构建“已提交”的树，本地构建读的是工作区。两者不一致时体检结论会失真，必须先说清楚。
DIRTY="$(git diff --name-only HEAD -- content src public next.config.ts package.json 2>/dev/null | head -3)"
if [ -n "$DIRTY" ]; then
  say "⚠️  工作区有未提交改动（本地构建会包含它们，远端不会）：$(echo "$DIRTY" | tr '\n' ' ')"
fi

# 0) 产品 GEO 文案脏数据（中文残留、界面残句、结构缺失、硬禁词）
# 注意：不能写成 `python3 ... | tail -3`——管道退出码是 tail 的，闸门会变成摆设。
GEO_CHECK="$(python3 scripts/check-geo-copy.py 2>&1)"; GEO_RC=$?
echo "$GEO_CHECK" | tail -3
if [ "$GEO_RC" -eq 0 ]; then
  say "GEO 文案脏数据闸门 OK"
else
  say "❌ GEO 文案脏数据闸门未通过（明细：python3 scripts/check-geo-copy.py）"
  FAIL=1
fi

# 1) 品牌资产（本次事故根因）
if python3 scripts/check-build-assets.py; then
  say "品牌资产 OK"
else
  say "❌ 品牌资产体检未通过"
  FAIL=1
fi

# 变更范围：优先用“上一次成功上线的 sha..HEAD”，拿不到就退回“origin/main..HEAD”
if [ -n "$BASELINE" ] && git cat-file -e "$BASELINE" 2>/dev/null; then
  DIFF_BASE="$BASELINE"
else
  DIFF_BASE="$(git rev-parse origin/main 2>/dev/null || git rev-parse HEAD)"
fi
CHANGED="$(git diff --name-only "$DIFF_BASE"..HEAD 2>/dev/null || true)"

# 2) 文章 schema（改过文章才跑）
if printf '%s\n' "$CHANGED" | grep -q '^content/articles/'; then
  if bash scripts/check-article-schema.sh >/tmp/preflight-schema.log 2>&1; then
    say "文章 schema OK"
  else
    say "❌ 文章 schema 未通过（见 /tmp/preflight-schema.log 末尾）"
    tail -20 /tmp/preflight-schema.log
    FAIL=1
  fi
else
  say "本批未改 content/articles，跳过 schema"
fi

# 2b) 模板残留（2026-12-01 加）：批量脚本很容易把"Case N: … in <文章标题>"这类模具写回正文，
#     Google 按低质处理、AI 也摘不出东西。扫描只要 1 秒，所以每批都跑。
if python3 scripts/check-template-residue.py >/tmp/preflight-residue.log 2>&1; then
  say "模板残留 OK"
else
  say "❌ 检测到模板残留（见 /tmp/preflight-residue.log 末尾）"
  tail -12 /tmp/preflight-residue.log
  FAIL=1
fi

# 3) 本地构建（改代码/资产/依赖才跑）
NEED_BUILD=0
case "$BUILD_MODE" in
  always) NEED_BUILD=1 ;;
  never) NEED_BUILD=0 ;;
  auto)
    if printf '%s\n' "$CHANGED" | grep -qE '^(src/|public/|next\.config\.|package(-lock)?\.json|tsconfig\.json)'; then
      NEED_BUILD=1
    fi
    ;;
esac

if [ "$NEED_BUILD" -eq 1 ]; then
  say "改动触及构建代码/资产，跑本地 next build（这是唯一能复现远端报错的办法）"
  ATTEMPT=0
  BUILD_OK=0
  while [ "$ATTEMPT" -lt 2 ]; do
    ATTEMPT=$((ATTEMPT + 1))
    if npm run build >/tmp/preflight-build.log 2>&1; then
      BUILD_OK=1
      break
    fi
    # 2026-11-25 实测：另一个 agent 正在写文章 JSON 时，构建期读目录会读到半截文件，
    # 报 `SyntaxError: Unexpected end of JSON input`。这是竞态、不是代码坏了 —— 等一会儿重跑一次。
    if grep -qE 'Unexpected end of JSON input|in JSON at position|Unexpected token .* in JSON' /tmp/preflight-build.log; then
      say "⚠️  构建撞上 JSON 写入竞态（Unexpected end of JSON input），15s 后重试一次"
      sleep 15
      continue
    fi
    break
  done
  if [ "$BUILD_OK" -eq 1 ]; then
    say "本地构建 OK（第 ${ATTEMPT} 次；日志 /tmp/preflight-build.log）"
  else
    say "❌ 本地构建失败，远端必然失败 —— 不要 push。日志末尾："
    tail -40 /tmp/preflight-build.log
    FAIL=1
  fi
else
  say "本批未触及 src/public/依赖，跳过本地构建"
fi

# 4) sitemap 与 noindex 一致性（2026-11-30 新增）：GSC 那次"站点地图里的网页被 noindex 排除"
#    就是 sitemap 过滤逻辑与页面 noindex 判定各走一套造成的，构建完必须对账。
if [ -f .next/BUILD_ID ]; then
  if bash scripts/check-sitemap-indexability.sh; then
    say "sitemap/索引一致性 OK"
  else
    say "❌ sitemap/索引一致性未通过（见上方 [sitemap-guard] 输出）"
    FAIL=1
  fi
else
  say "未跑构建，跳过 sitemap 产物核对"
fi

# 5) 站内 URL 形态（2026-12-10 新增）：GSC「网页会自动重定向」1,938 条的根因不是重定向配置，
#    而是 JSON-LD 自己在拼 URL：`${baseUrl}${localePrefix}/products` 在 localePrefix 已带尾斜杠时
#    产出 /hi//products；英语语种又产出 /products（缺 /en/ 缺尾斜杠）。documents 页的包屑还传了
#    /{locale}/documents 让组件再补一次，产出 /en//en/documents/。每页几十个，Google 全记进
#    重定向/404 桶，而且"验证修复"永远过不了，因为源头还在生产。这个检查直接读渲染产物，
#    任何组件拼错都会在这里现形——不靠人肉 review。
if [ -f .next/BUILD_ID ]; then
  if python3 scripts/check-site-urls.py >/tmp/preflight-site-urls.log 2>&1; then
    say "站内 URL 形态 OK"
  else
    say "❌ 站内 URL 形态不合规（见 /tmp/preflight-site-urls.log 末尾）"
    tail -30 /tmp/preflight-site-urls.log
    FAIL=1
  fi
else
  say "未跑构建，跳过站内 URL 形态检查"
fi


# 6) on-page 体检（2026-12-11 新增，只告警不阻断）
#    来历：参考 aevans-eng/seo-skill 的"直接读 HTML 做基础体检"做法，补上我们缺的那一层——
#    title/description 长度、H1 数量、canonical、OG、hreflang、JSON-LD 字段完整性。
#    为什么不 fail-closed：6 千页里标题长度的历史欠账还不少，且营销页阈值本身可商量；
#    致命项（缺 title/description/canonical、H1≠1、JSON-LD 解析失败）才值得拦，见脚本退出码。
if [ -f .next/BUILD_ID ]; then
  if python3 scripts/audit-onpage-seo.py --limit 3 >/tmp/preflight-onpage.log 2>&1; then
    say "on-page 体检 OK（$(grep -c . /tmp/preflight-onpage.log) 行报告）"
  else
    say "⚠️  on-page 体检有致命项（不阻断，见 /tmp/preflight-onpage.log）"
    grep -A3 "致命项" /tmp/preflight-onpage.log | head -20
  fi
else
  say "未跑构建，跳过 on-page 体检"
fi

if [ "$FAIL" -ne 0 ]; then
  say "❌ 体检未通过，push 中止（修好再跑，或明确 PREFLIGHT_SKIP=1 承担后果）"
  exit 1
fi
say "✅ 体检通过，可以 push"
exit 0

#!/bin/bash
# post-deploy-verify.sh - 上线后逐 URL 复核
# 用法: bash scripts/post-deploy-verify.sh [--site https://www.tradego-fasteners.com] [--json]
# 输出: 每个 URL 一行结论；有 FAIL 时退出码 1，只有 WARN 时退出码 0。
# 检查项: HTTP 状态 / title 长度 / description 长度 / canonical 自指 / hreflang 数量 /
#         robots 含 max-image-preview:large / 无 meta keywords / JSON-LD 顶层类型
#
# 2026-12-02: 复核前先等本次提交真正上线（默认行为，见下方「等上线」段）。
#   原来 push 完立刻跑：构建还没 READY、三个域名还钉在旧部署上，检查的其实是上一版，
#   零点部署任务因此看不到新口径（或反过来报假失败）。
#   只想核对当前线上版本（不等待、不 promote）：POST_DEPLOY_NOWAIT=1 bash scripts/post-deploy-verify.sh
set -uo pipefail

SITE="${SITE:-https://www.tradego-fasteners.com}"
JSON=0
while [ $# -gt 0 ]; do
  case "$1" in
    --site) SITE="$2"; shift 2 ;;
    --json) JSON=1; shift ;;
    *) shift ;;
  esac
done

# ── 等上线（2026-12-02 加）──────────────────────────────────────────────
# 复用仓库唯一 promote 通道：等 HEAD 的部署 READY → 切三个生产域名 → 再复核。
# 两种"不用等"的情况：
#   1) 本批相对上一次上线版本只改 docs/scripts → vercel.json 的 ignoreCommand 跳过构建，
#      线上版本本来就不变（这种提交连部署记录都不会留，等下去只会白等）。
#   2) 等了 GRACE 秒还没有这条提交的部署记录 → 判定为未触发构建，复核当前线上版本。
if [ "${POST_DEPLOY_NOWAIT:-0}" != "1" ] && [ -f scripts/vercel-promote-wait.sh ] \
   && git rev-parse --git-dir >/dev/null 2>&1; then
  HEAD_SHA="$(git rev-parse HEAD)"
  WAIT_TIMEOUT="${DEPLOY_WAIT_TIMEOUT:-1500}"
  GRACE="${POST_DEPLOY_GRACE:-120}"
  PREV_SHA="$(python3 scripts/_prev-prod-sha.py 2>/dev/null || true)"
  BUILD_PATHS=""
  [ -n "$PREV_SHA" ] && git cat-file -e "$PREV_SHA^{commit}" 2>/dev/null \
    && BUILD_PATHS="$(git diff --name-only "$PREV_SHA"..HEAD -- content src public next.config.ts package.json 2>/dev/null | head -1)"
  if [ -n "$PREV_SHA" ] && [ -z "$BUILD_PATHS" ]; then
    echo "ℹ️  本批相对 ${PREV_SHA:0:8} 只改 docs/scripts，ignoreCommand 会跳过构建，线上版本不变；直接复核当前线上版本" >&2
  else
    echo "⏳ 等 ${HEAD_SHA:0:8} 构建 READY 并切到生产域名（超时 ${WAIT_TIMEOUT}s；只想核对现状用 POST_DEPLOY_NOWAIT=1）" >&2
    # 先给构建记录一点出现的时间，避免"还没建好记录"被当成"没触发"而白等满超时
    i=0
    while [ "$i" -lt "$GRACE" ]; do
      SEEN=$(python3 scripts/vercel_deployments.py --limit 50 2>/dev/null | SHA="$HEAD_SHA" python3 -c '
import json,os,sys
want=os.environ["SHA"]
try: ds=json.load(sys.stdin).get("deployments",[])
except Exception: ds=[]
print(any(((x.get("meta") or {}).get("githubCommitSha") or "")==want for x in ds))
' 2>/dev/null)
      [ "$SEEN" = "True" ] && break
      sleep 10; i=$((i+10))
    done
    if [ "$SEEN" != "True" ]; then
      echo "ℹ️  ${GRACE}s 内没有 ${HEAD_SHA:0:8} 的部署记录（多半被 ignoreCommand 跳过），线上版本不变；复核当前线上版本" >&2
    elif TIMEOUT="$WAIT_TIMEOUT" bash scripts/vercel-promote-wait.sh --sha "$HEAD_SHA"; then
      echo "✅ ${HEAD_SHA:0:8} 已切到生产域名，开始复核" >&2
    else
      STATE=$(python3 scripts/vercel_deployments.py --limit 50 2>/dev/null | SHA="$HEAD_SHA" python3 -c '
import json,os,sys
want=os.environ["SHA"]
try: ds=json.load(sys.stdin).get("deployments",[])
except Exception: ds=[]
for x in ds:
    if ((x.get("meta") or {}).get("githubCommitSha") or "")==want:
        print(x.get("readyState") or x.get("state") or "UNKNOWN"); break
else: print("NOTFOUND")
' 2>/dev/null)
      echo "❌ ${HEAD_SHA:0:8} 未能在 ${WAIT_TIMEOUT}s 内上线（最后状态 ${STATE:-UNKNOWN}），下面的复核结果不可信" >&2
      exit 1
    fi
  fi
fi

python3 - "$SITE" "$JSON" <<'PY'
import sys, re, json, urllib.request, urllib.error, html

site = sys.argv[1].rstrip('/')
as_json = sys.argv[2] == "1"

PATHS = [
    ("首页 en", "/en/", {"organization", "localbusiness", "videoobject"}),
    ("首页 zh", "/zh/", {"organization", "localbusiness"}),
    ("FAQ", "/en/faq/", set()),
    ("About", "/en/about/", set()),
    ("Documents", "/en/documents/", set()),
    ("联系页", "/en/contact/", {"localbusiness"}),
    ("产品列表", "/en/products/", set()),
    ("产品详情", "/en/products/self-drilling-screws/", set()),
    ("文章列表", "/en/industry/", set()),
    ("文章详情", "/en/industry/roofing-screws-vs-ibr-nails/", {"article"}),
    ("zh 产品列表", "/zh/products/", set()),
]

UA = {"User-Agent": "Mozilla/5.0 TradeGoPostDeployVerify/1.0"}

def get(url, follow=True):
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k): return None
    opener = urllib.request.build_opener() if follow else urllib.request.build_opener(NoRedirect)
    req = urllib.request.Request(url, headers=UA)
    try:
        with opener.open(req, timeout=30) as r:
            return r.status, r.geturl(), r.read().decode("utf-8", "ignore")
    except urllib.error.HTTPError as e:
        return e.code, url, ""
    except Exception as e:
        return 0, url, str(e)

def meta(html_text, name):
    for pat in (rf'<meta[^>]+name="{name}"[^>]+content="([^"]*)"',
                rf'<meta[^>]+content="([^"]*)"[^>]+name="{name}"'):
        m = re.search(pat, html_text, re.I)
        if m: return html.unescape(m.group(1))
    return None

def prop_meta(html_text, prop):
    for pat in (rf'<meta[^>]+property="{prop}"[^>]+content="([^"]*)"',
                rf'<meta[^>]+content="([^"]*)"[^>]+property="{prop}"'):
        m = re.search(pat, html_text, re.I)
        if m: return html.unescape(m.group(1))
    return None

def ld_types(html_text):
    types = set()
    for m in re.finditer(r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>', html_text, re.S | re.I):
        raw = m.group(1).strip()
        try:
            data = json.loads(raw)
        except Exception:
            types.add("!invalid-json")
            continue
        items = data if isinstance(data, list) else [data]
        for it in items:
            if not isinstance(it, dict): continue
            g = it.get("@graph")
            if isinstance(g, list):
                for node in g:
                    if isinstance(node, dict) and node.get("@type"):
                        t = node["@type"]
                        types.update(t if isinstance(t, list) else [t])
            if it.get("@type"):
                t = it["@type"]
                types.update(t if isinstance(t, list) else [t])
    return {str(t).lower() for t in types}

results = []
for label, path, expect in PATHS:
    url = site + path
    status, final, body = get(url)
    row = {"label": label, "path": path, "status": status, "fails": [], "warns": []}
    if status != 200 or not body:
        row["fails"].append(f"HTTP {status}")
        results.append(row); continue

    title = re.search(r"<title[^>]*>(.*?)</title>", body, re.S | re.I)
    title = html.unescape(title.group(1).strip()) if title else ""
    desc = meta(body, "description") or prop_meta(body, "og:description") or ""
    canon = re.search(r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"', body, re.I)
    canon = canon.group(1) if canon else ""
    hreflangs = re.findall(r'<link[^>]+rel="alternate"[^>]+hreflang="([^"]+)"', body, re.I)
    robots = meta(body, "robots") or ""
    keywords = meta(body, "keywords")
    types = ld_types(body)

    row.update(title=title, desc=desc, canonical=canon,
               hreflang=len(hreflangs), robots=robots, types=sorted(types))

    if not title: row["fails"].append("缺 title")
    elif len(title) > 60: row["fails"].append(f"title {len(title)}>60")
    elif len(title) > 58: row["warns"].append(f"title {len(title)} 接近上限")

    if not desc: row["fails"].append("缺 description")
    elif len(desc) > 155: row["fails"].append(f"desc {len(desc)}>155")
    elif len(desc) < 70: row["warns"].append(f"desc {len(desc)}<70 偏短")

    if not canon: row["fails"].append("缺 canonical")
    else:
        norm = lambda u: u.split("?")[0].rstrip("/")
        if norm(canon) != norm(final): row["fails"].append(f"canonical 不自指: {canon}")

    if row["hreflang"] < 10: row["fails"].append(f"hreflang 仅 {row['hreflang']} 条")
    if "max-image-preview:large" not in robots:
        row["fails"].append("robots 缺 max-image-preview:large")
    if keywords: row["fails"].append("出现 meta keywords（应移除）")
    if "!invalid-json" in types: row["fails"].append("JSON-LD 解析失败")

    for t in expect:
        if t not in types: row["fails"].append(f"缺 {t}")
    if expect and any(t not in expect for t in types if t not in {"website", "breadcrumblist", "organization"}):
        pass  # 允许额外类型，仅记录

    results.append(row)

# /industry/<slug>/ 无前缀必须 308 到 /en/industry/<slug>/
s, final, _ = get(site + "/industry/roofing-screws-vs-ibr-nails/", follow=False)
redirect = {"label": "无前缀 308", "status": s, "fails": [], "warns": [], "location": final}
if s != 308: redirect["fails"].append(f"期望 308，实际 {s}")

if as_json:
    print(json.dumps({"site": site, "results": results, "redirect": redirect}, ensure_ascii=False, indent=1))
    sys.exit(1 if any(r["fails"] for r in results) or redirect["fails"] else 0)

fail_n = warn_n = 0
print(f"🔎 上线后复核 {site}")
print(f"{'页面':<12}{'状态':<6}{'title':>6}{'desc':>6}{'hreflang':>9}  结论")
for r in results:
    st = "FAIL" if r["fails"] else ("WARN" if r["warns"] else "OK")
    fail_n += bool(r["fails"]); warn_n += (not r["fails"] and bool(r["warns"]))
    t = len(r.get("title", "")); d = len(r.get("desc", ""))
    print(f"{r['label']:<12}{r['status']:<6}{t:>6}{d:>6}{r.get('hreflang', 0):>9}  {st}" +
          (f"  ← {'; '.join(r['fails'] + r['warns'])}" if (r['fails'] or r['warns']) else ""))

s = redirect["status"]
print(f"{redirect['label']:<12}{s:<6}{'-':>6}{'-':>6}{'-':>9}  {'OK' if not redirect['fails'] else 'FAIL'}" +
      (f"  ← {'; '.join(redirect['fails'])}" if redirect['fails'] else f"  → {redirect.get('location','')}"))

print(f"\n合计: FAIL {fail_n} / WARN {warn_n} / 共 {len(results)+1} 项")
sys.exit(1 if fail_n or redirect["fails"] else 0)
PY

#!/usr/bin/env python3
"""
站内 on-page SEO 体检（静态扫描构建产物，不联网、不调 API）

来历：2026-12-11 看抖音「独立站大师兄」的《大佬私藏的五个SEO skills》，
其中第 5 个 aevans-eng/seo-skill 的做法是"直接读 HTML 做基础体检"——
Meta / OG / JSON-LD / 内容 / 站点文件 / 技术五项。我们已经有
check-site-urls.py 管 URL 形态，但没有逐页看 title/description/OG/H1/
canonical/hreflang/结构化数据完整性的东西，这就是那个缺口。

用法：
  python3 scripts/audit-onpage-seo.py                 # 全量体检，打印汇总
  python3 scripts/audit-onpage-seo.py --limit 5       # 每类问题只列 5 条
  python3 scripts/audit-onpage-seo.py --only product  # 只看产品页
  python3 scripts/audit-onpage-seo.py --json out.json # 落结构化结果
  python3 scripts/audit-onpage-seo.py --selftest      # 自测解析逻辑

退出码：致命项（缺 title / 缺 description / H1 数量≠1 / 缺 canonical /
JSON-LD 解析失败）有任何一条命中即 1，其余只报告不阻断。

设计原则：
  - 只读 .next/server/app 下的产物，构建过才有数据（和 check-site-urls.py 一致）
  - 阈值给的是"建议区间"，超区间记为告警，不算致命（避免把 6 千页全判死）
  - 不猜语种、不改文件，只出清单
"""
import argparse
import html as html_lib
import json
import os
import re
import sys
from collections import Counter, defaultdict

SITE = "https://www.tradego-fasteners.com"
ROOT = ".next/server/app"
LOCALES = ["en", "zh", "es", "fr", "pt", "ar", "ru", "ja", "de", "hi"]

# title / description 建议区间
# 按"显示宽度"而不是字符数判：Google 是按像素截断的，一个汉字约占两个拉丁字母的宽度。
# 2026-12-11 修：原来用字符数，导致 316/362 条 description-short、152/157 条 title-short
# 全是中文和日文的假告警（中文 44 字 ≈ 88 宽，实际完全够用）。阈值换算：
#   title  ~600px ≈ 60 拉丁字符宽 → 25–60
#   desc  ~155 字符 ≈ 155 宽（略宽一点容忍）→ 70–160
TITLE_MIN_W, TITLE_MAX_W = 25, 60
DESC_MIN_W, DESC_MAX_W = 70, 160

# 兼容旧名（selftest / 外部引用）
TITLE_MIN, TITLE_MAX = TITLE_MIN_W, TITLE_MAX_W
DESC_MIN, DESC_MAX = DESC_MIN_W, DESC_MAX_W

RE_TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.S | re.I)
RE_DESC = re.compile(r'<meta[^>]+name=["\']description["\'][^>]+content=["\'](.*?)["\']', re.S | re.I)
RE_DESC_ALT = re.compile(r'<meta[^>]+content=["\'](.*?)["\'][^>]+name=["\']description["\']', re.S | re.I)
RE_CANON = re.compile(r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\'](.*?)["\']', re.I)
RE_H1 = re.compile(r"<h1[\s>]", re.I)
RE_OG = re.compile(r'<meta[^>]+property=["\']og:([a-z:]+)["\'][^>]+content=["\'](.*?)["\']', re.I)
RE_ALTLINK = re.compile(r'<link[^>]+rel=["\']alternate["\'][^>]+hreflang=["\']([^"\']+)["\'][^>]+href=["\']([^"\']+)["\']', re.I)
RE_LD = re.compile(r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', re.S | re.I)
RE_ROBOTS = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]+content=["\']([^"\']*)["\']', re.I)

# 各 @type 的最低字段要求
SCHEMA_REQUIRED = {
    "Product": ["name", "image", "description"],
    "Organization": ["name", "url", "logo"],
    "LocalBusiness": ["name", "address", "description"],
    "WebSite": ["name", "url"],
    "BreadcrumbList": ["itemListElement"],
    "Article": ["headline", "datePublished"],
    "NewsArticle": ["headline", "datePublished"],
    "VideoObject": ["name", "uploadDate", "thumbnailUrl"],
    "FAQPage": ["mainEntity"],
    "Offer": ["price", "priceCurrency"],
}


def file_to_url(path):
    rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
    rel = re.sub(r"\.html$", "", rel)
    if rel.endswith("/index"):
        rel = rel[: -len("index")]
    elif rel == "index":
        rel = ""
    return f"{SITE}/{rel}" if not rel.endswith("/") else SITE + "/" + rel


def locale_of(url):
    m = re.match(re.escape(SITE) + r"/([a-z]{2})(/|$)", url)
    return m.group(1) if m and m.group(1) in LOCALES else None


def iter_items(doc):
    """展开 @graph 与数组，逐条 yield dict"""
    stack = [doc]
    while stack:
        cur = stack.pop()
        if isinstance(cur, list):
            stack.extend(cur)
        elif isinstance(cur, dict):
            if "@graph" in cur and isinstance(cur["@graph"], list):
                stack.extend(cur["@graph"])
            else:
                yield cur


def vis_width(text):
    """按显示宽度计数：全角/宽字符（中日韩、阿拉伯-呈现形）记 2，组合记 0，其余记 1。"""
    import unicodedata
    w = 0
    for ch in text:
        if unicodedata.combining(ch):
            continue
        w += 2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1
    return w


def audit_page(path):
    """返回 dict：致命问题 / 告警，均为字符串列表"""
    html = open(path, encoding="utf-8", errors="ignore").read()
    url = file_to_url(path)
    loc = locale_of(url)
    fatal, warn = [], []

    # --- title
    m = RE_TITLE.search(html)
    # Next 会把撇号等字符转成 &#x27; / &amp;，不去转义会把 "Durban's" 这种算成多 6 个字符，
    # 直接造成 description-long 假告警（2026-12-11 实测 58 条里大半是这个原因）
    title = re.sub(r"\s+", " ", html_lib.unescape(m.group(1))).strip() if m else ""
    if not title:
        fatal.append("title-missing")
    else:
        n = vis_width(title)
        if n < TITLE_MIN_W:
            warn.append(f"title-short({n}w/{len(title)}c)")
        elif n > TITLE_MAX_W:
            warn.append(f"title-long({n}w/{len(title)}c)")

    # --- meta description
    md = RE_DESC.search(html) or RE_DESC_ALT.search(html)
    desc = re.sub(r"\s+", " ", html_lib.unescape(md.group(1))).strip() if md else ""
    if not desc:
        fatal.append("description-missing")
    else:
        n = vis_width(desc)
        if n < DESC_MIN_W:
            warn.append(f"description-short({n}w/{len(desc)}c)")
        elif n > DESC_MAX_W:
            warn.append(f"description-long({n}w/{len(desc)}c)")

    # --- H1
    h1 = len(RE_H1.findall(html))
    if h1 != 1:
        fatal.append(f"h1-count({h1})")

    # --- canonical
    c = RE_CANON.search(html)
    canon = c.group(1).strip() if c else ""
    if not canon:
        fatal.append("canonical-missing")
    else:
        if not canon.startswith(SITE):
            warn.append("canonical-not-https-www")
        if not canon.endswith("/") and not re.search(r"\.[a-z0-9]{2,4}$", canon):
            warn.append("canonical-no-trailing-slash")
        if loc and locale_of(canon) and locale_of(canon) != loc:
            warn.append("canonical-other-locale")

    # --- OG
    og = {k: v for k, v in RE_OG.findall(html)}
    for k in ("title", "description", "image"):
        if not og.get(k):
            warn.append(f"og-{k}-missing")

    # --- hreflang
    alts = RE_ALTLINK.findall(html)
    if not alts:
        warn.append("hreflang-missing")
    else:
        langs = {a[0].lower() for a in alts}
        if "x-default" not in langs:
            warn.append("hreflang-xdefault-missing")

    # --- robots meta
    rm = RE_ROBOTS.search(html)
    noindex = bool(rm and "noindex" in rm.group(1).lower())
    if noindex:
        warn.append("meta-noindex")

    # --- JSON-LD
    blocks = RE_LD.findall(html)
    if not blocks:
        warn.append("jsonld-missing")
    types = []
    for b in blocks:
        try:
            doc = json.loads(b)
        except Exception:
            fatal.append("jsonld-parse-fail")
            continue
        for item in iter_items(doc):
            t = item.get("@type")
            if isinstance(t, list):
                t = t[0] if t else None
            if not t:
                continue
            types.append(t)
            need = SCHEMA_REQUIRED.get(t)
            if not need:
                continue
            for field in need:
                if item.get(field) in (None, "", [], {}):
                    warn.append(f"schema-{t}-{field}-missing")

    # 301/308 迁移占位页（title 含 Page Moved）与 noindex 页是故意排除的，
    # 不该按"正常页"的标准判死：把它们单列成 stub，只计数不阻断。
    # 另外 Next 预渲染失败的 __next_error__ 外壳（根页/未生成语种）也按 stub 处理
    is_stub = noindex or "page moved" in title.lower() or "__next_error__" in html
    if is_stub:
        warn.extend(f"stub:{f}" for f in fatal)
        fatal = []

    return {
        "url": url,
        "locale": loc,
        "stub": is_stub,
        "fatal": fatal,
        "warn": warn,
        "types": sorted(set(types)),
        "title": title,
        "desc_len": len(desc),
    }


def selftest():
    """用最小 HTML 片段验证判据，避免"跑通了但判错" """
    cases = [
        (
            "good",
            """<title>A perfectly fine page title here</title>
            <meta name="description" content="%s">
            <link rel="canonical" href="https://www.tradego-fasteners.com/en/about/">
            <h1>x</h1><link rel="alternate" hreflang="en" href="/en/about/">
            <link rel="alternate" hreflang="x-default" href="/en/about/">
            <meta property="og:title" content="t"><meta property="og:description" content="d">
            <meta property="og:image" content="i">
            <script type="application/ld+json">{"@type":"Organization","name":"n","url":"u","logo":"l"}</script>"""
            % ("d" * 80),
            [],
        ),
        ("no-title", "<h1>x</h1>", ["title-missing"]),
        (
            "h1-two",
            """<title>A perfectly fine page title here</title>
            <meta name="description" content="%s"><h1>a</h1><h1>b</h1>""" % ("d" * 80),
            ["h1-count(2)"],
        ),
        (
            "jsonld-broken",
            """<title>A perfectly fine page title here</title>
            <meta name="description" content="%s"><h1>a</h1>
            <script type="application/ld+json">{oops}</script>""" % ("d" * 80),
            ["jsonld-parse-fail"],
        ),
    ]
    ok = True
    for name, html, expect in cases:
        tmp = f"/tmp/_audit_selftest_{name}.html"
        open(tmp, "w", encoding="utf-8").write(html)
        res = audit_page(tmp)
        fatal = res["fatal"]
        good = all(e in fatal for e in expect) and (not expect or fatal)
        print(f"[selftest] {name}: fatal={fatal} {'OK' if good else 'FAIL'}")
        ok = ok and good
        os.remove(tmp)
    print("[selftest]", "PASS" if ok else "FAIL")
    return 0 if ok else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=ROOT)
    ap.add_argument("--limit", type=int, default=8, help="每类问题列几条样本")
    ap.add_argument("--only", default=None, help="只查 URL 含该串的页面")
    ap.add_argument("--json", default=None, help="把完整结果写到文件")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()

    if args.selftest:
        return selftest()

    if not os.path.isdir(args.root):
        print(f"❌ 找不到构建产物 {args.root}（先 npm run build）")
        return 1

    files = []
    for dirpath, _dirnames, filenames in os.walk(args.root):
        for fn in filenames:
            if not fn.endswith(".html"):
                continue
            p = os.path.join(dirpath, fn)
            if "_not-found" in p or "_global-error" in p:
                continue
            files.append(p)
    files.sort()

    if args.only:
        files = [f for f in files if args.only in f]

    fatal_counter = Counter()
    warn_counter = Counter()
    samples = defaultdict(list)
    type_counter = Counter()
    rows = []

    for p in files:
        r = audit_page(p)
        rows.append(r)
        for k in r["types"]:
            type_counter[k] += 1
        for k in r["fatal"]:
            fatal_counter[k] += 1
            if len(samples[k]) < args.limit:
                samples[k].append(r["url"])
        for k in r["warn"]:
            kk = re.sub(r"\(\d+\)", "", k)
            warn_counter[kk] += 1
            if len(samples[kk]) < args.limit:
                samples[kk].append(r["url"])

    n = len(files)
    print(f"扫描 {n} 个 HTML（{args.root}）")
    print(f"结构化数据类型分布：{', '.join(f'{k}×{v}' for k, v in type_counter.most_common(12))}")

    stub_n = sum(1 for r in rows if r.get("stub"))
    bad = sum(1 for r in rows if r["fatal"])
    print(f"\n其中 noindex/迁移占位页 {stub_n} 个（不计入致命项）")
    print(f"\n致命项：{bad} 个页面")
    for k, v in fatal_counter.most_common():
        print(f"  {k}: {v}")
        for u in samples[k]:
            print(f"    - {u}")
    if not fatal_counter:
        print("  ✅ 无")

    print("\n告警（不阻断）：")
    for k, v in warn_counter.most_common():
        print(f"  {k}: {v}")
        for u in samples[k][: min(3, args.limit)]:
            print(f"    - {u}")
    if not warn_counter:
        print("  ✅ 无")

    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(rows, f, ensure_ascii=False, indent=1)
        print(f"\n完整结果 → {args.json}")

    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""check-site-urls.py — 站内绝对 URL 形态体检（fail-closed，挂进 deploy-preflight）

背景（2026-12-10）：GSC「网页会自动重定向」验证失败 1,938 条，钻进去看样本全是同一页的
变体（裸域 / 缺尾斜杠）。根因不是重定向配置，而是我们自己的 JSON-LD 在拼 URL：

    const localePrefix = locale === 'en' ? '' : `/${locale}/`   # 前缀已带尾斜杠
    url: `${baseUrl}${localePrefix}/products`                   # 又拼了 /products
    → 非英语：https://www.../hi//products   （双斜杠）
    → 英语：  https://www.../products        （缺 /en/ 且缺尾斜杠，落 307）

同类问题还有 documents 页面包屑传 `/{locale}/documents`，组件又补一次 locale，
产出 /en//en/documents/。这类 URL 每页几十个，Google 全记进重定向/404 桶，
且"验证修复"永远过不了——因为源头还在持续生产。

本脚本在构建产物里直接读渲染结果（不是读源码正则），所以能兜住任何组件的拼接错误。

检查对象（构建产物 .next/server/app/**/*.html）：
  1. <script type="application/ld+json"> 里的所有站内 URL
  2. <link rel="canonical">
  3. <link rel="alternate" hreflang>
  4. <meta property="og:url">

判定规则（任一命中即失败）：
  A. 主机不是 https://www.tradego-fasteners.com（裸域也算错，会多一跳 301）
  B. path 里出现 //（双斜杠）
  C. path 不以 / 结尾，且最后一段没有文件扩展名（缺尾斜杠 → 308）
  D. path 里出现重复语种段，如 /en/en/、/hi/hi/
  E. path 首段既不是十语种之一，也不是已知资源前缀

用法：
  python3 scripts/check-site-urls.py                    # 全量扫（构建后）
  python3 scripts/check-site-urls.py --sample 200       # 只扫每个语种目录前 200 个文件
  python3 scripts/check-site-urls.py --root /tmp/x      # 扫别的目录（自测用）
  python3 scripts/check-site-urls.py --selftest         # 规则自检

退出码：0 = 干净；1 = 有畸形 URL（会拦住 push）
"""
from __future__ import annotations

import argparse
import os
import re
import sys
from collections import Counter

SITE = "https://www.tradego-fasteners.com"
LOCALES = {"en", "zh", "es", "ar", "fr", "pt", "ru", "ja", "de", "hi"}
RESOURCE_PREFIX = {"_next", "images", "api", "data", "fonts", "videos", "static"}
RESOURCE_EXT = {
    ".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".svg", ".ico",
    ".css", ".js", ".json", ".xml", ".txt", ".webmanifest", ".pdf",
    ".mp4", ".webm", ".woff", ".woff2", ".ttf", ".zip",
}

LD_RE = re.compile(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', re.S)
CANON_RE = re.compile(r'<link[^>]*rel="canonical"[^>]*href="([^"]+)"')
HREFLANG_RE = re.compile(r'<link[^>]*hrefLang="([^"]+)"[^>]*href="([^"]+)"', re.I)
OGURL_RE = re.compile(r'<meta[^>]*property="og:url"[^>]*content="([^"]+)"')
ABS_URL_RE = re.compile(r"https?://[^\s\"'<>\\]+")


def last_seg(path: str) -> str:
    return path.rstrip("/").rsplit("/", 1)[-1] if path.strip("/") else ""


def check_url(url: str, self_locale: str | None, allowed_heads: set[str] | None = None,
              src: str = "") -> str | None:
    """返回错误类型字符串，None 表示合规。"""
    url = url.split("#", 1)[0]
    if "{search_term_string}" in url or "?" in url:
        url = url.split("?", 1)[0]
    if not url.startswith("http"):
        return None

    m = re.match(r"^(https?)://([^/]+)(/.*)?$", url)
    if not m:
        return None
    scheme, host, path = m.group(1), m.group(2), m.group(3) or "/"

    if "tradego-fasteners.com" not in host:
        return None  # 外链不归本脚本管
    if scheme != "https":
        return "非 https"
    if host != "www.tradego-fasteners.com":
        return "裸域（多一跳 301）"

    if "//" in path:
        return "双斜杠"

    segs = [s for s in path.split("/") if s]
    ext = os.path.splitext(path)[1].lower()
    if ext in RESOURCE_EXT:
        return None  # 静态资源，尾斜杠无意义
    if segs and not path.endswith("/"):
        return "缺尾斜杠"

    # 语种段：允许 x-default 之类的非语种，但出现两次语种段即畸形
    locales_in_path = [s for s in segs if s in LOCALES]
    if len(locales_in_path) > 1:
        return "重复语种前缀"
    if segs:
        head = segs[0]
        ok_heads = RESOURCE_PREFIX | (allowed_heads or set())
        if head not in LOCALES and head not in ok_heads:
            return f"首段不是合法语种/资源（{head}）"
    # hreflang 天然指向别的语种，不做一致性校验；canonical / og:url 才是本页自身
    if src in ("canonical", "og:url") and self_locale and segs and segs[0] in LOCALES and segs[0] != self_locale:
        return f"语种段与本页不一致（页 {self_locale} / URL {segs[0]}）"
    return None


def scan_file(path: str, self_locale: str | None,
              allowed_heads: set[str] | None = None) -> list[tuple[str, str, str]]:
    """返回 [(错误类型, URL, 来源)]"""
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        html = f.read()

    found: list[tuple[str, str, str]] = []
    pool: list[tuple[str, str]] = []  # (url, 来源)
    for block in LD_RE.findall(html):
        for u in ABS_URL_RE.findall(block):
            pool.append((u, "ld+json"))
    pool += [(u, "canonical") for u in CANON_RE.findall(html)]
    pool += [(u, "hreflang") for _, u in HREFLANG_RE.findall(html)]
    pool += [(u, "og:url") for u in OGURL_RE.findall(html)]

    seen: set[tuple[str, str]] = set()
    for url, src in pool:
        err = check_url(url, self_locale, allowed_heads, src)
        if err and (err, url) not in seen:
            seen.add((err, url))
            found.append((err, url, src))
    return found


def locale_of(rel_path: str) -> str | None:
    parts = rel_path.split(os.sep)
    return parts[0] if parts and parts[0] in LOCALES else None


def walk(root: str, sample: int | None) -> list[str]:
    files: list[str] = []
    per_locale: Counter = Counter()
    for dirpath, _, names in os.walk(root):
        for n in sorted(names):
            if not n.endswith(".html"):
                continue
            full = os.path.join(dirpath, n)
            rel = os.path.relpath(full, root)
            loc = locale_of(rel)
            if sample and loc:
                if per_locale[loc] >= sample:
                    continue
                per_locale[loc] += 1
            files.append(full)
    return files


def selftest() -> int:
    good = [
        f"{SITE}/en/products/",
        f"{SITE}/hi/industry/x/",
        f"{SITE}/",
        f"{SITE}/images/products/a-1.jpg",
        f"{SITE}/en/products/?search={{search_term_string}}",
        "https://www.google.com/x",
        f"{SITE}/#organization",
    ]
    bad = {
        "https://tradego-fasteners.com/ru/industry/x/": "裸域（多一跳 301）",
        f"{SITE}/hi//products/": "双斜杠",
        f"{SITE}/products": "缺尾斜杠",
        f"{SITE}/en//en/documents/": "双斜杠",
        f"{SITE}/hi/fr/industry/": "重复语种前缀",
    }
    fail = 0
    for u in good:
        err = check_url(u, "en" if "/en/" in u else None)
        if err:
            print(f"selftest FAIL（应通过却报错）: {u} -> {err}")
            fail = 1
    for u, expect in bad.items():
        err = check_url(u, None)
        if err != expect:
            print(f"selftest FAIL（期望 {expect}）: {u} -> {err}")
            fail = 1
    print("selftest", "OK" if not fail else "FAILED")
    return fail


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(".next", "server", "app"))
    ap.add_argument("--sample", type=int, default=0, help="每个语种目录最多扫多少个文件，0=全量")
    ap.add_argument("--show", type=int, default=6, help="每类错误最多打印几条样例")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()

    if args.selftest:
        return selftest()

    if not os.path.isdir(args.root):
        print(f"[site-urls] 跳过：找不到构建产物目录 {args.root}（先跑 npm run build）")
        return 0

    files = walk(args.root, args.sample or None)
    if not files:
        print("[site-urls] 跳过：目录里没有 html")
        return 0

    # 顶层非语种页面（terms / privacy / admin…）从目录本身推导，避免硬编码白名单过期
    allowed_heads: set[str] = set()
    for entry in os.listdir(args.root):
        if os.path.isdir(os.path.join(args.root, entry)):
            allowed_heads.add(entry)
        elif entry.endswith(".html"):
            allowed_heads.add(entry[:-5])

    buckets: dict[str, list[tuple[str, str]]] = {}
    warns: dict[str, list[tuple[str, str]]] = {}
    bad_files = 0
    for full in files:
        rel = os.path.relpath(full, args.root)
        errs = scan_file(full, locale_of(rel), allowed_heads)
        if errs:
            bad_files += 1
            for err, url, src in errs:
                target = warns if err.startswith("语种段与本页不一致") else buckets
                target.setdefault(err, []).append((url, f"{src} @ {rel}"))

    total_warn = sum(len(v) for v in warns.values())
    if total_warn:
        print(f"[site-urls] ⚠️  {total_warn} 条跨语种 canonical 告警（刻意把该页非英语版本指到 /en/，")
        print("             如 steel-prices / ports / zimbabwe-fasteners-wholesale；不拦 push，但要确认是有意为之）")
        for url, where in list(warns.values())[0][:3]:
            print(f"     {url}  ← {where}")

    total_bad = sum(len(v) for v in buckets.values())
    print(f"[site-urls] 扫描 {len(files)} 个 HTML，问题文件 {bad_files}，畸形 URL {total_bad}")
    if not total_bad:
        print("[site-urls] ✅ 站内 URL 形态全部合规")
        return 0

    for err, items in sorted(buckets.items(), key=lambda kv: -len(kv[1])):
        print(f"\n  ❌ {err}：{len(items)} 条")
        for url, where in items[: args.show]:
            print(f"     {url}\n       ← {where}")
    print("\n[site-urls] 修法：统一以 `${siteUrl}/${locale}/` 为根，每段自带尾斜杠；"
          "不要再单独拼 locale 前缀后追加 `/xxx`。")
    return 1


if __name__ == "__main__":
    sys.exit(main())

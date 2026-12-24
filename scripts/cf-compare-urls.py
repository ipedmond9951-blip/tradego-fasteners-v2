#!/usr/bin/env python3
"""对比两个站点在同批 URL 上的状态码/标题/canonical，用于迁移前后逐页校验。

用法：python3 scripts/cf-compare-urls.py --a https://www.tradego-fasteners.com --b https://tradego-preview.pages.dev --out docs/cloudflare-migration/last-compare.json
"""
import argparse
import json
import re
import sys
import urllib.request

PATHS = [
    "/", "/en/", "/zh/", "/fr/", "/de/", "/es/", "/pt/", "/ar/",
    "/en/products/", "/zh/products/", "/en/about/", "/en/contact/", "/en/steel-prices/",
    "/en/faq/", "/en/industry/", "/en/privacy-policy/", "/en/terms/",
    "/en/products/hex-bolts/", "/en/products/hex-nuts/", "/en/products/ibr-roofing-nails/",
    "/en/products/washers/", "/en/products/anchor-bolts/", "/en/products/threaded-rods/",
    "/zh/products/hex-bolts/", "/en/quote/", "/en/quality-control/", "/en/shipping/",
    "/en/certifications/", "/sitemap.xml", "/robots.txt",
]


def fetch(url, timeout=30):
    req = urllib.request.Request(url, headers={"user-agent": "tradego-migrate-check/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            body = r.read(400000).decode("utf-8", "ignore")
            return r.status, body
    except urllib.error.HTTPError as e:
        return e.code, e.read(200000).decode("utf-8", "ignore")
    except Exception as e:  # noqa: BLE001
        return 0, f"ERR {e}"


def parse(body):
    title = re.search(r"<title[^>]*>(.*?)</title>", body, re.S)
    can = re.search(r'<link[^>]+rel="canonical"[^>]+href="([^"]+)"', body, re.I)
    return (title.group(1).strip() if title else ""), (can.group(1) if can else "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--a", required=True)
    ap.add_argument("--b", required=True)
    ap.add_argument("--out")
    args = ap.parse_args()
    rows, ok = [], 0
    for p in PATHS:
        sa, ba = fetch(args.a.rstrip("/") + p)
        sb, bb = fetch(args.b.rstrip("/") + p)
        ta, ca = parse(ba)
        tb, cb = parse(bb)
        same = sa == sb and ta == tb
        ok += 1 if same else 0
        rows.append({"path": p, "a_status": sa, "b_status": sb, "a_title": ta, "b_title": tb,
                     "a_canonical": ca, "b_canonical": cb, "match": same})
        print(f"{'OK ' if same else 'DIFF'} {sa}/{sb} {p} :: {ta[:50]} | {tb[:50]}")
    print(f"\n{match_note(ok, len(PATHS))}")
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            json.dump({"a": args.a, "b": args.b, "ok": ok, "total": len(PATHS), "rows": rows}, f, ensure_ascii=False, indent=1)
    return 0 if ok == len(PATHS) else 1


def match_note(ok, total):
    return f"一致 {ok}/{total}"


if __name__ == "__main__":
    sys.exit(main())

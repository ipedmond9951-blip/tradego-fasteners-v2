#!/usr/bin/env python3
"""外链验收：给定候选页面 URL，判断是否真的挂了指向我们的链接、是否 dofollow。

用法：
    python3 scripts/backlink_audit.py https://client-a.com/suppliers/
    python3 scripts/backlink_audit.py --file docs/backlink-candidates.txt --csv out.csv

判据（三档，缺一档不算完成）：
    1. 命中：页面 HTML 里存在指向 tradego-fasteners.com 的 <a>
    2. dofollow / nofollow：看该链接的 rel
    3. 位置：正文/列表 vs 页脚图标墙（弱的记 weak）

不做的事：不判断"是否被 Google 收录"——那要看 GSC 或 site: 查询，别在这里编。
"""
import re
import sys
import csv
import argparse
import urllib.request
import urllib.error
from urllib.parse import urljoin

OUR_HOSTS = ("tradego-fasteners.com", "www.tradego-fasteners.com")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"


def fetch(url, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        raw = r.read(2_000_000)
        charset = r.headers.get_content_charset() or "utf-8"
        return r.status, raw.decode(charset, "ignore")


def audit(url):
    row = {"page": url, "status": "", "found": 0, "dofollow": 0, "nofollow": 0,
           "position": "", "anchor": "", "note": ""}
    try:
        code, html = fetch(url)
    except urllib.error.HTTPError as e:
        row.update(status=str(e.code), note="http error")
        return row
    except Exception as e:
        row.update(status="ERR", note=type(e).__name__)
        return row

    row["status"] = str(code)
    anchors = re.findall(r"<a\b[^>]*>.*?</a>", html, re.S | re.I)
    hits = []
    for a in anchors:
        if any(h in a for h in OUR_HOSTS):
            hits.append(a)

    row["found"] = len(hits)
    if not hits:
        row["note"] = "no link to our domain"
        return row

    first = hits[0]
    rel = (re.search(r'rel\s*=\s*["\']([^"\']*)["\']', first, re.I) or [None, ""])[1].lower()
    if "nofollow" in rel or "sponsored" in rel or "ugc" in rel:
        row["nofollow"] = len(hits)
    else:
        row["dofollow"] = len(hits)

    text = re.sub(r"<[^>]+>", " ", first)
    row["anchor"] = re.sub(r"\s+", " ", text).strip()[:80]

    low = html.lower()
    foot = max(low.rfind("<footer"), 0)
    idx = low.find(OUR_HOSTS[0])
    row["position"] = "footer" if idx > foot > 0 else "body"
    if row["position"] == "footer":
        row["note"] = "weak (footer/icon wall)"
    return row


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("urls", nargs="*")
    ap.add_argument("--file")
    ap.add_argument("--csv")
    a = ap.parse_args()

    targets = list(a.urls)
    if a.file:
        with open(a.file, encoding="utf-8") as f:
            targets += [l.strip() for l in f if l.strip() and not l.startswith("#")]
    if not targets:
        print("no url given")
        return

    rows = [audit(u) for u in targets]
    w = csv.DictWriter(sys.stdout, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)
    if a.csv:
        with open(a.csv, "w", newline="", encoding="utf-8") as f:
            ww = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            ww.writeheader()
            ww.writerows(rows)
        print(f"\n# written {a.csv}", file=sys.stderr)


if __name__ == "__main__":
    main()

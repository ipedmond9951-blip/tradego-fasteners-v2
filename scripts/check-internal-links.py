#!/usr/bin/env python3
"""check-internal-links.py — 本地化内链缺口尺子（R-T9u 新建，B 线专用；不改 A 线任何脚本）

口径（依 seo-geo-site-spec N7）：
  · 每篇每语种正文 ≥ 3 条内链；
  · href 必须指向**同语种**路径：`/<locale>/industry/<slug>`、`/<locale>/products/<product>`；
  · 语种无关入口 `/products`、`/documents` 计入，但**不计入 3 条的主额**（单独报）；
  · 只统计 body 里 `<a href=...>` 形式的链接，related 区块不算（related 是另一套）。

用法：
  python3 scripts/check-internal-links.py                 # 全库汇总
  python3 scripts/check-internal-links.py --json          # 机器可读
  python3 scripts/check-internal-links.py --slug <slug>   # 单篇明细
  python3 scripts/check-internal-links.py --locale zh     # 单语种清单（只列 <3 的槽）
"""
import argparse
import glob
import json
import os
import re
import sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "content", "articles")
LOCALES = ["en", "zh", "es", "ar", "fr", "pt", "ru", "ja", "de", "hi"]
MIN_LINKS = 3

A_TAG = re.compile(r'<a\s[^>]*href="([^"]+)"[^>]*>(.*?)</a>', re.S | re.I)
LOCALE_PATH = re.compile(r"^/([a-z]{2})/(industry|products)/([a-z0-9\-]+)/?$")


def load_articles():
    out = {}
    for f in sorted(glob.glob(os.path.join(ART, "*.json"))):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception as e:
            print(f"[WARN] {os.path.basename(f)} 解析失败: {e}", file=sys.stderr)
            continue
        out[d.get("slug") or os.path.basename(f)[:-5]] = d
    return out


def iter_body(d):
    """(section_index, locale, html)"""
    for i, sec in enumerate(d.get("sections") or []):
        body = sec.get("body") or {}
        if isinstance(body, dict):
            for loc, html in body.items():
                if isinstance(html, str):
                    yield i, loc, html


def analyze(d, slug):
    rows = []
    loc_links = defaultdict(list)
    for i, loc, html in iter_body(d):
        for href, anchor in A_TAG.findall(html):
            loc_links[loc].append((i, href, re.sub(r"<[^>]+>", "", anchor).strip()))
    for loc in LOCALES:
        # 该篇该语种是否有正文
        has_body = any(l == loc for _, l, _ in iter_body(d))
        if not has_body:
            rows.append({
                "slug": slug, "locale": loc, "has_body": False,
                "links": 0, "same_locale": 0, "cross_locale": 0, "neutral": 0,
                "ok": True, "reason": "no-body",
            })
            continue
        links = loc_links.get(loc, [])
        same = cross = neutral = 0
        targets = []
        bad = []
        for i, href, anchor in links:
            m = LOCALE_PATH.match(href)
            if m:
                if m.group(1) == loc:
                    same += 1
                else:
                    cross += 1
                    bad.append({"section": i, "href": href, "why": "跨语种"})
                targets.append(href)
            elif href.startswith("/products") or href.startswith("/documents"):
                # /products、/documents 及 /products#xxx 这类同页锚点：语种无关入口，计 neutral
                # 2026-11-29 R-T9v: 旧版把 /products#xxx 计成 cross，803「跨语种槽」里大头是它
                neutral += 1
            elif href.startswith("http"):
                bad.append({"section": i, "href": href, "why": "外链"})
            else:
                # 无前缀 /industry/… /products/… 等（缺语种）与其他站内形态：计入 cross
                cross += 1
                bad.append({"section": i, "href": href, "why": "非语种路径"})
        rows.append({
            "slug": slug, "locale": loc, "has_body": True,
            "links": len(links), "same_locale": same, "cross_locale": cross, "neutral": neutral,
            "ok": same >= MIN_LINKS,
            "short": max(0, MIN_LINKS - same),
            "targets": targets, "bad": bad,
        })
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--slug")
    ap.add_argument("--locale")
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    arts = load_articles()
    all_rows = []
    for slug, d in arts.items():
        all_rows.extend(analyze(d, slug))

    if args.slug:
        rows = [r for r in all_rows if r["slug"] == args.slug]
        if args.json:
            print(json.dumps(rows, ensure_ascii=False, indent=1))
        else:
            for r in rows:
                if not r["has_body"]:
                    continue
                flag = "OK " if r["ok"] else f"缺{r['short']}"
                print(f"{r['locale']:3} links={r['links']:2} same={r['same_locale']:2} "
                      f"cross={r['cross_locale']:2} neutral={r['neutral']:2} [{flag}]")
                for b in r["bad"]:
                    print(f"     ! {b['why']}: {b['href']}")
        return

    live = [r for r in all_rows if r["has_body"]]
    per_loc = {}
    for loc in LOCALES:
        rs = [r for r in live if r["locale"] == loc]
        ok = [r for r in rs if r["ok"]]
        short = [r for r in rs if not r["ok"]]
        per_loc[loc] = {
            "slots": len(rs),
            "ok": len(ok),
            "short": len(short),
            "missing_links": sum(r["short"] for r in short),
            "zero": sum(1 for r in rs if r["same_locale"] == 0),
            "cross_locale": sum(1 for r in rs if r["cross_locale"] > 0),
        }
    total = {
        "articles": len(arts),
        "slots": len(live),
        "ok_slots": sum(1 for r in live if r["ok"]),
        "short_slots": sum(1 for r in live if not r["ok"]),
        "missing_links": sum(r["short"] for r in live if not r["ok"]),
        "zero_link_slots": sum(1 for r in live if r["same_locale"] == 0),
        "cross_locale_slots": sum(1 for r in live if r["cross_locale"] > 0),
    }

    if args.json or args.locale:
        payload = {"total": total, "per_locale": per_loc, "min_links": MIN_LINKS}
        if args.locale:
            payload["short_slugs"] = [
                {"slug": r["slug"], "short": r["short"], "same_locale": r["same_locale"]}
                for r in live if r["locale"] == args.locale and not r["ok"]
            ]
        print(json.dumps(payload, ensure_ascii=False, indent=1))
        return

    if not args.quiet:
        print(f"篇数 {total['articles']} / 篇×语种槽 {total['slots']}")
        print(f"达标槽 {total['ok_slots']} / 未达标槽 {total['short_slots']} "
              f"(0 链 {total['zero_link_slots']}) / 共缺 {total['missing_links']} 条")
        print(f"跨语种错链槽 {total['cross_locale_slots']}")
        print("\n语种   槽    达标   未达标  0链   缺条数  跨语种错链")
        for loc in LOCALES:
            v = per_loc[loc]
            print(f"{loc:3} {v['slots']:5} {v['ok']:6} {v['short']:7} {v['zero']:5} "
                  f"{v['missing_links']:8} {v['cross_locale']:8}")
    sys.exit(0 if total["short_slots"] == 0 else 1)


if __name__ == "__main__":
    main()

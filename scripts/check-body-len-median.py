#!/usr/bin/env python3
"""check-body-len-median.py — 译文缩水尺子（R-T9u/W3 新建，按各语种自身中位线，不按 en 口径）

背景：`check-body-len.py` 的 ratio = 本语种字符数 / 英文字符数，对 CJK 系统性失真
（中文 1 字≈英文 1.6–2 词的信息量，zh 常年在 0.16 左右，属正常；ja 大量 <0.4 同样正常）。
本尺子改为：每个语种先算出**自己**的章节 ratio 中位线，只有低于 `0.6 × 自身中位线` 的章节
才算「真缩水」，避免按 en ratio 派工把正常的中文页全判成债。

用法：
  python3 scripts/check-body-len-median.py               # 汇总
  python3 scripts/check-body-len-median.py --json        # 机器可读
  python3 scripts/check-body-len-median.py --locale zh   # 单语种清单
  python3 scripts/check-body-len-median.py --slug X      # 单篇
阈值参数 --factor 默认 0.6；--min-en 默认 200（英文太短的节不参与比较）。
"""
import argparse
import glob
import json
import os
import re
import statistics
import sys

TAG = re.compile(r"<[^>]+>")
LOCALES = ["zh", "ja", "es", "ar", "fr", "pt", "ru", "de", "hi"]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "content", "articles")


def plain(s):
    return re.sub(r"\s+", "", TAG.sub("", s or ""))


def collect(only_slug=None):
    """返回 {locale: [ (ratio, slug, section, len_local, len_en) ]}"""
    data = {l: [] for l in LOCALES}
    for p in sorted(glob.glob(os.path.join(ART, "*.json"))):
        slug = os.path.basename(p)[:-5]
        if only_slug and slug != only_slug:
            continue
        d = json.load(open(p, encoding="utf-8"))
        for i, sec in enumerate(d.get("sections") or []):
            body = sec.get("body") or {}
            en = plain(body.get("en"))
            if len(en) < 200:
                continue
            for loc in LOCALES:
                v = body.get(loc)
                if not isinstance(v, str):
                    continue
                t = plain(v)
                data[loc].append((len(t) / len(en), slug, i, len(t), len(en)))
    return data


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--locale")
    ap.add_argument("--slug")
    ap.add_argument("--factor", type=float, default=0.6)
    ap.add_argument("--min-en", type=int, default=200)
    a = ap.parse_args()

    data = collect(a.slug)
    out, per = {}, {}
    for loc in LOCALES:
        rows = data[loc]
        if not rows:
            continue
        med = statistics.median(r[0] for r in rows)
        cut = med * a.factor
        bad = [r for r in rows if r[0] < cut]
        per[loc] = {
            "sections": len(rows),
            "median": round(med, 3),
            "cut": round(cut, 3),
            "short_sections": len(bad),
            "short_articles": len({r[1] for r in bad}),
        }
        out[loc] = [
            {"slug": r[1], "section": r[2], "ratio": round(r[0], 3),
             "local_chars": r[3], "en_chars": r[4]}
            for r in sorted(bad, key=lambda x: x[0])
        ]

    if a.slug or a.locale:
        locs = [a.locale] if a.locale else LOCALES
        payload = {l: {"stat": per.get(l), "rows": out.get(l, [])} for l in locs}
        print(json.dumps(payload, ensure_ascii=False, indent=1))
        return

    total_sections = sum(v["short_sections"] for v in per.values())
    total_articles = len({r["slug"] for v in out.values() for r in v})
    print(f"缩水章节 {total_sections} 个 / 涉及文章 {total_articles} 篇（判据：< {a.factor} × 本语种自身中位线）")
    print("语种  章节数  中位线  阈值   缩水章节  涉及篇")
    for loc in LOCALES:
        v = per.get(loc)
        if not v:
            continue
        print(f"{loc:3} {v['sections']:7} {v['median']:6} {v['cut']:6} {v['short_sections']:9} {v['short_articles']:7}")
    if a.json:
        print(json.dumps({"per_locale": per, "rows": out}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

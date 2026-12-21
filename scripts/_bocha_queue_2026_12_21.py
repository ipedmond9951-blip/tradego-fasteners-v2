#!/usr/bin/env python3
"""把 8 语种 title/description 合并进六篇 JSON，并移入 content/queue/ 等待发布闸门放行。"""
import json, os, sys, shutil

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bocha_i18n_2026_12_21 import T

SLUGS = [
    "steel-trade-barriers-2026-fastener-sourcing",
    "asean-3-steel-tube-exports-fastener-buyers",
    "wuhan-fastener-expo-2027-smart-fastening",
    "wurth-20-billion-fastener-distribution-lessons",
    "ghana-building-hardware-demand-linyi-sourcing",
    "indonesia-mining-procurement-2027-fasteners",
]
LANGS = ["en", "zh", "es", "fr", "pt", "ru", "ar", "ja", "de", "hi"]
ART_DIR = "content/articles"
QUEUE = "content/queue"

def merge(slug):
    path = os.path.join(ART_DIR, slug + ".json")
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    tr = T[slug]
    for key, src in (("title", tr["title"]), ("description", tr["description"])):
        merged = dict(d[key])
        merged.update(src)
        d[key] = {l: merged[l] for l in LANGS}
    d["metaDescription"] = d["description"]
    # imageAlt 保持 en/zh；页面按 locale 回落，不阻塞队列门槛
    with open(path, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
    missing = [l for l in LANGS if not d["title"].get(l) or not d["description"].get(l)]
    return missing

def main():
    os.makedirs(QUEUE, exist_ok=True)
    for s in SLUGS:
        miss = merge(s)
        if miss:
            print(f"❌ {s} 缺语种 {miss}")
            continue
        src = os.path.join(ART_DIR, s + ".json")
        dst = os.path.join(QUEUE, s + ".json")
        shutil.move(src, dst)
        print(f"✅ 入队 {dst}")

if __name__ == "__main__":
    main()

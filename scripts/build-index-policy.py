#!/usr/bin/env python3
"""按 GSC 90 天页级曝光生成「索引策略」清单：零曝光且非英语的行业页 → noindex。

判据（可写成代码条件，2026-12-28 定）：
  保留  = locale == 'en'                     # 英语是主市场与 x-default，永不动
  保留  = impressions90 >= 1                 # 曾被 Google 展示过，说明有价值
  noindex = impressions90 == 0 且 locale != 'en'

输入：data/gsc-90d-pages.json（scripts/gsc-90d-pages.mjs 产出）
输出：content/index-policy.json（被 src/lib/articles.ts 读取，改回即回滚）
误杀风险：新页面若 90 天内还没被爬到就会被误判；因此只作用于非英语页，且保留 keep 名单人工加白。
"""
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GSC = os.path.join(ROOT, 'data', 'gsc-90d-pages.json')
OUT = os.path.join(ROOT, 'content', 'index-policy.json')
LOCALES = ['en', 'zh', 'es', 'fr', 'pt', 'ru', 'de', 'ja', 'ar', 'hi']
SITE = 'https://www.tradego-fasteners.com'
KEEP_FILE = os.path.join(ROOT, 'content', 'index-policy-keep.json')


def main():
    rows = json.load(open(GSC, encoding='utf-8'))
    byurl = {r['keys'][0]: r['impressions'] for r in rows}
    slugs = sorted(
        os.path.basename(p)[:-5] for p in glob.glob(os.path.join(ROOT, 'content', 'articles', '*.json'))
        if not os.path.basename(p).startswith('backup')
    )
    keep = {}
    if os.path.exists(KEEP_FILE):
        keep = json.load(open(KEEP_FILE, encoding='utf-8'))

    noindex = {}
    for loc in LOCALES:
        if loc == 'en':
            continue
        hit = []
        for slug in slugs:
            imp = byurl.get(f'{SITE}/{loc}/industry/{slug}/', 0)
            if imp >= 1:
                continue
            if loc in keep.get(slug, []):
                continue
            hit.append(slug)
        if hit:
            noindex[loc] = hit

    total = sum(len(v) for v in noindex.values())
    policy = {
        'updated': '2026-12-28',
        'rule': 'GSC 90d (2026-09-29..2026-12-27) 零曝光且非 en 的行业页 → noindex；回滚=删除本文件或把 slug 加进 index-policy-keep.json',
        'baseline': {'articles': len(slugs), 'locales': LOCALES, 'prunedTotal': total},
        'noindex': noindex,
    }
    json.dump(policy, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'写入 {OUT}: prune {total} 个 URL')
    for loc, v in noindex.items():
        print(f'  {loc:3} {len(v):4} / {len(slugs)}')


if __name__ == '__main__':
    main()

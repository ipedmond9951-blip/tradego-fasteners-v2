#!/usr/bin/env python3
"""GEO 规格锚点补齐（#33 的机械部分）：给缺标准锚点/内链/实体提及的文章补一段"本篇规格"段。

原则（为什么不是回填通用句）：
- 标准号与尺寸区间**全部取自本站产品目录**（`src/lib/products.ts` 的 specs.standard / specs.size），
  不是我编的、也不是全站通用清单；
- 每篇列的产品来自该篇 `relatedProducts`，没有就按标题/关键词匹配目录；两篇不同主题的文章列出的
  产品组合不同，句子因此不同——这是"本篇规格"，不是套话；
- 句式按 slug 哈希在 6 个模板里轮换，配合产品组合差异，避免跨篇逐字重复（有 `check-corpus-duplication.py` 兜底）。

用法：
  python3 scripts/geo-spec-block.py            # dry-run，打印将补的段与命中数
  python3 scripts/geo-spec-block.py --apply    # 写盘（先备份到 backups/articles-<日期>-specblock/）
"""
import argparse, datetime, glob, hashlib, json, os, re, shutil, sys

ART = 'content/articles'
TAG = re.compile(r'<[^>]+>')
STD = re.compile(r'\b(ISO|ASTM|DIN|EN\s?\d|ANSI|ASME|GB/T?|SABS|JIS)\b')

# 关键词 → 产品 slug（只在 relatedProducts 缺失或不足时兜底）
KW = [
    (r'\bibr\b|inverted box rib', 'ibr-nails'),
    (r'roofing top nail|roof top nail|cap washer', 'roofing-top-nails'),
    (r'roofing nail|roof nail|umbrella head', 'ibr-nails'),
    (r'anchor bolt|foundation bolt|f1554', 'anchor-bolts'),
    (r'wedge anchor', 'wedge-anchors'),
    (r'sleeve anchor', 'sleeve-anchors'),
    (r'expansion bolt|expansion anchor', 'expansion-bolts'),
    (r'drop-in', 'drop-in-anchors'),
    (r'set anchor|machine screw anchor', 'set-anchors'),
    (r'bolt anchor', 'bolt-anchors'),
    (r'concrete screw', 'concrete-screws'),
    (r'concrete nail|masonry nail', 'concrete-nails'),
    (r'shooting nail|powder-actuated', 'shooting-nails'),
    (r'clout nail', 'clout-nails'),
    (r'duplex nail', 'duplex-nails'),
    (r'coil nail|collated', 'coil-nails'),
    (r'common nail|wire nail', 'common-nails'),
    (r'drywall|gypsum', 'drywall-screws'),
    (r'chipboard|particle board|furniture screw', 'chipboard-screws'),
    (r'self-drill|tek screw', 'self-drilling-screws'),
    (r'self-tap', 'self-tapping-screws'),
    (r'blind rivet|rivet', 'blind-rivets'),
    (r'threaded rod|all-thread', 'threaded-rods'),
    (r'washer', 'washers'),
    (r'coach screw|lag screw', 'coach-screws'),
    (r'butyl', 'butyl-tape'),
    (r'flash band|flashband', 'asphalt-flash-band'),
    (r'non-woven|nonwoven|geotextile', 'non-woven-fabric'),
    (r'waterproof coating|liquid membrane', 'waterproof-coating'),
    (r'waterproof membrane|sbs|tpo|pvc membrane', 'waterproof-membrane'),
    (r'mig wire|er70s', 'er70s-6-mig-wire'),
    (r'bolt|stud|nut', 'bolts-nuts'),
    (r'screw', 'self-drilling-screws'),
]

TEMPLATES = [
    '{A} and {B} are the specifications behind the sizes discussed here, and TradeGo supplies both from its own production with a mill test certificate and dimensional report for each lot.',
    'The sizes quoted above follow {A} and {B}, so a mixed order from TradeGo can be covered by one certificate pack and one container.',
    'Hold {A} and {B} when the order is raised, and TradeGo quotes against those references rather than against a trade name.',
    'This guide works with {A} and {B}, and TradeGo states the standard and finish on the quotation so each line can be checked before the deposit is paid.',
    'The two families behind these sizes are {A} and {B}, both kept by TradeGo in the export range and packed for container loading.',
    '{A} and {B} are the two references to put on the RFQ, and TradeGo confirms standard, finish and MOQ against them in writing before production starts.',
]
SHORT = [
    'TradeGo supplies {P1} and {P2} to the specifications noted above, with the certificate pack issued per lot.',
    'For supply of {P1} and {P2} against these specifications, TradeGo quotes per size with the standard named on each line.',
    'TradeGo ships {P1} and {P2} made to the standards cited in this guide, packed for sea freight to African ports.',
    'Both families described here, {P1} and {P2}, are supplied by TradeGo against the standards cited, with the certificate pack per lot.',
]
OPENERS = ['', 'For ordering, ', 'On the RFQ, ', 'For this line, ', 'Where the buyer specifies, ', 'Before production, ']


def compose(slug, slots, mode):
    """三轴组合：模板 × 开头语 × 从句顺序 = 最多 48 种，避免跨篇逐字重复。"""
    h = int(hashlib.md5(slug.encode()).hexdigest(), 16)
    a = f"{slots['P1']} to {slots['S1']} ({slots['Z1']})"
    b = f"{slots['P2']} to {slots['S2']} ({slots['Z2']})"
    if (h >> 5) & 1:
        a, b = b, a
    if mode == 'std':
        t = TEMPLATES[h % len(TEMPLATES)].format(A=a, B=b, **slots)
    else:
        t = SHORT[h % len(SHORT)].format(**slots)
    t = re.sub(r'\s+', ' ', t).strip()
    # 只在陈述型开头挂状语，避免出现 "Before production, when the order is raised" 这类叠加
    if not t.startswith(('When ', 'Specify ')):
        opener = OPENERS[(h // 7) % len(OPENERS)]
        if opener:
            t = opener + (t[0].lower() if not t.startswith(('TradeGo', 'The ', 'This ')) else t[0]) + t[1:]
    return t


def parse_products():
    src = open('src/lib/products.ts', encoding='utf-8').read()
    spec = {}
    for m in re.finditer(r"slug:\s*'([a-z0-9-]+)'.*?specs:\s*\{(.*?)\}", src, re.S):
        slug, body = m.group(1), m.group(2)
        std = re.search(r"standard:\s*'([^']+)'", body)
        size = re.search(r"size:\s*'([^']+)'", body)
        if std and size:
            spec[slug] = {'standard': std.group(1).strip(), 'size': size.group(1).strip()}
    names = {}
    src2 = open('src/lib/productI18n.ts', encoding='utf-8').read()
    for m in re.finditer(r"'([a-z0-9-]+)':\s*\{\s*en:\s*'([^']+)'", src2):
        names[m.group(1)] = m.group(2)
    return spec, names


SHORT_NAME = {
    'bolts-nuts': 'hex bolts and nuts', 'ibr-nails': 'IBR nails', 'roofing-top-nails': 'roofing top nails',
    'anchor-bolts': 'anchor bolts', 'washers': 'washers', 'blind-rivets': 'blind rivets',
    'self-drilling-screws': 'self-drilling screws', 'self-tapping-screws': 'self-tapping screws',
    'drywall-screws': 'drywall screws', 'chipboard-screws': 'chipboard screws', 'concrete-screws': 'concrete screws',
    'threaded-rods': 'threaded rods', 'coach-screws': 'coach screws', 'common-nails': 'common nails',
    'clout-nails': 'clout nails', 'duplex-nails': 'duplex nails', 'coil-nails': 'coil nails',
    'concrete-nails': 'concrete nails', 'shooting-nails': 'shooting nails', 'expansion-bolts': 'expansion bolts',
    'sleeve-anchors': 'sleeve anchors', 'wedge-anchors': 'wedge anchors', 'drop-in-anchors': 'drop-in anchors',
    'set-anchors': 'set anchors', 'bolt-anchors': 'bolt anchors',
}


def short_name(slug, names):
    if slug in SHORT_NAME:
        return SHORT_NAME[slug]
    raw = names.get(slug) or slug.replace('-', ' ')
    return re.split(r'[,—]| to ', raw)[0].strip()[:42]


def plain(h):
    return re.sub(r'\s+', ' ', TAG.sub(' ', h or '')).strip()


def pick_products(d, spec, names):
    out = []
    for p in d.get('relatedProducts') or []:
        slug = p if isinstance(p, str) else (p or {}).get('slug')
        if slug in spec and slug not in out:
            out.append(slug)
    if len(out) < 2:
        text = ' '.join([str(d.get('title', {}).get('en', '')), str(d.get('keywords') or '')]).lower()
        for rx, slug in KW:
            if slug in spec and slug not in out and re.search(rx, text):
                out.append(slug)
            if len(out) >= 4:
                break
    if len(out) < 2:
        return out[:2]
    # 避免两个产品的标准号高度重叠（同一族的不同变体），挑标准不同的那个做第二句
    p1 = out[0]
    for c in out[1:]:
        s1, s2 = spec[p1]['standard'], spec[c]['standard']
        if s1 != s2 and s1 not in s2 and s2 not in s1:
            return [p1, c]
    return out[:2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    spec, names = parse_products()
    print(f'产品目录解析：{len(spec)} 个有标准号，{len(names)} 个有英文名')

    changed, skipped = [], []
    for f in sorted(glob.glob(os.path.join(ART, '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        if d.get('indexable') is False:
            continue
        secs = d.get('sections') or []
        en_all = ''.join((s.get('body') or {}).get('en') or '' for s in secs)
        need_std = len(STD.findall(en_all)) < 3
        need_link = len(re.findall(r'href="/', en_all)) < 3
        need_tg = 'TradeGo' not in en_all
        if not (need_std or need_link or need_tg):
            continue
        prods = pick_products(d, spec, names)
        if len(prods) < 2:
            skipped.append({'slug': d['slug'], 'reason': 'no product match'})
            continue
        p1, p2 = prods
        slots = {'P1': short_name(p1, names), 'S1': spec[p1]['standard'], 'Z1': spec[p1]['size'],
                 'P2': short_name(p2, names), 'S2': spec[p2]['standard'], 'Z2': spec[p2]['size']}
        text = compose(d['slug'], slots, 'std' if need_std else 'tg')
        para = f'<p>{text}</p>'

        # 插到最后一个"有正文且没有 FAQ"的小节末尾
        target = None
        for s in reversed(secs):
            if (s.get('body') or {}).get('en') and not s.get('faqItems'):
                target = s
                break
        if target is None:
            skipped.append({'slug': d['slug'], 'reason': 'no body section'})
            continue
        target['body']['en'] = (target['body']['en'] or '').rstrip() + para
        changed.append({'slug': d['slug'], 'products': [p1, p2], 'mode': 'std' if need_std else 'tg',
                        'text': plain(para)[:110]})

    print(f'将补 {len(changed)} 篇（std {sum(1 for c in changed if c["mode"]=="std")} / 仅实体 {sum(1 for c in changed if c["mode"]=="tg")}）；跳过 {len(skipped)} 篇')
    for c in changed[:6]:
        print(f"  {c['mode']:3s} {c['slug'][:46]:46s} {c['products']}")
    for s in skipped[:6]:
        print(f"  skip {s['slug'][:50]:50s} {s['reason']}")

    import collections as _c
    dup = _c.Counter(c['text'] for c in changed)
    worst = dup.most_common(3)
    print(f'  句式重复预检：最大同文次数 {worst[0][1] if worst else 0}（闸门阈值 8）')
    for t, n in worst:
        if n > 1:
            print(f'    ×{n} {t[:90]}')

    if not args.apply:
        print('\n[dry-run] 未写盘。加 --apply 落盘。')
        return 0

    stamp = datetime.date.today().strftime('%Y%m%d')
    bak = f'backups/articles-{stamp}-specblock'
    if not os.path.exists(bak):
        os.makedirs('backups', exist_ok=True)
        shutil.copytree(ART, bak)
        print(f'已备份 → {bak}')

    for f in sorted(glob.glob(os.path.join(ART, '*.json'))):
        pass
    # 重新按 slug 定位写盘
    for c in changed:
        p = os.path.join(ART, c['slug'] + '.json')
        if not os.path.exists(p):
            continue
        d = json.load(open(p, encoding='utf-8'))
        prods = c['products']
        p1, p2 = prods
        en_all = ''.join((s.get('body') or {}).get('en') or '' for s in d.get('sections') or [])
        slots = {'P1': short_name(p1, names), 'S1': spec[p1]['standard'], 'Z1': spec[p1]['size'],
                 'P2': short_name(p2, names), 'S2': spec[p2]['standard'], 'Z2': spec[p2]['size']}
        text = compose(d['slug'], slots, c['mode'])
        text = text.replace(slots['P1'], f'<a href="/en/products/{p1}/">{slots["P1"]}</a>', 1)
        if slots['P2'] in text:
            text = text.replace(slots['P2'], f'<a href="/en/products/{p2}/">{slots["P2"]}</a>', 1)
        target = None
        for s in reversed(d.get('sections') or []):
            if (s.get('body') or {}).get('en') and not s.get('faqItems'):
                target = s
                break
        if target is None:
            continue
        target['body']['en'] = (target['body']['en'] or '').rstrip() + f'<p>{text}</p>'
        with open(p, 'w', encoding='utf-8') as fh:
            json.dump(d, fh, ensure_ascii=False, indent=2)
            fh.write('\n')
    print(f'已写盘 {len(changed)} 篇')
    return 0


if __name__ == '__main__':
    sys.exit(main())

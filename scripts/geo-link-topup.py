#!/usr/bin/env python3
"""内链补齐（#33 的内链部分）：给正文内部链接 <3 的文章补一条上下文链接句。

链接目标只取本站已有对象：该篇自己的 relatedProducts（产品页）与 relatedArticles（同行文章），
不新增页面、不虚构标题。句式按 slug 哈希在多个写法里轮换，避免跨篇重复（闸门兜底）。

用法：python3 scripts/geo-link-topup.py [--apply]
"""
import argparse, datetime, glob, hashlib, json, os, re, shutil, sys

ART = 'content/articles'
LINK = re.compile(r'href="/')
TAG = re.compile(r'<[^>]+>')

KW = [
    (r'\bibr\b|inverted box rib|roofing nail|roof nail', 'ibr-nails'),
    (r'roofing top nail|cap washer', 'roofing-top-nails'),
    (r'anchor bolt|foundation bolt|f1554', 'anchor-bolts'),
    (r'wedge anchor', 'wedge-anchors'),
    (r'sleeve anchor', 'sleeve-anchors'),
    (r'expansion (bolt|anchor)', 'expansion-bolts'),
    (r'drop-in', 'drop-in-anchors'),
    (r'concrete nail|masonry nail', 'concrete-nails'),
    (r'clout nail', 'clout-nails'),
    (r'duplex nail', 'duplex-nails'),
    (r'coil nail|collated', 'coil-nails'),
    (r'drywall|gypsum', 'drywall-screws'),
    (r'chipboard|particle board', 'chipboard-screws'),
    (r'self-drill', 'self-drilling-screws'),
    (r'self-tap', 'self-tapping-screws'),
    (r'blind rivet|rivet', 'blind-rivets'),
    (r'threaded rod|all-thread|studding', 'threaded-rods'),
    (r'washer', 'washers'),
    (r'coach screw|lag screw', 'coach-screws'),
    (r'bolt|stud|\bnut', 'bolts-nuts'),
]

V2 = [  # 两条文章链接
    'Related reading on the same family: {T1} and {T2}.',
    'Two closer looks worth reading next are {T1}, and {T2} on the buying side.',
    'For the commercial side of the same question, see {T1}; {T2} covers the workshop detail.',
    'The companion guides {T1} and {T2} take the same subject further.',
    'Buyers usually read {T1} next, then {T2} before the first order is placed.',
]
V_P2A = [  # 一个产品链接 + 两条文章链接
    'Sizes and grades for {P} sit on the {P} product page; {T1} and {T2} cover the rest.',
    'The {P} product page carries the size and grade list, while {T1} and {T2} explain the rest.',
]
V_P1A = [  # 一个产品链接 + 一条文章链接
    'Sizes, grades and MOQ for {P} are listed on the {P} product page, and {T1} covers the buying side.',
    'The {P} product page lists sizes and grades; {T1} takes the same question further.',
]
V_2A_ONLY = [
    'Sizes and grades for this family are listed on the {T1} page, which also links the product range.',
]


LABEL = {}


def load_labels():
    src = open('src/lib/productI18n.ts', encoding='utf-8').read()
    for m in re.finditer(r"'([a-z0-9-]+)':\s*\{\s*en:\s*'([^']+)'", src):
        raw = m.group(2)
        lbl = re.split(r'[,—]| to | in | with ', raw)[0].strip()
        lbl = ' '.join(lbl.split()[:6]).strip(' .,/')
        LABEL[m.group(1)] = lbl[:38]


def short(slug):
    return LABEL.get(slug) or slug.replace('-', ' ')


def title_of(slug, cache):
    if slug in cache:
        return cache[slug]
    p = os.path.join(ART, slug + '.json')
    t = None
    if os.path.exists(p):
        d = json.load(open(p, encoding='utf-8'))
        t = (d.get('title') or {}).get('en')
    cache[slug] = t
    return t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    args = ap.parse_args()
    load_labels()
    prod_slugs = set()
    src = open('src/lib/products.ts', encoding='utf-8').read()
    for m in re.finditer(r"slug:\s*'([a-z0-9-]+)'", src):
        prod_slugs.add(m.group(1))

    cache, plan, skipped = {}, [], []
    for f in sorted(glob.glob(os.path.join(ART, '*.json'))):
        d = json.load(open(f, encoding='utf-8'))
        if d.get('indexable') is False:
            continue
        secs = d.get('sections') or []
        en = ''.join((s.get('body') or {}).get('en') or '' for s in secs)
        have = len(LINK.findall(en))
        if have >= 3:
            continue
        need = 3 - have
        slug = d['slug']
        arts = [a if isinstance(a, str) else (a or {}).get('slug') for a in (d.get('relatedArticles') or [])]
        arts = [a for a in arts if a and a != slug and title_of(a, cache)]
        prods = []
        for p in d.get('relatedProducts') or []:
            s = p if isinstance(p, str) else (p or {}).get('slug')
            if s in prod_slugs and s not in prods:
                prods.append(s)
        if not prods:
            text0 = ' '.join([str((d.get('title') or {}).get('en', '')), str(d.get('keywords') or '')]).lower()
            for rx, s in KW:
                if s in prod_slugs and re.search(rx, text0):
                    prods.append(s)
                    break
        h = int(hashlib.md5(slug.encode()).hexdigest(), 16)
        sent = None
        if need >= 3 and prods and len(arts) >= 2:
            p = prods[0]
            t = V_P2A[h % len(V_P2A)].format(P=short(p), T1='{A1}', T2='{A2}')
            sent = t.replace('{P}', short(p))
            anchors = [('{A1}', arts[0]), ('{A2}', arts[1])]
            prod_link = p
        elif need >= 2 and prods and arts:
            prod_link = prods[0]
            sent = V_P1A[h % len(V_P1A)].format(P=short(prods[0]), T1='{A1}')
            anchors = [('{A1}', arts[0])]
        elif len(arts) >= 2:
            prod_link = None
            sent = V2[h % len(V2)].format(T1='{A1}', T2='{A2}')
            anchors = [('{A1}', arts[0]), ('{A2}', arts[1])]
        elif arts:
            prod_link = None
            sent = 'For more on the same family, see {A1}.'
            anchors = [('{A1}', arts[0])]
        else:
            skipped.append(slug)
            continue
        for tok, a in anchors:
            tt = title_of(a, cache) or short(a)
            sent = sent.replace(tok, f'<a href="/en/industry/{a}/">{tt}</a>', 1)
        if prod_link:
            sent = sent.replace(f'>{short(prod_link)}<', f'>{short(prod_link)}<', 1)
            # 产品名第一次出现处做链接
            label = short(prod_link)
            i = sent.find(label)
            if i >= 0:
                sent = sent[:i] + f'<a href="/en/products/{prod_link}/">{label}</a>' + sent[i + len(label):]
        plan.append({'slug': slug, 'have': have, 'text': sent})

    import collections
    dup = collections.Counter(p['text'] for p in plan)
    print(f'将补内链 {len(plan)} 篇，跳过 {len(skipped)} 篇；最大同文 {dup.most_common(1)[0][1] if dup else 0}')
    for p in plan[:5]:
        print('  ', p['have'], p['slug'][:40], '|', re.sub(TAG, '', p['text'])[:90])

    if not args.apply:
        print('[dry-run] 未写盘')
        return 0

    stamp = datetime.date.today().strftime('%Y%m%d')
    bak = f'backups/articles-{stamp}-linktopup'
    if not os.path.exists(bak):
        os.makedirs('backups', exist_ok=True)
        shutil.copytree(ART, bak)
        print('已备份 →', bak)
    for p in plan:
        fp = os.path.join(ART, p['slug'] + '.json')
        d = json.load(open(fp, encoding='utf-8'))
        target = None
        for s in reversed(d.get('sections') or []):
            if (s.get('body') or {}).get('en') and not s.get('faqItems'):
                target = s
                break
        if target is None:
            continue
        target['body']['en'] = (target['body']['en'] or '').rstrip() + f"<p>{p['text']}</p>"
        with open(fp, 'w', encoding='utf-8') as fh:
            json.dump(d, fh, ensure_ascii=False, indent=2)
            fh.write('\n')
    print('已写盘', len(plan))
    return 0


if __name__ == '__main__':
    sys.exit(main())

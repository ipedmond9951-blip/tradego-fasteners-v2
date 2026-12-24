#!/usr/bin/env python3
"""跨篇套话清理（E3）：删除在 ≥N 篇文章里逐字重复出现的英文句子，消除模板足迹。

背景：2026-12-20 核查发现 31 条长句在 15~143 篇文章里完全相同（如 "Standards-based procurement
requires continuous learning…" 75 篇），合计 2,056 个"句×篇"实例，是 scaled content abuse 的
典型足迹。这类句子对读者无增量信息，删除比换一种说法更安全（换说法只是把重复挪个位置）。

安全设计：
- **只删英文正文**（其它语种本来就多为 noindex 摘要，不动）；
- 套话占比 > --skip-ratio（默认 0.30）的文章**跳过**，进"待重写"清单——删完会变成薄文，得先补内容；
- `keep_in` 白名单里的 slug 保留该句（信任类声明留少量落点，别全站消失）；
- 默认 dry-run，`--apply` 才写盘，写盘前整目录备份到 backups/articles-<日期>-deboiler/。

用法：
  python3 scripts/deboilerplate.py                      # dry-run，打印将删清单
  python3 scripts/deboilerplate.py --apply              # 落盘（自动备份）
  python3 scripts/deboilerplate.py --min-articles 8     # 调重复阈值
"""
import argparse
import collections
import datetime
import glob
import json
import os
import re
import shutil
import sys

ART = 'content/articles'
SENT_SPLIT = re.compile(r'(?<=[.!?])\s+')
TAGS = re.compile(r'<[^>]+>')

# 这些句子即使高度重复也保留（信任类声明需要落点，避免全站一句话都不剩）
KEEP_IN = {
    'We have 20 years of production and have exported under our own name since 2022.': [
        'china-fastener-factory-audit-checklist', 'africa-fastener-market-opportunities-2026',
    ],
}


def plain(h):
    return re.sub(r'\s+', ' ', TAGS.sub(' ', h or '')).strip()


def sent_regex(sentence):
    """把纯文本句子编译成"耐 HTML 标签"的正则（标签可能插在词间）。"""
    # Python 3.7+ 的 re.escape 不再转义空格，必须按字面空格切分，否则夹了 <a> 的句子全部匹配不上
    parts = [re.escape(p) if p else '' for p in sentence.split(' ')]
    parts = [p for p in parts if p]
    # 允许词间夹任意多个标签与空白（<a>…</a> <a>…</a> 这种连续锚点）
    joined = r'(?:\s*(?:<[^>]+>\s*)*)'.join(parts)
    return re.compile(joined, re.I)


def load_articles():
    out = []
    for f in sorted(glob.glob(os.path.join(ART, '*.json'))):
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        out.append((f, d))
    return out


FACTUAL = re.compile(r'\b(ISO|ASTM|DIN|SABS|GB|JIS|EN)\s?\d|\d+\s?(%|days|mm|MPa)', re.I)


def corpus_repeats(articles, min_articles):
    seen = collections.defaultdict(set)
    for f, d in articles:
        slug = d.get('slug') or os.path.basename(f)[:-5]
        for sec in d.get('sections') or []:
            body = sec.get('body') or {}
            en = body.get('en') if isinstance(body, dict) else None
            for s in SENT_SPLIT.split(plain(en)):
                s = s.strip()
                if len(s) >= 60:
                    seen[s].add(slug)
    return {s: v for s, v in seen.items() if len(v) >= min_articles}


def boiler_ratio(d, reps):
    txt = ' '.join(plain((sec.get('body') or {}).get('en')) for sec in (d.get('sections') or []))
    words = txt.split()
    if not words:
        return 0.0, 0, 0
    bw = 0
    for s in SENT_SPLIT.split(txt):
        if s.strip() in reps:
            bw += len(s.split())
    return bw / len(words), len(words), bw


def clean_html(h):
    h = re.sub(r'<p>\s*</p>', '', h)
    h = re.sub(r'<li>\s*</li>', '', h)
    h = re.sub(r'<ul>\s*</ul>', '', h)
    h = re.sub(r'<ol>\s*</ol>', '', h)
    h = re.sub(r'\s{2,}', ' ', h)
    return h.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--min-articles', type=int, default=15)
    ap.add_argument('--skip-ratio', type=float, default=0.30)
    ap.add_argument('--keep-factual', type=int, default=2, help='含标准号/量化事实的重复句保留在最老 N 篇')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--report', default='docs/geo-remediation-20261217/deboiler-report-20261220.json')
    args = ap.parse_args()

    articles = load_articles()
    reps = corpus_repeats(articles, args.min_articles)
    print(f'语料 {len(articles)} 篇；≥{args.min_articles} 篇重复的长句 {len(reps)} 条')

    # 含标准号/量化事实的句子不整站删除，保留在最老的 --keep-factual 篇里，避免删掉有用信息
    by_age = sorted(articles, key=lambda a: ((a[1].get('date') or '9999')[:10], a[1].get('slug') or ''))
    keep_map = {}
    for s in reps:
        if FACTUAL.search(s):
            keep_map[s] = [a[1].get('slug') for a in by_age[:args.keep_factual]]

    patterns = {s: sent_regex(s) for s in reps}
    changed, skipped, unmatched = [], [], 0
    removed_sent, removed_words = 0, 0

    for f, d in articles:
        slug = d.get('slug') or os.path.basename(f)[:-5]
        ratio, wc, bw = boiler_ratio(d, reps)
        if bw == 0:
            continue
        if ratio > args.skip_ratio:
            skipped.append({'slug': slug, 'ratio': round(ratio, 3), 'words': wc, 'boiler_words': bw})
            continue
        local_removed = 0
        for sec in d.get('sections') or []:
            body = sec.get('body') or {}
            if not isinstance(body, dict):
                continue
            en = body.get('en')
            if not en:
                continue
            new = en
            for s, rx in patterns.items():
                if slug in KEEP_IN.get(s, []) or slug in keep_map.get(s, []):
                    continue
                if s not in plain(new):
                    continue
                new2, n = rx.subn('', new)
                if n:
                    local_removed += n
                    new = new2
            if local_removed:
                new = clean_html(new)
                body['en'] = new
        if local_removed:
            changed.append({'slug': slug, 'removed': local_removed, 'ratio': round(ratio, 3), 'file': f})
            removed_sent += local_removed
            removed_words += bw

    print(f'将清理 {len(changed)} 篇，删除 {removed_sent} 个套话句（约 {removed_words} 词）')
    print(f'跳过 {len(skipped)} 篇（套话占比 >{args.skip_ratio}，删后会变薄文，进重写队列）')
    for x in sorted(skipped, key=lambda y: -y['ratio'])[:15]:
        print(f"   skip {x['ratio']*100:5.1f}%  {x['words']:5d}词  {x['slug']}")

    os.makedirs(os.path.dirname(args.report), exist_ok=True)
    json.dump({'generated': datetime.datetime.now().isoformat(timespec='seconds'),
               'min_articles': args.min_articles, 'skip_ratio': args.skip_ratio,
               'repeated_sentences': {s: len(v) for s, v in sorted(reps.items(), key=lambda kv: -len(kv[1]))},
               'changed': changed, 'skipped_for_rewrite': skipped},
              open(args.report, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'报告 → {args.report}')

    if not args.apply:
        print('\n[dry-run] 未写盘。确认后加 --apply。')
        return 0

    stamp = datetime.date.today().strftime('%Y%m%d')
    bak = f'backups/articles-{stamp}-deboiler'
    if not os.path.exists(bak):
        os.makedirs('backups', exist_ok=True)
        shutil.copytree(ART, bak)
        print(f'已备份 → {bak}')

    for x in changed:
        d = next(a for ff, a in articles if (a.get('slug') or '') == x['slug'])
        with open(x['file'], 'w', encoding='utf-8') as fh:
            json.dump(d, fh, ensure_ascii=False, indent=2)
            fh.write('\n')
    print(f'已写盘 {len(changed)} 篇')
    return 0


if __name__ == '__main__':
    sys.exit(main())

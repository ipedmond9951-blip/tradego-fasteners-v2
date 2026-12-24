#!/usr/bin/env python3
"""语料级重复闸门：拦住"同一句话在多篇文章里逐字复用"的模板足迹。

与 check-template-filler.py 的分工：
- check-template-filler.py 看**单篇内部**的重复与已知指纹句；
- 本脚本看**跨篇**：一句话出现在 ≥N 篇文章里就判失败。单篇看不出问题、合起来像模板，正是
  规模化内容（scaled content abuse）最容易吃罚的形态。

判据（任一命中即 FAIL）：
1. 句子级：去标签后 ≥60 字符的英文句子，出现在 ≥--max-articles（默认 8）篇文章；
2. 段落级：整段（≥200 字符）出现在 ≥--max-paragraph-articles（默认 5）篇文章；
3. 文章级：单篇里跨篇重复字数占比 > --max-ratio（默认 0.30）——这种文章本质是模板文，删不够、得重写。

用法：python3 scripts/check-corpus-duplication.py [--json] [--max-articles 8]
退出码：0 通过；1 触发。
"""
import argparse
import collections
import glob
import json
import os
import re
import sys

ART = 'content/articles'
TAGS = re.compile(r'<[^>]+>')
SENT = re.compile(r'(?<=[.!?])\s+')


def plain(h):
    return re.sub(r'\s+', ' ', TAGS.sub(' ', h or '')).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--max-articles', type=int, default=8)
    ap.add_argument('--max-paragraph-articles', type=int, default=5)
    ap.add_argument('--max-ratio', type=float, default=0.30)
    ap.add_argument('--json', action='store_true')
    args = ap.parse_args()

    docs = {}
    noindex = []
    for f in sorted(glob.glob(os.path.join(ART, '*.json'))):
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        slug = d.get('slug') or os.path.basename(f)[:-5]
        # 显式 indexable:false 的页面已摘出索引（robots + sitemap + hreflang），不计入闸门，单独统计
        if d.get('indexable') is False:
            noindex.append(slug)
            continue
        parts = [plain((s.get('body') or {}).get('en')) for s in (d.get('sections') or [])]
        docs[slug] = ' '.join(parts)

    sents = collections.defaultdict(set)
    paras = collections.defaultdict(set)
    for slug, txt in docs.items():
        for s in SENT.split(txt):
            s = s.strip()
            if len(s) >= 60:
                sents[s].add(slug)
        for p in re.split(r'\s{2,}|(?<=[.!?]) (?=[A-Z]){0}', txt):
            p = p.strip()
            if len(p) >= 200:
                paras[p].add(slug)

    dup_s = {s: v for s, v in sents.items() if len(v) >= args.max_articles}
    dup_p = {p: v for p, v in paras.items() if len(v) >= args.max_paragraph_articles}

    heavy = []
    for slug, txt in docs.items():
        words = txt.split()
        if not words:
            continue
        bw = sum(len(s.split()) for s in SENT.split(txt) if s.strip() in dup_s)
        ratio = bw / len(words)
        if ratio > args.max_ratio:
            heavy.append({'slug': slug, 'ratio': round(ratio, 3), 'words': len(words), 'repeated_words': bw})

    fails = []
    for s, v in sorted(dup_s.items(), key=lambda kv: -len(kv[1]))[:20]:
        fails.append({'kind': 'sentence', 'articles': len(v), 'text': s[:140]})
    for p, v in sorted(dup_p.items(), key=lambda kv: -len(kv[1]))[:10]:
        fails.append({'kind': 'paragraph', 'articles': len(v), 'text': p[:140]})
    for h in heavy:
        fails.append({'kind': 'template-article', **h})

    out = {'ok': not fails, 'articles': len(docs), 'noindex_skipped': noindex, 'max_articles': args.max_articles,
           'dup_sentences': len(dup_s), 'dup_paragraphs': len(dup_p),
           'template_articles': len(heavy), 'fails': fails}
    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
    else:
        print(f'语料级重复闸门：{len(docs)} 篇在索引内（另有 {len(noindex)} 篇已标 indexable:false）；跨篇重复句 {len(dup_s)} 条（≥{args.max_articles} 篇）、重复段 {len(dup_p)} 条、模板文 {len(heavy)} 篇')
        if fails:
            print(f'FAIL {len(fails)} 项（展示前 20）：')
            for f in fails[:20]:
                if f['kind'] == 'template-article':
                    print(f"  - template {f['ratio']*100:.0f}% {f['words']}词 {f['slug']}")
                else:
                    print(f"  - {f['kind']} ×{f['articles']}篇：{f['text'][:110]}")
        else:
            print('PASS 无跨篇重复句/段，无模板文')
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(main())

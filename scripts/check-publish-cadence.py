#!/usr/bin/env python3
"""发布节奏闸门：拦住"单日大批量上线"这种规模化内容（scaled content abuse）的典型足迹。

判据（任一命中即 FAIL）：
1. 单个上线日期 > --max-per-day 篇（默认 20）；
2. 任意连续 7 天窗口 > --max-per-week 篇（默认 60）；
3. 同一 slug 在同一天一次性铺满 > --max-locale-burst 个语种（默认 3，多语种应随英文版表现逐步放开）。

默认只看最近 --lookback 天（默认 14）内的日期，历史存量不追溯；加 --all 则全量扫描。

用法：
  python3 scripts/check-publish-cadence.py                 # 检查最近 14 天
  python3 scripts/check-publish-cadence.py --all --json     # 全量扫描，输出 JSON
  python3 scripts/check-publish-cadence.py --plan 30        # 拟再发 30 篇，按今天计入后判断
退出码：0 通过；1 触发闸门。
"""
import argparse
import collections
import datetime
import glob
import json
import os
import re
import sys

ART = 'content/articles'


def load():
    rows = []
    for f in sorted(glob.glob(os.path.join(ART, '*.json'))):
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        date = (d.get('date') or d.get('publishedAt') or '')[:10]
        if not date:
            continue
        # 只统计"真正会进索引"的语种（本地语正文去标签后 ≥800 字符，对齐 src/lib/articles.ts 的 noindex 规则），
        # 避免把只填了标题的空壳语种误判成"多语种爆发"。
        chars = collections.Counter()
        for sec in d.get('sections') or []:
            body = sec.get('body') or {}
            if not isinstance(body, dict):
                continue
            for loc, text in body.items():
                plain = re.sub(r'<[^>]+>', '', str(text or ''))
                chars[loc] += len(re.sub(r'\s+', '', plain))
        locales = sum(1 for loc, n in chars.items() if loc != 'en' and n >= 800) + (1 if chars.get('en', 0) >= 800 else 0)
        rows.append({'slug': d.get('slug') or os.path.basename(f)[:-5], 'date': date, 'locales': locales})
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--max-per-day', type=int, default=20)
    ap.add_argument('--max-per-week', type=int, default=60)
    ap.add_argument('--max-locale-burst', type=int, default=3)
    ap.add_argument('--lookback', type=int, default=14)
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--plan', type=int, default=0, help='拟新增篇数，按今天计入')
    ap.add_argument('--json', action='store_true')
    args = ap.parse_args()

    rows = load()
    today = datetime.date.today()
    if args.plan:
        rows += [{'slug': f'__planned_{i}', 'date': today.isoformat(), 'locales': 1} for i in range(args.plan)]

    by_day = collections.Counter(r['date'] for r in rows)
    days = sorted(by_day)
    if not args.all:
        cutoff = (today - datetime.timedelta(days=args.lookback)).isoformat()
        days = [d for d in days if d >= cutoff]

    fails = []
    for d in days:
        if by_day[d] > args.max_per_day:
            fails.append({'kind': 'per-day', 'date': d, 'count': by_day[d], 'limit': args.max_per_day})

    # 连续 7 天窗口
    all_sorted = sorted(by_day)
    for i, d0 in enumerate(all_sorted):
        try:
            start = datetime.date.fromisoformat(d0)
        except ValueError:
            continue
        end = (start + datetime.timedelta(days=6)).isoformat()
        if not args.all and d0 < (today - datetime.timedelta(days=args.lookback)).isoformat():
            continue
        total = sum(by_day[x] for x in all_sorted if d0 <= x <= end)
        if total > args.max_per_week:
            fails.append({'kind': 'per-week', 'window': f'{d0}~{end}', 'count': total, 'limit': args.max_per_week})

    for r in rows:
        if r['locales'] > args.max_locale_burst and r['date'] >= (today - datetime.timedelta(days=args.lookback)).isoformat():
            fails.append({'kind': 'locale-burst', 'slug': r['slug'], 'date': r['date'], 'locales': r['locales'], 'limit': args.max_locale_burst})

    out = {'ok': not fails, 'checked_days': len(days), 'max_per_day': args.max_per_day,
           'max_per_week': args.max_per_week, 'fails': fails}
    if args.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
    else:
        print(f'发布节奏闸门：扫描 {len(days)} 个上线日（{"全量" if args.all else f"最近 {args.lookback} 天"}）')
        if fails:
            print(f'FAIL 共 {len(fails)} 项：')
            for f in fails[:20]:
                print('  - ' + json.dumps(f, ensure_ascii=False))
        else:
            print('PASS 无单日超限、无周窗口超限、无单日多语种爆发')
    return 0 if not fails else 1


if __name__ == '__main__':
    sys.exit(main())

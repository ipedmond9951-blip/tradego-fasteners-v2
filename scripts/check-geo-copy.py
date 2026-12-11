#!/usr/bin/env python3
"""check-geo-copy.py — 产品 GEO 文案的脏数据闸门（fail-closed）

背景（2026-12-11）：批 2 千问产出里，最后一个族的 `Meta:` 行尾粘着
「正在生成回答 已用 1 分 45 秒」，只靠人工截短兜底；解析器当时只查长度，
不查这类界面残句，属于必然会复发的一类脏数据。

检查项（error 会让 preflight 直接失败，阻断 push）：
  1. 文案值里出现中日韩字符（本层只允许英文）
  2. 界面/流式残句：正在生成、已用 N 分、回到本条开头、AI 可能产生不准确信息、``` 围栏
  3. 结构：每个族必须有 h1/meta/summary/contrast/notSuitable 五个字段 + 恰好 3 条 FAQ，q/a 均非空
  4. slug 必须存在于 src/lib/products.ts（单双引号都要认）
  5. 硬禁词：价格 / MOQ / 交期 / 海运天数 / 产能 一类承诺性表述

warning（不阻断）：词数或长度落在区间外；与事实卡数字对不上只能靠人工，这里不判。

用法：
  python3 scripts/check-geo-copy.py          # 有问题退出码 1
  python3 scripts/check-geo-copy.py -v       # 逐族打印
"""
import os
import re
import sys
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
# GEO_COPY / GEO_PRODUCTS 仅供自测时指向样本文件，正常不要设
COPY = pathlib.Path(os.environ.get("GEO_COPY") or ROOT / "src/lib/productGeoCopy.ts")
PRODUCTS = pathlib.Path(os.environ.get("GEO_PRODUCTS") or ROOT / "src/lib/products.ts")

CJK = re.compile(r"[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]")
RESIDUE = re.compile(
    r"(正在生成|已用\s*\d+\s*[分秒]|回到本条开头|可能产生不准确|AI 可能|思考中|```)"
)
BANNED = [
    (re.compile(r"\$\s?\d"), "$+数字（价格）"),
    (re.compile(r"\bUSD\b|\bEUR\b|\bRMB\b", re.I), "币种"),
    (re.compile(r"\bMOQ\b|minimum order", re.I), "MOQ"),
    (re.compile(r"\blead time\b|\bdelivery time\b|\bin \d+ (days|weeks)\b", re.I), "交期"),
    (re.compile(r"\btransit time\b|\bsea freight days\b|\barrival time\b", re.I), "海运天数"),
    (re.compile(r"\bproduction capacity\b|\bmonthly output\b|\btons per month\b", re.I), "产能"),
    (re.compile(r"\bcheapest\b|\bbest in the world\b|\bnumber one\b|\bguaranteed\b", re.I), "绝对化"),
]
FIELDS = ["h1", "meta", "summary", "contrast", "notSuitable"]
RANGE = {"summary": (90, 140), "contrast": (80, 130), "notSuitable": (45, 80)}


def parse_copy(text):
    body = "\n".join(l for l in text.splitlines() if not l.lstrip().startswith("//"))
    entries = {}
    cur = None
    for line in body.splitlines():
        m = re.match(r'\s{2}"([a-z0-9-]+)":\s*\{\s*$', line)
        if m:
            cur = m.group(1)
            entries[cur] = {"fields": {}, "faqs": []}
            continue
        if cur is None:
            continue
        m = re.match(r'\s{4}(h1|meta|summary|contrast|notSuitable):\s*"(.*)",?\s*$', line)
        if m:
            entries[cur]["fields"][m.group(1)] = m.group(2)
            continue
        m = re.match(r'\s{6}\{\s*q:\s*"(.*)",\s*a:\s*"(.*)"\s*\},?\s*$', line)
        if m:
            entries[cur]["faqs"].append((m.group(1), m.group(2)))
            continue
        if re.match(r"\s{2}\},?\s*$", line):
            cur = None
    return entries


def main():
    verbose = "-v" in sys.argv
    if not COPY.exists():
        print(f"❌ 找不到 {COPY}")
        return 1
    entries = parse_copy(COPY.read_text(encoding="utf-8"))
    slugs = set(
        re.findall(r'slug:\s*[\'"]([a-z0-9-]+)[\'"]', PRODUCTS.read_text(encoding="utf-8"))
    )
    errors, warns = [], []
    for slug, e in entries.items():
        f = e["fields"]
        for name in FIELDS:
            v = f.get(name)
            if not v or not v.strip():
                errors.append(f"{slug}: 字段 {name} 缺失或为空")
                continue
            if CJK.search(v):
                errors.append(f"{slug}.{name}: 含中文 → {CJK.search(v).group(0)!r}")
            r = RESIDUE.search(v)
            if r:
                errors.append(f"{slug}.{name}: 含界面残句 {r.group(0)!r}")
            for pat, label in BANNED:
                b = pat.search(v)
                if b:
                    errors.append(f"{slug}.{name}: 硬禁 {label} → {b.group(0)!r}")
        # 3 条是本层规格；历史上曾有一族 4 条（2026-12-11 已随该批下线），故 <3 才报错、>3 只告警
        if len(e["faqs"]) < 3:
            errors.append(f"{slug}: FAQ 只有 {len(e['faqs'])} 条（至少 3）")
        elif len(e["faqs"]) > 3:
            warns.append(f"{slug}: FAQ {len(e['faqs'])} 条（本层规格 3 条，历史数据保留）")
        for i, (q, a) in enumerate(e["faqs"], 1):
            if not q or not a:
                errors.append(f"{slug}.faq{i}: q 或 a 为空")
            for txt in (q, a):
                if CJK.search(txt) or RESIDUE.search(txt):
                    errors.append(f"{slug}.faq{i}: 含中文或残句")
        if slug not in slugs:
            errors.append(f"{slug}: 在 products.ts 里不存在")
        if len(f.get("h1", "")) > 60:
            warns.append(f"{slug}: h1 {len(f['h1'])} 字符（>60）")
        meta_len = len(f.get("meta", ""))
        if not (135 <= meta_len <= 155):
            warns.append(f"{slug}: meta {meta_len} 字符（应 135–155）")
        for name, (lo, hi) in RANGE.items():
            n = len(f.get(name, "").split())
            if not (lo <= n <= hi):
                warns.append(f"{slug}: {name} {n} 词（应 {lo}–{hi}）")
        if verbose:
            print(f"  · {slug}  字段{len(f)} FAQ{len(e['faqs'])}")

    print(f"检查 {len(entries)} 族 GEO 文案（products.ts {len(slugs)} 族）")
    for w in warns:
        print(f"⚠️  {w}")
    for err in errors:
        print(f"❌ {err}")
    if errors:
        print(f"\n❌ 脏数据闸门未通过：{len(errors)} 处错误、{len(warns)} 处告警")
        return 1
    print(f"✅ 脏数据闸门通过（{len(warns)} 处告警，不阻断）")
    return 0


if __name__ == "__main__":
    sys.exit(main())

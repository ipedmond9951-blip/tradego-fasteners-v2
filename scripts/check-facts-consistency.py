#!/usr/bin/env python3
"""
事实口径一致性闸门（GEO/LLM 可摘性）
------------------------------------
目的：同一主体（TradeGo）的硬事实，全站只能有一套数字。大模型遇到同一主体两套数字会绕开不引用，
所以这条闸门宁可 fail 也不放行。

定稿来源：public/llms.txt 的 "Canonical facts" 段。改数字先改那里，再改本文件常量。

用法：
  python3 scripts/check-facts-consistency.py          # 检查，命中即非 0 退出
  python3 scripts/check-facts-consistency.py --verbose
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CANON = {
    "founded_year": 2004,
    "annual_capacity": "50,000+",
    "monthly_shipments": "50+",
    "clients": "500+",
    "african_markets": "20+",
    "staff": 150,
}

# 已被定稿废弃的写法：出现即 BLOCK
BANNED = [
    (r"Since\s+2012", "成立年 2012（定稿 2004）"),
    (r"12\+\s*years", "12+ years（定稿 20+ years）"),
    (r"60,000\+?\s*(?:metric\s*)?tons", "年产能 60,000 吨（定稿 50,000+）"),
    (r"5,000\s*(?:metric\s*)?tons?\s*monthly", "月产能 5,000 吨（定稿写年产能）"),
    # 注意：500 吨/月 只在"我们自己的产能"语境下算冲突；文章里的供应商准入门槛表
    # （Minimum 500+ tons/month / Preferred 2,000+ tons/month）是评估标准，不是 TradeGo 的自述。
    (r"500\+\s*tons?/month", "月产能 500 吨（与 50,000+ 吨/年 冲突）"),
    (r"ISO\s+9001\s*:\s*20(1[0-9])\s*(?:certified)?", None),  # 占位，暂不判 BLOCK
]
BANNED = [(p, d) for p, d in BANNED if d]

SCAN_DIRS = ["src", "public", "content"]
# 只扫会被构建/发布的文件；backup、.next、node_modules 一律跳过
SKIP_DIR_PARTS = ("node_modules", ".next", "/backup", "backup-", ".backup", "/tmp-", "docs/")
SCAN_EXT = (".ts", ".tsx", ".json", ".txt", ".md", ".js", ".mjs")

# 成立年：只判 TradeGo 自己的主语，避免误伤第三方公司。
# 注意：不把 "since YYYY" 计入成立年——那类多为市场/项目起始年（如 Beira 走廊 2020 年起出货），
# 属于可保留的子事实；只拦 founded / established 这类定义公司年资的表述。
FOUND_NEAR = re.compile(r"TradeGo[^.<]{0,60}?(?:founded|established)\s*(?:in\s*)?((?:19|20)\d{2})", re.I)
FOUND_NEAR2 = re.compile(r"(?:founded|established)\s*(?:in\s*)?((?:19|20)\d{2})[^.<]{0,40}?TradeGo", re.I)


def iter_files():
    for d in SCAN_DIRS:
        base = os.path.join(ROOT, d)
        if not os.path.isdir(base):
            continue
        for dirpath, dirnames, filenames in os.walk(base):
            rel = "/" + os.path.relpath(dirpath, ROOT) + "/"
            if any(s in rel for s in SKIP_DIR_PARTS):
                dirnames[:] = []
                continue
            for fn in filenames:
                if fn.endswith(SCAN_EXT) and not fn.endswith(".map"):
                    yield os.path.join(dirpath, fn)


SELF_RX = re.compile(r"TradeGo|our plant|our factory|our own plant|我们|自有产线|本厂", re.I)


def near_self(text, pos, span=260):
    """命中点前后 span 字符内是否在讲 TradeGo 自己（而不是供应商评估标准）。"""
    return bool(SELF_RX.search(text[max(0, pos - span): pos + span]))


def context_sensitive(desc):
    """只有这几类写法需要区分"自述"与"第三方标准"。"""
    return "500 吨" in desc


def main():
    verbose = "--verbose" in sys.argv
    problems = []
    scanned = 0

    for path in iter_files():
        scanned += 1
        try:
            text = open(path, encoding="utf-8", errors="ignore").read()
        except OSError:
            continue
        rel = os.path.relpath(path, ROOT)

        for pattern, desc in BANNED:
            for m in re.finditer(pattern, text):
                if context_sensitive(desc) and not near_self(text, m.start()):
                    continue  # 供应商准入门槛，不是 TradeGo 的自述
                line = text.count("\n", 0, m.start()) + 1
                problems.append((rel, line, desc, m.group(0)[:80]))

        for rx in (FOUND_NEAR, FOUND_NEAR2):
            for m in rx.finditer(text):
                year = int(m.group(1))
                if year != CANON["founded_year"]:
                    line = text.count("\n", 0, m.start()) + 1
                    problems.append((rel, line, f"成立年 {year}（定稿 {CANON['founded_year']}）", m.group(0)[:80]))

    print(f"扫描文件 {scanned} 个；定稿：成立 {CANON['founded_year']} / 产能 {CANON['annual_capacity']} 吨/年 "
          f"/ 出货 {CANON['monthly_shipments']} 柜/月 / 客户 {CANON['clients']} / 市场 {CANON['african_markets']} 个非洲国家")
    if not problems:
        print("✅ 事实口径一致：无冲突写法")
        return 0

    print(f"❌ 命中 {len(problems)} 处口径冲突：")
    by_desc = {}
    for rel, line, desc, hit in problems:
        by_desc.setdefault(desc, []).append((rel, line, hit))
    for desc, items in by_desc.items():
        print(f"\n  [{desc}]  {len(items)} 处")
        for rel, line, hit in items[: (20 if verbose else 5)]:
            print(f"    {rel}:{line}  {hit}")
        if len(items) > (20 if verbose else 5):
            print(f"    … 另有 {len(items) - (20 if verbose else 5)} 处（--verbose 看全部）")
    return 1


if __name__ == "__main__":
    sys.exit(main())

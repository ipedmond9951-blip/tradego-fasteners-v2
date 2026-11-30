#!/usr/bin/env python3
"""模板残留闸门：挡住"批量生成痕迹"重新流回文章里

背景（2026-12-01）：14 篇文章的二级标题被套成了同一个模具
    "Case 3: Mechanical / Overload Failure in <文章完整标题>"
同类关键词串在 5 个 H2 里重复，中文页甚至直接夹着英文类型名；
FAQ 里还留着 "What is the typical cost of a <文章完整标题> failure?"。
这类页面对 Google 是低质信号，对 AI 引擎是"不可摘取"——同一句话没有信息量。

修完之后用这条闸门守住，别让批量脚本再把模板写回来。

用法：
  python3 scripts/check-template-residue.py            # 命中即退出码 1
  python3 scripts/check-template-residue.py --verbose
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "content", "articles")

# 机器模具的指纹：正常写作不会出现这几组斜杠短语
SIGNATURES = [
    "/ Manufacturing Defect",
    "/ Corrosion Failure",
    "/ Overload Failure",
    "/ Grade Mismatch",
    "/ Supplier Fraud",
    "What is the typical cost of a",
]

# 允许清单：ly 是双语关键词标题（刻意保留），alt 是图片替代文本（不进正文）
EXEMPT = [
    ("roofing-top-nails-roof-top-nails-guide", "/title/zh"),
    ("roofing-top-nails-roof-top-nails-guide", "/metaDescription/zh"),
]
EXEMPT_SUFFIX = ("/imageAlt/zh",)

CJK = re.compile(r"[\u4e00-\u9fff]")
LATIN_WORD = re.compile(r"[A-Za-z]{4,}")
# 连续 30 字符以上的英文串（"Africa Railway Modernization ..." 这种标题泄漏）
LONG_LATIN = re.compile(r"[A-Za-z][A-Za-z0-9&/,'\.\- ]{29,}")


def walk_strings(obj, path=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from walk_strings(v, f"{path}/{k}")
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from walk_strings(v, f"{path}[{i}]")
    elif isinstance(obj, str):
        yield path, obj


def main():
    verbose = "--verbose" in sys.argv
    hits = []
    scanned = 0

    for path in sorted(glob.glob(os.path.join(ART, "*.json"))):
        if "backup" in path:
            continue
        scanned += 1
        slug = os.path.basename(path)[:-5]
        try:
            data = json.loads(open(path, encoding="utf-8").read())
        except json.JSONDecodeError as e:
            hits.append((slug, "JSON 解析失败", str(e)[:60]))
            continue
        en_title = str(data.get("title", {}).get("en", "")) if isinstance(data.get("title"), dict) else str(data.get("title", ""))
        for where, text in walk_strings(data):
            for sig in SIGNATURES:
                if sig in text:
                    hits.append((slug, where, text[:90].replace("\n", " ")))
                    break
            # 中文里夹"整段英文"才算泄漏（类型名、整条标题）；IBR、SGS、LC、ISO 这类缩写不算
            # 中文里塞着"这篇文章自己的英文标题"——批量生成最常见的泄漏，且与内容无关
            if where.endswith("/zh") and CJK.search(text) and en_title \
                    and (slug, where) not in EXEMPT and not where.endswith(EXEMPT_SUFFIX):
                if en_title[:26].lower() in text.lower():
                    hits.append((slug, where, f"中文里夹英文标题：{en_title[:50]}"))

    print(f"扫描 {scanned} 篇文章")
    if not hits:
        print("✅ 无模板残留")
        return 0

    print(f"❌ 命中 {len(hits)} 处：")
    for slug, where, snippet in hits[: (60 if verbose else 15)]:
        print(f"  {slug}{where}  {snippet}")
    if len(hits) > (60 if verbose else 15):
        print(f"  … 另有 {len(hits) - (60 if verbose else 15)} 处（--verbose 看全部）")
    print("\n修法：python3 scripts/fix-case-template-residue.py --apply（仅覆盖 Case 模具），"
          "其它形态需手工改。")
    return 1


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""清掉文章里两类"批量生成痕迹"（GEO 低质信号）

一、Case 节的 Background 模板段
    en: <p><strong>Background:</strong> A project in the fastener industry encountered
        specification / grade mismatch issues related to <文章完整标题>.</p>
    zh: <p><strong>背景：</strong>紧固件行业的一个项目遇到了与<文章标题>相关的Specification / Grade Mismatch问题。</p>
    这段话不含任何信息，还把英文类型名夹进中文，并且把标题当关键词又重复一次。
    做法：整段删除（后面的 Root cause / Lab verification / 应对措施都是真内容，保留）。

二、CTA 里塞英文标题
    zh: "需要 Africa Railway Modernization Fastener Demand 2026: SGR, Metros, and Freight Corridors 专家指导？联系…"
    做法：把"需要 <英文标题> 专家指导/采购支持？"换成"需要这类产品的专家指导/采购支持？"

用法：
  python3 scripts/fix-template-boilerplate.py --dry-run
  python3 scripts/fix-template-boilerplate.py --apply
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "content", "articles")

TYPE_PHRASES = [
    "/ manufacturing defect", "/ corrosion failure", "/ overload failure",
    "/ grade mismatch", "/ supplier fraud",
    "quality / manufacturing", "environmental / corrosion",
    "mechanical / overload", "specification / grade", "procurement / supplier",
]

BG_EN = re.compile(r"<p>\s*<strong>\s*Background[^<]*</strong>.*?</p>\s*", re.I | re.S)
BG_ZH = re.compile(r"<p>\s*<strong>\s*背景[:：]?\s*</strong>.*?</p>\s*", re.S)
BG_LABEL = re.compile(
    r"<p>\s*<strong>[^<]{0,30}</strong>[^<]{0,200}?</p>\s*", re.S
)

CTA_LEAK = re.compile(r"需要\s*[A-Za-z][^？?]{5,}?(专家指导|采购支持)\s*([？?])")


def is_bg_para(para, title):
    """只有"强标签开头 + 正文里同时出现标题和失效类型"才认定为模板段。"""
    low = para.lower()
    head = low.split("</strong>")[0] if "</strong>" in low else ""
    if not any(k in head for k in ("background", "背景", "背景介绍", "contexte", "antecedente",
                                   "фоне", "背景:", "fundo", "hintergrund", "पृष्ठभूमि", "الخلفية")):
        return False
    if title and title.lower()[:28] in low:
        return True
    return any(p in low for p in TYPE_PHRASES) and len(para) < 900


def main():
    apply = "--apply" in sys.argv
    n_bg = n_cta = 0
    files_changed = 0

    for path in sorted(glob.glob(os.path.join(ART, "*.json"))):
        if "backup" in path:
            continue
        raw = open(path, encoding="utf-8").read()
        if "Background" not in raw and "背景" not in raw and "需要 " not in raw:
            continue
        data = json.loads(raw)
        title = str(data.get("title", {}).get("en", "")) if isinstance(data.get("title"), dict) else str(data.get("title", ""))
        touched = False

        for sec in data.get("sections", []):
            body = sec.get("body")
            if not isinstance(body, dict):
                continue
            for loc, text in list(body.items()):
                if not isinstance(text, str):
                    continue
                new = text
                # 先按显式标签删（快、准），再兜底按"标题+类型"判定
                for rx in (BG_EN, BG_ZH):
                    new = rx.sub("", new)
                # 逐段兜底
                paras = re.findall(r"<p>.*?</p>\s*", new, re.S)
                for p in paras:
                    if is_bg_para(p, title):
                        new = new.replace(p, "")
                new = re.sub(r"\n{3,}", "\n\n", new).strip()
                if new != text.strip():
                    body[loc] = new
                    n_bg += 1
                    touched = True

        cta = data.get("cta")
        if isinstance(cta, dict) and isinstance(cta.get("text"), dict):
            for loc, text in list(cta["text"].items()):
                if not isinstance(text, str):
                    continue
                new = CTA_LEAK.sub(lambda m: f"需要这类产品的{m.group(1)}{m.group(2)}", text)
                if new != text:
                    cta["text"][loc] = new
                    n_cta += 1
                    touched = True

        if touched:
            files_changed += 1
            if apply:
                with open(path, "w", encoding="utf-8") as fh:
                    json.dump(data, fh, ensure_ascii=False, indent=2)
                    fh.write("\n")

    verb = "已改" if apply else "待改"
    print(f"{verb}：{files_changed} 篇 / Background 段 {n_bg} 处 / CTA 泄漏 {n_cta} 处")
    if not apply:
        print("（--dry-run，未写入；加 --apply 生效）")
    return 0


if __name__ == "__main__":
    sys.exit(main())

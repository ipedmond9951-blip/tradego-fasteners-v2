#!/usr/bin/env python3
"""清掉「Case N: … in <文章标题>」这类模板残留（GEO 低质信号）

问题形态（2026-12-01 实测，14 篇 / 61 节）：
  heading.en = "Case 3: Mechanical / Overload Failure in Africa Railway Modernization Fastener Demand 2026: SGR, Metros, and Freight Corridors"
  heading.zh = "案例 3：非洲铁路现代化项目紧固件需求与采购重点2026 中的Mechanical / Overload Failure"   ← 中文里夹英文
  faq.q.en   = "What is the typical cost of a <文章标题> failure?"                                  ← 把标题当名词塞进问句

危害：同一关键词串在 5 个 H2 里重复，是典型的批量生成痕迹；AI 引擎与 Google 都按低质处理。

做法：
  1. 标题统一重建为「Case N: <本地化的失效类型>」，不再重复文章标题，也不夹英文；
  2. FAQ 问句按文件换成真正的买家问题（英文逐篇定制，其余语种用通用问法）；
  3. 只动 heading 与 faqItems[*].q，正文不碰（正文重写另列 backlog）。

用法：
  python3 scripts/fix-case-template-residue.py --dry-run
  python3 scripts/fix-case-template-residue.py --apply
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, "content", "articles")

CASE_RX = re.compile(r"Case\s*(\d)")

# 失效类型：按英文标题关键词判定，再落到十语种
TYPE_KEYS = [
    ("quality", re.compile(r"Quality\s*/\s*Manufacturing", re.I)),
    ("environmental", re.compile(r"Environmental\s*/\s*Corrosion", re.I)),
    ("mechanical", re.compile(r"Mechanical\s*/\s*Overload", re.I)),
    ("spec", re.compile(r"Specification\s*/\s*Grade", re.I)),
    ("procurement", re.compile(r"Procurement\s*/\s*Supplier", re.I)),
]

LABELS = {
    "quality": {
        "en": "Quality / manufacturing defect", "zh": "质量与制造缺陷",
        "es": "calidad o defecto de fabricación", "fr": "qualité ou défaut de fabrication",
        "pt": "qualidade ou defeito de fabricação", "ru": "дефект качества или заводской брак",
        "ja": "品質・製造不良", "de": "Qualität oder Fertigungsfehler",
        "hi": "गुणवत्ता या विनिर्माण दोष", "ar": "عيب الجودة أو التصنيع",
    },
    "environmental": {
        "en": "Environmental / corrosion failure", "zh": "环境腐蚀失效",
        "es": "fallo por corrosión ambiental", "fr": "défaillance par corrosion",
        "pt": "falha por corrosão ambiental", "ru": "коррозионное разрушение",
        "ja": "環境腐食による破損", "de": "Umgebungseinfluss / Korrosion",
        "hi": "पर्यावरणीय जंग से विफलता", "ar": "التآكل البيئي",
    },
    "mechanical": {
        "en": "Mechanical / overload failure", "zh": "机械过载失效",
        "es": "fallo mecánico por sobrecarga", "fr": "défaillance mécanique par surcharge",
        "pt": "falha mecânica por sobrecarga", "ru": "механическое разрушение от перегрузки",
        "ja": "機械的過負荷による破損", "de": "mechanischer Ausfall / Überlastung",
        "hi": "यांत्रिक अतिभार से विफलता", "ar": "العطل الميكانيكي بسبب الحمل الزائد",
    },
    "spec": {
        "en": "Specification / grade mismatch", "zh": "规格与等级不符",
        "es": "desajuste de especificación o grado", "fr": "non-conformité de spécification ou de nuance",
        "pt": "incompatibilidade de especificação ou classe", "ru": "несоответствие спецификации или класса",
        "ja": "仕様・強度等級の不一致", "de": "Abweichung bei Spezifikation oder Güte",
        "hi": "विनिर्देश या ग्रेड की बेमेल", "ar": "عدم تطابق المواصفات أو الفئة",
    },
    "procurement": {
        "en": "Procurement / supplier fraud", "zh": "采购与供应商造假",
        "es": "fraude del proveedor o de compras", "fr": "fraude du fournisseur ou des achats",
        "pt": "fraude do fornecedor ou das compras", "ru": "нарушения в закупках или мошенничество поставщика",
        "ja": "調達・供給元の不正", "de": "Beschaffung / Lieferantenbetrug",
        "hi": "खरीद या आपूर्तिकर्ता धोखाधड़ी", "ar": "احتيال المشتريات أو المورد",
    },
}

PREFIX = {
    "en": "Case {n}: ", "zh": "案例 {n}：", "es": "Caso {n}: ", "fr": "Cas {n} : ",
    "pt": "Caso {n}: ", "ru": "Случай {n}: ", "ja": "ケース{n}：", "de": "Fall {n}: ",
    "hi": "केस {n}: ", "ar": "الحالة {n}: ",
}

# 英文 FAQ 逐篇定制（按 zh 问句的意思写），其余语种用通用问法
FAQ_EN = {
    "africa-railway-modernization-fastener-demand": "What does a rail-fastener mismatch cost during track laying?",
    "angola-construction-boom-fastener-demand": "What does rework cost when a batch fails inspection after port clearance?",
    "automotive-fastener-grade-comparison": "What does the wrong grade cost on an OEM line?",
    "dr-congo-drc-mining-fastener-market": "How do I quantify output loss when a crusher line stops for a fastener change?",
    "fastener-failure-analysis-case-studies": "Why does the same loss repeat when the root cause is never established?",
    "food-beverage-fastener-hygiene-standards": "What losses do non-hygienic fasteners cause in a food plant?",
    "green-building-fastener-requirements": "Can missing certification paperwork hold up project handover?",
    "kenya-east-africa-fastener-distribution-hub": "What is the loss when a bulk order fails after unpacking at an inland depot?",
    "mozambique-fastener-import-market-guide": "What charges build up when cargo is held at port and the order is amended?",
    "solar-panel-mounting-fastener-requirements": "How much does a mounting-connection failure cost in repairs?",
    "tanzania-fastener-market-opportunities-2026": "What losses cascade from a section stalled waiting on fasteners?",
    "wind-energy-fastener-requirements-2026": "What does rework cost after a tower-bolt failure?",
    "zimbabwe-agricultural-fastener-requirements": "What happens when farm structures fail in peak season?",
    "zimbabwe-bulawayo-construction-hardware-supply": "What do rework and reputation cost when substitute parts reach site?",
}

FAQ_GENERIC = {
    "es": "¿Cuánto cuesta a la obra un lote que falla?",
    "fr": "Combien coûte à un chantier un lot défaillant ?",
    "pt": "Quanto custa à obra um lote que falha?",
    "de": "Was kostet eine fehlerhafte Charge das Projekt?",
}


def classify(en_heading):
    for key, rx in TYPE_KEYS:
        if rx.search(en_heading):
            return key
    return None


def main():
    apply = "--apply" in sys.argv
    changed_files = 0
    changed_headings = 0
    changed_faq = 0

    for path in sorted(glob.glob(os.path.join(ART, "*.json"))):
        if "backup" in path:
            continue
        raw = open(path, encoding="utf-8").read()
        if "Case " not in raw and "typical cost of a" not in raw:
            continue
        slug = os.path.basename(path)[:-5]
        data = json.loads(raw)
        touched = False

        for sec in data.get("sections", []):
            h = sec.get("heading")
            if not isinstance(h, dict):
                continue
            en = str(h.get("en", ""))
            m = CASE_RX.search(en)
            if not m:
                continue
            n = m.group(1)
            key = classify(en)
            if not key:
                print(f"  ⚠ {slug}: 无法判定失效类型 → {en[:60]}")
                continue
            for loc, prefix in PREFIX.items():
                if loc not in h:
                    continue
                h[loc] = prefix.format(n=n) + LABELS[key][loc]
            touched = True
            changed_headings += 1

        # FAQ 问句散在总结节里，与 Case 标题不同节，单独过一遍
        for sec in data.get("sections", []):
            for item in sec.get("faqItems", []):
                q = item.get("q")
                if not isinstance(q, dict):
                    continue
                if "typical cost of a" not in str(q.get("en", "")):
                    continue
                q["en"] = FAQ_EN.get(slug, "What does a failed batch cost the project?")
                for loc, text in FAQ_GENERIC.items():
                    if loc in q:
                        q[loc] = text
                touched = True
                changed_faq += 1

        if touched:
            changed_files += 1
            if apply:
                with open(path, "w", encoding="utf-8") as fh:
                    json.dump(data, fh, ensure_ascii=False, indent=2)
                    fh.write("\n")

    verb = "已改" if apply else "待改"
    print(f"{verb}：{changed_files} 篇 / {changed_headings} 个标题 / {changed_faq} 条 FAQ 问句")
    if not apply:
        print("（--dry-run，未写入；加 --apply 生效）")
    return 0


if __name__ == "__main__":
    sys.exit(main())

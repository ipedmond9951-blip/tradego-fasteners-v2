#!/usr/bin/env python3
"""组装博查 2026-12-21 六篇选题的 article.json（EN + ZH 完整，8 语种待 i18n 补齐）。"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _bocha_build_2026_12_21_a import ART1, ART2, ART3
from _bocha_build_2026_12_21_b import ART4, ART5, ART6

ARTICLES = [ART1, ART2, ART3, ART4, ART5, ART6]
DATE = "2026-12-21"
OUT_DIR = "content/articles"

BUTTON = {
    "en": "Request Quote", "zh": "询价", "es": "Solicitar Cotización", "fr": "Demander un Devis",
    "pt": "Solicitar Cotação", "ru": "Запросить цену", "ar": "اطلب عرض سعر",
    "ja": "見積依頼", "de": "Angebot anfordern", "hi": "कोटेशन का अनुरोध करें",
}

AUTHOR = {
    "name": "Edmond Zhang",
    "title": "Export Director, TradeGo Fasteners",
    "credentials": "15+ years in fastener export from Shandong; runs TradeGo accounts across Africa, the Middle East, Latin America and Southeast Asia.",
    "bio": "Edmond works with importers and distributors who buy bolts, nuts, anchors and threaded rods out of Shandong, and spends most of his time on specification and lot-documentation questions rather than price lists.",
}

def build(a):
    slug = a["slug"]
    title = a["title"]
    desc = a["description"]
    image_alt = {
        "en": title["en"][:150],
        "zh": title["zh"][:150],
    }
    faq = [{"q": f["q"], "a": f["a"]} for f in a["faq"]]
    return {
        "slug": slug,
        "category": a["category"],
        "region": a["region"],
        "date": DATE,
        "updated": DATE,
        "updatedDate": DATE,
        "readTime": a["readTime"],
        "image": f"/images/articles/{slug}.jpg",
        "imageAlt": image_alt,
        "title": title,
        "description": desc,
        "metaDescription": desc,
        "keywords": a["keywords"],
        "dataSource": a["dataSource"],
        "author": AUTHOR,
        "sections": a["sections"],
        "faq": faq,
        "cta": {
            "text": a["cta_text"],
            "buttonText": dict(BUTTON),
            "link": "/contact",
        },
        "relatedProducts": a["relatedProducts"],
        "relatedArticles": a["relatedArticles"],
    }

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    written = skipped = 0
    for a in ARTICLES:
        out = os.path.join(OUT_DIR, a["slug"] + ".json")
        if os.path.exists(out):
            print(f"⚠️  exists, skip: {out}")
            skipped += 1
            continue
        with open(out, "w", encoding="utf-8") as f:
            json.dump(build(a), f, ensure_ascii=False, indent=2)
        print(f"✅ {out}")
        written += 1
    print(f"\nwritten={written} skipped={skipped}")

if __name__ == "__main__":
    main()

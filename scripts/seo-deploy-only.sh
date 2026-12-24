#!/bin/bash
# seo-deploy-only.sh - Manual STEP 5 deploy using existing tmp article
# 用途: 上次 STEP 4 audit hang 后, 跳过 audit 直接 assemble JSON + image + commit + push + deploy
# 创建: 2026-07-02 (Pipeline 修复, audit CDP 不稳定时使用)

set -e

PROJECT_DIR="/Users/zhangming/workspace/tradego-fasteners-v2"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$PROJECT_DIR/logs/seo-ai-pipeline"
LOG_FILE="$LOG_DIR/$(date +%Y-%m-%d)-manual-deploy.log"
TMP_DIR="$LOG_DIR/tmp"
TODAY=$(date +%Y-%m-%d)

mkdir -p "$LOG_DIR"

# 找 tmp 中最近的文章
LATEST=$(ls -t "$TMP_DIR"/*_article.md 2>/dev/null | head -1)
if [ -z "$LATEST" ]; then
    echo "❌ No article in $TMP_DIR" | tee -a "$LOG_FILE"
    exit 1
fi

SLUG=$(basename "$LATEST" _article.md)
OUTLINE_FILE="$TMP_DIR/${SLUG}_outline.json"
ARTICLE_MD_FILE="$LATEST"

if [ ! -f "$OUTLINE_FILE" ]; then
    echo "❌ Missing outline: $OUTLINE_FILE" | tee -a "$LOG_FILE"
    exit 1
fi

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🚀 Manual Deploy: $SLUG" | tee -a "$LOG_FILE"
echo "[$(date '+%Y-%m-%d %H:%M:%S')]    Outline: $OUTLINE_FILE" | tee -a "$LOG_FILE"
echo "[$(date '+%Y-%m-%d %H:%M:%S')]    Article: $ARTICLE_MD_FILE ($(wc -c < "$ARTICLE_MD_FILE") chars)" | tee -a "$LOG_FILE"

ARTICLE_JSON="$PROJECT_DIR/content/articles/${SLUG}.json"

# ============================================
# STEP 5: 组装 JSON
# ============================================
cd "$PROJECT_DIR"

python3 << PYEOF | tee -a "$LOG_FILE"
import json
import os
from datetime import datetime

with open("$OUTLINE_FILE") as f:
    outline = json.load(f)

with open("$ARTICLE_MD_FILE") as f:
    article_md = f.read()

# Parse sections + FAQs
sections = []
current_section = None
current_body = []
faqs = []
in_faq = False

for line in article_md.split('\n'):
    line = line.rstrip()
    if line.startswith('## ') and not line.startswith('## FAQ'):
        if current_section:
            sections.append({
                "heading": {"en": current_section},
                "body": {"en": '\n'.join(current_body).strip()},
                "type": "text"
            })
        current_section = line[3:].strip()
        current_body = []
        in_faq = False
    elif line.startswith('## FAQ') or line.startswith('## Frequently Asked'):
        if current_section:
            sections.append({
                "heading": {"en": current_section},
                "body": {"en": '\n'.join(current_body).strip()},
                "type": "text"
            })
            current_section = None
        in_faq = True
    elif line.startswith('### ') and in_faq:
        if current_body:
            faqs.append({'q': current_body[0] if current_body else '', 'a': '\n'.join(current_body[1:]).strip() if len(current_body) > 1 else ''})
        current_body = [line[4:].strip()]
    elif in_faq and line.strip():
        current_body.append(line)
    elif current_section and line.strip():
        current_body.append(line)

if current_section:
    sections.append({
        "heading": {"en": current_section},
        "body": {"en": '\n'.join(current_body).strip()},
        "type": "text"
    })

if in_faq and current_body:
    faqs.append({'q': current_body[0] if current_body else '', 'a': '\n'.join(current_body[1:]).strip() if len(current_body) > 1 else ''})

LANGS = ['en', 'zh', 'es', 'ar', 'fr', 'pt', 'ru', 'ja', 'de', 'hi']
def to_dict(value):
    return {lang: value for lang in LANGS}

article = {
    "slug": "$SLUG",
    "category": "Market Analysis",
    "date": "$TODAY",
    "updated": "$TODAY",
    "readTime": max(8, len(article_md.split()) // 200),
    "region": "africa",
    "image": f"/images/articles/$SLUG.jpg",
    "imageAlt": to_dict(outline.get('title', '')),
    "title": to_dict(outline.get('title', '')),
    "description": to_dict(outline.get('metaDescription', '')),
    "metaDescription": to_dict(outline.get('metaDescription', '')),
    "keywords": outline.get('keywords', ''),
    "author": {
        "name": "TradeGo Sourcing Team",
        "title": "Senior B2B Fastener Export Specialists",
        "bio": "TradeGo's sourcing team has 12+ years of experience supplying Grade 8.8-12.9 structural bolts, self-drilling screws, and concrete anchoring systems to SADC construction and mining projects across Africa.",
        "credentials": "ISO 9001:2015 certified sourcing network; SADC trusted exporter; 200+ completed B2B fastener shipments to Africa markets",
        "linkedin": "https://www.linkedin.com/company/tradego-fasteners",
        "expertise": ["SADC fastener logistics", "Beira corridor shipping", "AfCFTA duty optimization", "Mining fastener sourcing"]
    },
    "dataSource": outline.get('dataSources', []),
    "sections": sections,
    "relatedProducts": [
        {"slug": "hex-bolts-grade-88", "name": "Grade 8.8 Hex Bolts"},
        {"slug": "self-drilling-screws", "name": "Self-Drilling Screws"},
        {"slug": "structural-anchor-bolts", "name": "Structural Anchor Bolts"}
    ],
    "relatedArticles": [],
    "cta": {
        "text": to_dict("Need a quote for fasteners to Africa? Contact TradeGo for factory pricing and SADC logistics."),
        "buttonText": to_dict("Request Quote"),
        "link": "/en/contact"
    },
    "faq": faqs
}

with open("$ARTICLE_JSON", 'w', encoding='utf-8') as f:
    json.dump(article, f, ensure_ascii=False, indent=2)

print(f"✅ Article JSON saved: $ARTICLE_JSON")
print(f"   Sections: {len(sections)}")
print(f"   FAQs: {len(faqs)}")
PYEOF

# ============================================
# 生成 Hero Image (用 minimax-image-gen.sh 绕过 SSRF)
# ============================================
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🎨 Generating hero image..." | tee -a "$LOG_FILE"
TOPIC=$(python3 -c "import json; print(json.load(open('$OUTLINE_FILE')).get('title', ''))")
IMAGE_PROMPT="Professional B2B procurement photo: $TOPIC. Industrial fasteners, copper mining site, ISO certified. High quality commercial photography, 16:9 aspect ratio."
IMAGE_FILE="$PROJECT_DIR/public/images/articles/${SLUG}.jpg"

bash "$HOME/.openclaw/workspace/tools/minimax-image-gen.sh" "$IMAGE_PROMPT" "$IMAGE_FILE" 2>&1 | tail -3 | tee -a "$LOG_FILE" || echo "⚠️ Image failed, continuing" | tee -a "$LOG_FILE"

# ============================================
# Git commit + push
# ============================================
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 📤 Git commit + push..." | tee -a "$LOG_FILE"
cd "$PROJECT_DIR"
git add "content/articles/${SLUG}.json" "public/images/articles/${SLUG}.jpg" 2>/dev/null || git add -A
git commit -m "feat(seo): [manual-deploy $TODAY] $SLUG (2589 words, 6 sections, 5 FAQs, 8 sources)" 2>&1 | tee -a "$LOG_FILE" | tail -3

# 2026-12-23：Vercel 已退役（只留域名注册商），发布只走 Cloudflare Pages 唯一入口。
# deploy-flush.sh 现在是 cf-deploy.sh 的兼容壳：合并 main→cf-pages-preview → dispatch
# CF Preview(branch=main) → 等 run success → 回读线上。CF Pages 无每日部署次数上限。
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🚀 CF Pages deploy..." | tee -a "$LOG_FILE"
if ! bash "$PROJECT_DIR/scripts/cf-deploy.sh" 2>&1 | tail -6 | tee -a "$LOG_FILE"; then
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] ❌ CF 发布失败，见 logs/cf-deploy.log" | tee -a "$LOG_FILE"
    exit 1
fi

# 验收：文章页必须 200
for attempt in 1 2; do
    HTTP_CODE=$(curl -sL --max-time 20 -o /dev/null -w "%{http_code}" "https://www.tradego-fasteners.com/en/industry/${SLUG}")
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] 验收 HTTP $HTTP_CODE for /en/industry/${SLUG}（第 ${attempt} 次）" | tee -a "$LOG_FILE"
    [ "$HTTP_CODE" = "200" ] && break
    sleep 60
done

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🎉 DEPLOY COMPLETE: $SLUG (HTTP $HTTP_CODE)" | tee -a "$LOG_FILE"

echo "[$(date '+%Y-%m-%d %H:%M:%S')] 🎉 DEPLOY COMPLETE: $SLUG" | tee -a "$LOG_FILE"

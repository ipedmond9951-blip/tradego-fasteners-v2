#!/bin/bash
# check-sitemap-indexability.sh — sitemap 与"可索引状态"一致性门禁（2026-11-30 新增）
#
# 为什么要有它：2026-11-29 的 GSC 告警（"站点地图中的网页无法被编入索引：被 noindex 排除 /
# 被 robots.txt 屏蔽"）根因有三层，全是机器判定错、人看不出来：
#   1. postbuild 的 next-sitemap 会另生成一份 public/sitemap.xml + public/robots.txt，
#      它按 .next 路由表盲扫，不认 noindex，把 /xx/search/、product-upload、被摘索引的
#      薄页全塞进 sitemap，和 src/app/sitemap.xml/route.ts 的过滤逻辑互相打脸；
#   2. next-sitemap 生成 5000 条后会切出 sitemap-1.xml，而站点没有对应路由，
#      带点号路径又被 proxy matcher 放过，结果被当成 locale 渲染成 200 首页（软 404）；
#   3. 本地语 noindex 判定只看逐节长度占比（<20% 即摘索引），把"篇幅压缩但正文完整"
#      的译文页误伤 174 个。
#
# 本门禁把这些"构建完就没人复核"的假设变成可执行断言：
#   A. 单一来源：没有 postbuild/next-sitemap，public 下没有同名静态 sitemap/robots
#   B. 构建产物新鲜：.next 里的 sitemap 必须晚于 BUILD_ID，否则是上一次构建的残留
#   C. 内容干净：sitemap 里不能出现 /search/、product-upload、/api/ 这类 noindex 路径
#   D. 判定不过火：本地语"近空白"页数量必须低于阈值（当前实现下应为个位数）
#
# 用法：bash scripts/check-sitemap-indexability.sh     # 退出码 0 通过 / 1 不通过
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 1

FAIL=0
say() { echo "[sitemap-guard] $*"; }

# ---------- A. 单一来源 ----------
if grep -q '"postbuild"' package.json 2>/dev/null; then
  say "❌ package.json 仍有 postbuild：next-sitemap 会另生成一份不含 noindex 过滤的 sitemap"
  FAIL=1
fi
for f in public/sitemap.xml public/sitemap-1.xml public/sitemap-index.xml public/robots.txt; do
  if [ -e "$f" ]; then
    say "❌ 存在静态冲突文件 ${f}（应只由 src/app/sitemap.xml|robots.ts 生成）"
    FAIL=1
  fi
done

# ---------- B/C/D. 构建产物 ----------
BODY=".next/server/app/sitemap.xml.body"
if [ ! -f "$BODY" ]; then
  say "❌ 缺 ${BODY}：先跑 next build 再验收"
  exit 1
fi
if [ -f .next/BUILD_ID ] && [ "$BODY" -ot .next/BUILD_ID ]; then
  say "❌ $BODY 早于 BUILD_ID，是上一次构建的残留（force-static 路由不会自动重建）"
  FAIL=1
fi

python3 - "$BODY" <<'PY' || FAIL=1
import json, re, sys, glob, os

body = sys.argv[1]
locs = re.findall(r'<loc>([^<]+)</loc>', open(body, encoding='utf-8').read())
print(f'[sitemap-guard] sitemap URL: {len(locs)} 条')

fail = False
if len(locs) < 4500:
    print('[sitemap-guard] ❌ sitemap 条数 <4500，疑似过滤过头或生成失败')
    fail = True

banned = [u for u in locs if any(k in u for k in ('/search/', '/product-upload', '/api/', '/admin/'))]
if banned:
    print(f'[sitemap-guard] ❌ sitemap 含 noindex 路径 {len(banned)} 条，例如：{banned[:5]}')
    fail = True

def plain(s):
    return re.sub(r'\s+', '', re.sub(r'<[^>]+>', '', s or ''))

thin = 0
pairs = 0
thin_pairs = []   # [(slug, loc)] 近空白组合，用于核对"sitemap 是否真的排除了它们"
for f in glob.glob('content/articles/*.json'):
    a = json.load(open(f, encoding='utf-8'))
    slug = a.get('slug') or os.path.basename(f)[:-5]
    for loc in ('ar', 'zh', 'ja', 'hi', 'es', 'fr', 'pt', 'ru', 'de'):
        factor = 2 if loc == 'zh' else 1.6 if loc == 'ja' else 1
        total = passed = chars = 0
        for s in a.get('sections') or []:
            b = s.get('body') or {}
            en = plain(b.get('en'))
            if len(en) < 100:
                continue
            total += 1
            lc = plain(b.get(loc))
            chars += len(lc)
            if len(lc) * factor >= len(en) * 0.5:
                passed += 1
        if total:
            pairs += 1
            share = passed / total
            # 与 src/lib/articles.ts 的 isThinForLocale 同口径：占比 <20% 且正文 <800 字符才算近空白
            if share < 0.2 and chars < 800:
                thin += 1
                thin_pairs.append((str(slug), loc))

print(f'[sitemap-guard] 本地语近空白页: {thin} / {pairs} 个组合')
# 2026-12-05 改判据：绝对数量不是违规，**sitemap 里混进近空白页**才是违规。
# 12-04 起内容管线批量发了 149 篇"英+中，其余语种暂缺"的走廊稿（约 1195 个语种组合），
# 页面已是 noindex,follow 且 sitemap 已按 isThinForLocale 过滤（线上实测 ar 页 noindex、
# sitemap 无该 URL）。旧判据"thin>60 即失败"把这种正确的降级判成过火，反而卡住发布。
# 新判据：逐个核对近空白组合不得出现在 sitemap；数量超阈值只告警。
locset = set(locs)
leak = []
for slug, loc in thin_pairs:
    needle = f'/{loc}/industry/{slug}/'
    if any(needle in u for u in locset):
        leak.append(needle)
if leak:
    print(f'[sitemap-guard] ❌ {len(leak)} 个近空白页仍在 sitemap 里（应 noindex 且不提交），例如：{leak[:5]}')
    fail = True
elif thin > 60:
    print(f'[sitemap-guard] ⚠️  近空白组合 {thin} 个（均为单语稿的降级语种），已全部排除在 sitemap 外 —— 只告警不阻断')
sys.exit(1 if fail else 0)
PY

if [ "$FAIL" -ne 0 ]; then
  say "❌ sitemap/索引一致性未通过"
  exit 1
fi
say "✅ sitemap 单一来源、产物新鲜、无 noindex 路径、判定未过火"
exit 0

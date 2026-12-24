# TradeGo GEO/SEO 整改 Brief（Gemini 审查 → Antigravity 执行）

> 生成日期：2026-12-22。本文件是给外部 AI（Gemini 任务模式、Antigravity IDE）的唯一交接包：先读这里，再读路径下的原始文件。
> 仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`　线上：`https://www.tradego-fasteners.com`

## 1. 项目是什么

- B2B 外贸紧固件独立站（螺栓、螺母、螺钉、垫圈、锚栓、铆钉、钉、焊丝等），主攻非洲市场（津巴布韦、南非、尼日利亚、赞比亚、刚果金等），也有拉美/欧洲语种页。
- 技术栈：Next.js 16 + React 18 + TailwindCSS + TypeScript，Vercel 托管。
- 内容库：`content/articles/*.json` 共 435 篇文章（10 语种：en/zh/es/fr/pt/ar/ru/ja/de/hi），另有 14 篇已 `indexable:false` 摘索引。
- 路由形态：`/{locale}/industry/{slug}/`、`/{locale}/products/{slug}/`，规范 URL 一律带尾斜杠；英语前缀是 `/en/`（不是根路径）。

## 2. 必读路径（按顺序读）

| 用途 | 路径 |
|---|---|
| 上一轮整改执行报告（含数字、回滚、剩余清单） | `docs/GEO-BATCH-20261220-SPEC-ANCHORS.md` |
| Spam update 核查与 P0–P2 建议 | `docs/SPAM-REMEDIATION-EXEC-20261220.md`、`docs/SPAM-UPDATE-20261220.md` |
| 逐篇 GEO 缺口（`items[].slug/score/gaps`） | `docs/geo-remediation-20261217/readiness-after-deboiler-20261220.json` |
| 90 天 GSC 页面曝光/点击（按 slug 聚合，`pages[slug].i/c`） | `docs/geo-remediation-20261217/pages-90d-20261220.json` |
| 零点击高曝光词 × 落地页 | `docs/geo-remediation-20261217/zero-click-query-pages-20261219.json` |
| 文章 JSON 结构与摘索引逻辑 | `src/lib/articles.ts` |
| 产品事实源（标准号/尺寸/材质/镀层唯一出处） | `src/lib/products.ts`（每条 `specs.standard / size / material / finish`） |
| 产品多语言名称 | `src/lib/productI18n.ts` |
| 文章页渲染 | `src/app/[locale]/industry/[slug]/page.tsx` |
| 产品页渲染 | `src/app/[locale]/products/[slug]/page.tsx` |
| 内容契约口径 | `docs/CONTENT-CONTRACT.md`、`AGENTS.md` |

### 文章 JSON 字段（改内容只能动这些）

```
slug / category / date / updated / readTime / image / imageAlt
title{10语种} / description{10语种} / metaDescription{10语种} / keywords
author / dataSource[{name,url}]
sections[id, heading{10语种}, body{en,zh,…}, table, faqItems[{q{10},a{10}}]]
relatedProducts / relatedArticles / cta / indexable?:boolean / redirectTo?
```

## 3. 当前基线（2026-12-20 闸门实测）

- 435 篇在库；GEO 均分 **94.8**；分布：<50 = 0，50–69 = 6，70–84 = 30，85+ = 399。
- 剩余缺口：`faq` 85 篇（FAQ <3 条）、`std` 40 篇（正文标准锚点 <3）、`entity` 26 篇（正文缺 TradeGo + 首节缺产品名词）、`fresh` 1 篇。
- 90 天 GSC（11-17~12-17）：223 clicks / 32,128 impressions / CTR 0.69% / 平均位置 18.4；sitemap 5,374 URL。
- 上一轮已完成：发布节奏闸门、跨篇套话清理（−35,302 词）、14 篇模板文摘索引、3 篇高曝光零点击页标题/首段重写、218 篇规格锚点、49 篇内链补齐、20 篇定义式首段重写。

## 4. 红线（违反即返工，没有例外）

1. **部署冻结至 2026-12-24 00:00**：本轮只改本地工作区。**禁止** `git commit`、`git push`、跑部署/发版脚本、`vercel` 命令。改动留在工作区即可。
2. **对外不报价、不写计价基准**：不出现单价、按支/按只/按吨计价、价格区间；CTA 口径统一为 WhatsApp +86 159 6340 9951、索要对方 WhatsApp 与现用产品照片。站内 `/api/quote` 自动展示价保留不动。
3. **事实唯一来源**：标准号（DIN/ISO/ASTM/SABS/EN/GB/JIS）、尺寸区间、材质、镀层只能取自 `src/lib/products.ts` 该产品条目；无出处的百分比、增长率、寿命年数、排名、"leading/best/trusted" 一律不写。
4. **禁止制造新套话**：任何一句 ≥60 字符的正文句子不得在 8 篇及以上文章逐字重复（`check-corpus-duplication.py` 硬性判定）；不回填全站通用声明。
5. **改文章前先整目录备份**到 `backups/articles-<日期>-<批次名>/`；改完可回滚。
6. **禁止 `git add -A` / `git add .`**：工作区有他人未提交的在途文件（`docs/content-contract-backlog.md`、`scripts/geo-inject.py`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`），只能按需 `git add` 自己改的文件。
7. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理用途的进程。
8. 站内 URL：`${siteUrl}/${locale}/` 打底，每段带尾斜杠；不得产出双斜杠、裸域、缺 `/en/` 的链接。

## 5. 必跑闸门（改完一批按顺序跑，全部 PASS 才算交付）

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
python3 scripts/check-geo-readiness.py --json   # GEO 分与缺口
python3 scripts/check-corpus-duplication.py     # 跨篇重复句/段/模板文
python3 scripts/check-body-lang.py               # 语种污染（英文混入本地语等）
python3 scripts/check-claims.py                  # 无出处主张/认证词
python3 scripts/check-money-claims.py            # 价格/承诺类禁用词
python3 scripts/check-unsourced-stats.py       # 无出处统计数字
python3 scripts/check-publish-cadence.py         # 单日≤20、连续7天≤60、单篇同时进索引语种≤3
python3 scripts/check-site-urls.py               # 站内 URL 形态
npx tsc --noEmit                                 # 类型必须 RC=0
# 逐篇内容契约：python3 scripts/content_gate.py --slug <slug>
```

## 6. 需要审查的方向（Gemini 出意见时逐条覆盖）

1. **结构化数据**：Article / FAQPage / Product / BreadcrumbList 是否齐全；JSON-LD 字段与正文、标题、图片是否一致；FAQPage 的问答是否与正文 FAQ 同步。
2. **内链**：有无孤儿文章；链入/链出是否均衡；锚文本是否描述性；产品页与行业页互链是否成立。
3. **FAQ**：85 篇 FAQ <3 条的文章里，按 90 天曝光排序优先哪些；问答是否可被 AI 搜索摘取（问题用买家原话、答案先给结论再给依据）。
4. **E-E-A-T**：作者署名、MTC/认证/标准引用、真实工厂照片与图片 alt；缺信源的文章如何补 `dataSource`。
5. **多语言完整性**：各语种正文是否英文兜底；标题/meta 是否本地化；hreflang 与 canonical 是否成对。
6. **技术 SEO**：title/metaDescription 长度与重复；H1/H2 层级；图片 alt 与尺寸；404/重定向；sitemap 与 noindex 一致性；Core Web Vitals 风险点。
7. **内容质量**：模板残留、跨篇重复、薄稿（<300 词）、与主题无关的流程类文章是否该合并或摘索引。
8. **GEO 可摘性**：首段是否 60–80 词给出定义式答案；实体锚点（产品名词 + 标准号 + 地域）；问答覆盖；信源可引用性。

## 7. 意见交付格式（Gemini 输出、Antigravity 照着执行）

每条意见必须包含：

- **优先级**：P0（不修会被 spam 打击/收录失败）/ P1（影响排名与点击率）/ P2（打磨项）
- **现象**：问题是什么，证据来自线上 URL / 本地文件路径 / 闸门输出
- **范围**：具体 slug 或目录，不要写"所有页面"
- **改法**：改哪个文件、字段、组件；事实依据来自哪个产品条目
- **复核**：跑完哪条闸门命令、预期数值
- **不做什么**：涉及红线（报价、冻结、备份）时写明边界

先出意见清单，经人工确认后再由 Antigravity 动手改；Antigravity 只执行清单内条目，不自行扩展范围。

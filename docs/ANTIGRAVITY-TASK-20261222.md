# Antigravity 本地整改执行单（2026-12-22）

> 承接人：本机 Antigravity IDE。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。
> 上游意见：`docs/GEMINI-AUDIT-20261222.md`（Gemini Agent 实抓 5 页出的 10 条）。
> 通用约束、路径清单、JSON 字段结构、闸门命令、8 条红线：先读 `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`，本执行单只补"本地已核验结论 + 落点 + 优先级排序"。

## 0. 开工前硬性状态

- **部署冻结至 2026-12-24 00:00**：只改本地工作区。禁止 `git commit` / `git push` / `vercel` / 任何部署脚本；禁止 `git add -A` / `git add .`（工作区有他人在途文件）。
- 改文章/批量改字段前，先整目录备份到 `backups/articles-20261222-<批次名>/`，保留回滚命令。
- 每批改完按 brief 第 5 节闸门顺序跑齐，全部 PASS、`npx tsc --noEmit` RC=0 才算该批交付；逐篇用 `python3 scripts/content_gate.py --slug <slug>`。
- 事实唯一来源：标准号/尺寸/材质/镀层只取 `src/lib/products.ts` 该产品条目；无出处的百分比、年限、排名、"leading/best" 一律不写。
- 对外不报价、不写计价基准；CTA 联系方式（WhatsApp +86 159 6340 9951）一律不动；`/api/quote` 自动展示价保留。

## 1. 本地已核验结论（主 agent 已在仓库 grep 坐实，可直接采信）

| 条目 | 核验结果 | 代码落点 |
|---|---|---|
| P0-4 幽灵作者 | **属实**：JSON-LD 硬编码 author.name=`Edmond`、url=`/en/about/`；页面正文可见 authors 却是 `['TradeGo Fasteners']`，Edmond 不进正文。且 url 写死英文 about，未按 locale 切换。 | `src/app/[locale]/industry/[slug]/page.tsx:115`（可见作者）、`:399-402`（JSON-LD author） |
| P0-3 年限矛盾 | **属实一半**：`foundingDate: '2022'` 写在 OrganizationSchema 与 AboutPageSchema；文案 "20+ years" 散落在 `src/i18n/en.json`。背景口径：**工厂 2004 投产、外贸主体 2022 注册**——两者都不是错，问题是 Schema 把贸易主体年份当工厂经验年份写进同一描述。改法是在描述里区分 "manufacturing experience since 2004" 与 "registered entity 2022"，不要二选一。 | `src/components/OrganizationSchema.tsx:24`、`src/components/AboutPageSchema.tsx:13/22/41`、`src/i18n/en.json`（experience / subtitle 多处） |
| P1-4 github.io 外链 | **链接存在，但属刻意铺设的站外可引用资产，禁止直接删链**。`src/lib/specSheets.ts` 头注释写明：产品页出站到规格页、反向反链已挂回规格页，供 AI 抓取引用。先核验这些 github.io 页是否仍 200、站内是否已有等价规格内容；只有确认站内有等价页后，才把外链迁回主站子路径。 | `src/lib/specSheets.ts:6`（BASE）、`:10-55`（SHEETS）、`:58-162`（BY_PRODUCT）；设计背景 `docs/OFFSITE-LINK-PIPELINE.md` |
| P0-2 引用源域名 | 域名映射表里确有 `doingbusiness.org` / `worldbank.org`；World Bank Doing Business 报告 2021 已停更，链接应删。错配标准（F1554 锚栓标准挂到屋面钉、ISO 898-1 多版本连引）需逐篇 JSON `dataSource` 核对。 | `src/app/[locale]/industry/[slug]/page.tsx:28-29`；逐篇 `content/articles/*.json` 的 `dataSource[]` |
| P1-1 重定向 | 中间件只补尾斜杠、未去连续双斜杠；裸域/HTTP→www→locale 多跳配置在边缘/Next 重定向里，需读 `proxy.ts` 与 next 配置确认。 | `src/proxy.ts:227-234` |
| P1-1 sitemap | 生成器按 locale + 类型拼 URL，需补 lastmod 与 hreflang xhtml:link 输出。 | `src/app/sitemap.xml/route.ts:50-121` |

## 2. 执行顺序（P0 → P1 → P2，逐条做完跑闸门）

### P0 批次（收录 / 重复 / Schema 失真，优先）

1. **P0-4 作者实体对齐**（先做，改动面小）
   - 让 JSON-LD author 与正文可见作者一致：要么正文作者栏渲染 Edmond（姓名 + 角色 + 更新日期，链接到当前 locale 的 `/about/`），要么 JSON-LD 回到 Organization 名。按 E-E-A-T 倾向保留可见作者栏。
   - `author.url` / `about` 链接按当前 locale 前缀，不再写死 `/en/about/`。
   - 非英语文章首段或结语自然补入 1 次 "TradeGo Fasteners"（对照基线 26 篇缺品牌实体，先处理样本 3 篇，再按 `readiness-after-deboiler-20261220.json` 的 entity 缺口清单扩）。
   - 复核：可见 DOM 作者名出现、author.url 语种一致；正文 ≥1 次品牌名；`check-geo-readiness.py` entity 缺口数下降。

2. **P0-3 Schema 与正文单一数据源**
   - 文章 datePublished / dateModified 直接取 JSON 的 `date` / `updated`，不在 Schema 里另写一套；修正 IBR 那篇日期对不上的问题。
   - 产品页 MOQ：FAQ 文案与 JSON-LD `minimumOrderQuantity` 取同一数据源；若拿不准，先核对 `products.ts` 该条目有无 MOQ 字段，没有就把 Schema 里的 MOQ 字段移除（不要编数字）。
   - Organization：区分工厂制造经验（since 2004）与贸易主体注册年份（2022），文案与 Schema 口径一致；"20+ years" 若指工厂经验，Schema 不要同时标 foundingDate 2022 又写 20+。
   - 复核：5 个代表页 DOM 文本与 JSON-LD 提取值逐字段比对一致；`check-claims.py` / `check-money-claims.py` PASS。

3. **P0-2 引用源去硬编码、去错配**
   - 删掉 Doing Business（停更）链接；按品类绑定对应标准：屋面钉 → SABS 1195；热浸镀锌 → ISO 1461；锚栓 → DIN 529 / ASTM F1554 / SABS 153；螺栓副 → DIN 931/933/934、ISO 4014/4017/4032、ISO 898-1。
   - 逐篇核对 `content/articles/*.json` 的 `dataSource[]`：标准号必须与该篇品类匹配；锚栓标准不得出现在屋面钉/钉类文章；同一标准不要连引 2013/2023/2024 多版本，取该篇实际引用的一版。
   - 复核：抽检 20 篇跨品类文章，无错配标准；引用 URL 实测可访问；`check-unsourced-stats.py` PASS。

4. **P0-1 双斜杠归一**
   - 定位 CTA / 产品链接拼接 helper（grep `products/${` 与 locale 拼接），去除路径连续 `//`；中间件对含 `//` 的路径 308 到单斜杠 canonical。
   - 复核：多语种 HTML 抽查无双斜杠 href；请求 `/{locale}//products/...` 返回 308；`check-site-urls.py` PASS。

### P1 批次（排名 / 点击率 / 性能 / 本地化）

5. **P1-3 Schema 与 OG 本地化透传**：FAQPage 补 `inLanguage`；author.url / worksFor.url 带 locale 前缀；引用标题按语种本地化；`generateMetadata` 补 `og:locale`（10 语种映射）。复核：抽 de/es/fr/ar 各 1 页，inLanguage、og:locale、`<html lang>` 一致；`check-body-lang.py` PASS。
6. **P1-2 图片宽高与 LCP**：图卡组件补 width/height 或 aspect-ratio；首屏主图去 `loading="lazy"`、开 `priority` / `fetchpriority="high"`。复核：源码主图可见高优先级标记；Lighthouse CLS <0.1（环境跑不动 Lighthouse 时至少保证尺寸属性到位）。
7. **P1-1 重定向与 sitemap**：裸域/HTTP 入口合并到 ≤2 跳直达 canonical；sitemap 补真实 lastmod 与 hreflang xhtml:link；核实 en/zh 多出的约 155 个 URL 是否有意单语，无意单语的语种缺口记录在案不擅自删页。复核：`curl -sIL` 入口跳数；sitemap 校验脚本通过。
8. **P1-4 规格表外链与产品内链**（暂缓删链，见 §1）：先备份并核验 github.io 页在线状态；站内等价规格内容补齐后再迁移；产品页固定互链 2–3 篇高相关 industry 指南。复核：`specSheetFor` 映射表维护一致；核心产品页双向内链 ≥2。

### P2 批次（GEO 摘取 / 结构精简）

9. **P2-1 首段定义式 + FAQ + 标题**：IBR 屋面钉首段改为"定义 + 标准号 + 长度/间距选型结论"；按 `readiness-after-deboiler-20261220.json` 的 faq 缺口（85 篇，按 `pages-90d-20261220.json` 曝光排序优先）补买家原话 FAQ，答案先结论后依据；bolts-nuts 标题补规格/标准锚点。不新增价格。复核：`content_gate.py` 逐篇 PASS；FAQ ≥3 条、标准锚点 ≥3。
10. **P2-2 首页实体冗余与体积**：合并 Organization / LocalBusiness 重复描述，工厂地址归入 Organization.location；评估 3 个 8 秒 VideoObject 去留；精简非核心产品网格 SSR 数据。CTA 联系方式不动。复核：首页 JSON-LD 无重复实体描述；HTML/`__next_f` 体积下降。

## 3. 边界与禁止项（复述红线）

- 不新增报价/价格区间/计价单位；不动 WhatsApp 等既有 CTA；`/api/quote` 展示价保留。
- 不批量新增大页面；不删已有 indexable 文章（摘索引决策走既有 `indexable:false` 流程并记录）。
- 不碰 `.env`、数据库、任何 VPS/云主机/独服；不起爬取/发信/代理进程。
- 站内 URL 一律 `/${locale}/` 前缀 + 尾斜杠，不产出双斜杠/裸域/缺 `/en/`。
- 任何 ≥60 字符句子不得在 ≥8 篇逐字重复（`check-corpus-duplication.py` 硬判定）。

## 4. 交付回写

- 每批完成后在 `docs/` 写执行记录：改了哪些 slug/文件、闸门结果数字、回滚命令、未解决项。
- 解冻期内不 commit；最终改动留在工作区，由人工确认后再发版（每日构建上限 1 次）。

# Antigravity 第二批执行单：P1/P2 整改 + P0 遗留存量清理（2026-12-22）

> 承接人：本机 Antigravity IDE。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。
> 上游：`docs/GEMINI-AUDIT-20261222.md`（10 条意见）、`docs/P0-EXEC-20261222.md`（第一批回执与存量清单）。
> 通用约束/路径/JSON 字段/闸门命令/8 条红线：先读 `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`，本单只列第二批范围、落点、复核口径与边界。

## 0. 状态与红线（与第一批一致，没有例外）

- **部署冻结至 2026-12-24 00:00**：只改本地工作区。禁止 `git commit`/`push`/`vercel`/部署脚本；禁止 `git add -A`/`git add .`，只按需 add 自己改的文件。
- 改文章/批量改字段前先整目录备份到 `backups/articles-20261222-batch2/`，保留回滚命令。
- 标准号/尺寸/材质/镀层只取 `src/lib/products.ts` 对应条目；不编无出处数字；不新增报价/计价单位；CTA（WhatsApp +86 159 6340 9951）不动；`/api/quote` 展示价保留。
- `src/lib/specSheets.ts` 的 github.io 规格页是站外可引用资产，**不删链、不迁移**（第一批已核验 11/11 在线 200）。
- 站内 URL 一律 `/${locale}/` 前缀 + 尾斜杠；不产双斜杠/裸域/缺语种前缀。
- ≥60 字符句子不得在 ≥8 篇逐字重复（`check-corpus-duplication.py` 硬判定）。

## 1. 本批范围（P1 四项 + P2 两项 + P0 遗留存量）

### P1-1 入口重定向跳数与 sitemap 关联标记（需代码核验）
- **现象基线**：`http://tradego-fasteners.com/` 4 跳 308（http→https→www→/en→/en/），根域 https 也 2 跳；sitemap 5,374 URL 无 `xhtml:link`，lastmod 仅 2,981 条（其中 2,219 同 2026-11-26）。
- **落点**：`next.config.ts`（`redirects()`、`trailingSlash`、Edge redirects）、`src/proxy.ts`、`src/app/sitemap.xml/route.ts`。
- **改法**：
  1. 裸域/HTTP 入口合并到 ≤2 跳直达 `https://www.tradego-fasteners.com/en/`；能在边缘一条规则合并的就不要多层 Next redirect。
  2. sitemap 按真实修改时间补全 lastmod；为多语种页面输出 hreflang `xhtml:link` 关联组（与页面 `<link rel="alternate" hreflang>` 一致）；单语种独占页（steel-prices、ports 等约 155 个）维持现状，不要伪造其他语种 alternate。
- **复核**：`curl -sIL` 入口跳数 ≤2；sitemap 抽样多语种页含 xhtml:link；`check-site-urls.py` RC=0。

### P1-2 图片宽高与首屏 LCP（需代码核验）
- **现象基线**：首页 93 张 img 中 85 张缺 width/height；bolts-nuts 产品页 9 张中 7 张缺尺寸；5 页首屏主图无 `fetchpriority="high"`；首页 `__next_f` 约 122.6 KB。
- **落点**：`ProductCardClient.tsx`、`HeroSection.tsx`、`ProductGrid.tsx`、`AboutSection.tsx` 及文章/产品图组件；`next/image` 的 fill vs 固定尺寸写法。
- **改法**：主图/缩略图显式 width/height 或固定 aspect-ratio 防 CLS；首屏主图去 `loading="lazy"`、开 `priority`/`fetchpriority="high"`；非首屏保持懒加载。不要为凑尺寸拉伸图片比例。
- **复核**：源码首屏主图可见高优先级标记；图卡均有尺寸或 aspect-ratio；`tsc --noEmit` RC=0。环境跑不动 Lighthouse 时，至少保证尺寸属性到位并记录。

### P1-3 非英语 Schema 与 Open Graph 本地化
- **现象基线**：德语样本 FAQPage 缺 `inLanguage: "de"`；`author.worksFor.url` 为无语种根域；引用标题残留英文 "Fastener Standards"；除首页外其余页缺 `og:locale`。
- **落点**：文章页 `src/app/[locale]/industry/[slug]/page.tsx`、产品页 `src/app/[locale]/products/[slug]/page.tsx`、`src/app/[locale]/layout.tsx:86`（locale→og:locale 映射已存在，确认文章/产品 metadata 透传 `openGraph.locale`）、各 Schema 组件。
- **改法**：FAQPage 补 `inLanguage`；author.url / worksFor.url 带当前 locale 前缀；引用标题按语种本地化（无对应译文时回退英文标题但不要错挂别的语种）；文章/产品页 metadata 补 `og:locale`。
- **复核**：抽 `/de/`、`/es/`、`/fr/`、`/ar/` 各 1 页，inLanguage、og:locale、`<html lang>` 三者一致；`check-body-lang.py` RC=0。

### P1-4 产品页规格外链与双向内链（外链暂缓迁移）
- **现状**：11 个 github.io 规格页第一批已核验 200，保留。本批只做站内侧：每个核心产品页固定互链 2–3 篇高相关 industry 技术指南，形成双向内链；锚文本描述性（不堆关键词）。
- **落点**：产品页 `relatedArticles`/`relatedProducts` 组装逻辑、`products.ts` 关联字段。
- **复核**：核心产品页双向内链 ≥2；`check-site-urls.py` 无畸形链接。github.io 外链迁移留待人工确认站内等价内容齐备后再做。

### P2-1 首段定义式、FAQ 与标题点击率
- **现象基线**：IBR 屋面钉首段以宏观趋势起笔，未直给定义与长度/间距结论；全站 85 篇 FAQ <3 条、40 篇标准锚点 <3、21 篇 entity 缺口（首节前 110 词未命中产品词正则）。
- **优先级**：按 `docs/geo-remediation-20261217/pages-90d-20261220.json` 曝光从高到低排，先改有流量的页；不要一次铺 435 篇。
- **改法**：
  1. 首段 60–80 词给出"产品定义 + 标准号 + 选型结论"，并让产品名词（含 nail/wire/rod 等正则未覆盖词）出现在首节。
  2. FAQ 用买家原话提问，答案首句先给数字/结论再给依据；不足 3 条的按品类补。
  3. `<title>` 在不新增价格前提下补规格/标准锚点，控制在显示宽度内。
- **事实约束**：标准号/尺寸只取自 `products.ts`；补的 FAQ 不得引入无出处百分比、寿命年数、排名、"leading/best/trusted"。
- **复核**：`content_gate.py --slug <slug>` 逐篇 BLOCK=0；`check-geo-readiness.py` 的 faq/std/entity 缺口数下降；`check-claims.py`/`check-unsourced-stats.py` RC=0。

### P2-2 首页实体冗余与 HTML 体积（需代码核验）
- **现象基线**：首页 11 块 JSON-LD，Organization 与 LocalBusiness 描述完全重复；111 个 H3、286 条内链、约 6,846 词；3 个 8 秒 VideoObject（PT8S）。
- **落点**：`src/components/OrganizationSchema.tsx`、`LocalBusinessSchema.tsx`、`HomeVideoSchema.tsx`、`src/app/[locale]/page.tsx`。
- **改法**：合并重复实体描述，工厂地址归入 `Organization.location`，LocalBusiness 只保留差异化字段；评估 8 秒 VideoObject 富结果去留（无有效视频内容则摘出 VideoObject）；精简非核心产品网格 SSR 数据体积。CTA 联系方式不动。
- **复核**：复抓首页 JSON-LD 无重复实体描述；HTML/`__next_f` 体积下降；`tsc` RC=0。

## 2. P0 遗留存量小问题（第一批 §6.4 登记，本批顺手清）

1. `src/app/[locale]/products/[slug]/page.tsx:50-52` title filler 的 `Factory Direct` / `工場直送` / `Direkt ab Werk` 等直供主张：替换为中性合规补位词（如 Wholesale / Supplier / 供应商），不宣称工厂身份；10 语种同步。
2. `set-anchors-buying-guide.json` 残留 1 条 `DIN 933 Hexagon Head Bolt Standard`：锚栓篇不得挂螺栓标准，按品类移除或改绑锚栓标准（依据 `products.ts`）。
3. `coil-nails-buying-guide.json` 3 条重复表述的 `ISO 1461`：去重为 1 条。
4. 非螺母类技术文里残留的 `afdb.org`（African Development Bank Infrastructure Data）：与品类无关的逐条移除；保留与否看该篇是否真引用其基建数据。
5. 21 篇 `entity` 缺口（首节缺产品词）并入 P2-1 首段处理，不要只补品牌词。

## 3. 不在本批范围（明确不做）

- **SABS/SANS 1195 错配标准号（待人工核定，见任务 #40）**：本轮只产出影响面明细（哪些 products.ts 条目、哪些文章 JSON、哪些页面组件命中）与候选标准映射建议（EN 10230-1 / ASTM F1667 / ISO 1052 等），写进批次报告；**不要改 `products.ts` 的标准承诺，不要批量回写文章标准号**，等负责人确认映射。
- 不新增大批量页面；不摘索引既有文章（摘索引走既有 `indexable:false` 流程并记录）。
- P0 已完成项不返工；解冻发版后的线上 308/DOM 验收属任务 #41，本批本地完成即可。

## 4. 交付回写

- 批次报告写到 `docs/BATCH2-EXEC-20261222.md`：改了哪些文件/slug、每项闸门结果数字、备份目录与回滚命令、SABS 1195 影响面与候选映射、仍存疑需人工核验点。
- 闸门顺序同 brief §5：geo-readiness、corpus-duplication、body-lang、claims、money-claims、unsourced-stats、publish-cadence、site-urls，最后 `npx tsc --noEmit` RC=0。

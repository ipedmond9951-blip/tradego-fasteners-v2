# 第三批整改执行单（冻结期本地收尾硬化，2026-12-22）

> 前置：第一批 P0 见 `docs/P0-EXEC-20261222.md`，第二批 P1/P2 见 `docs/BATCH2-EXEC-20261222.md`（含主 Agent 独立复核记录 §6）。两份报告的闸门数字、回滚命令、存疑项先读。
> 通用约束、必读路径、JSON 字段、8 条红线、闸门命令以 `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md` 为准；问题原文对照 `docs/GEMINI-AUDIT-20261222.md`。
> 本批仍是**冻结期本地改动**，不上线、不发版。

## 0. 本批定位

第一、二批已覆盖 P0 全部、P1 全部、P2 主体。本批只做**第二批未扫干净的技术残留 + 少量低风险存量缺口**，范围克制；不铺全站、不批量灌 FAQ。

## 1. 执行项

### B3-1 图片 `fill` 残留全量排查与去 `fill`（对应 P1-2 收尾）
第二批已改产品卡/网格/关于/详情主图，但列表缩略图仍有 `fill`。本地已定位 4 处：
- `src/app/[locale]/markets/[market]/page.tsx:280`
- `src/app/[locale]/industry/category/[category]/page.tsx:298`
- `src/app/[locale]/industry/page.tsx:137`
- `src/app/[locale]/standards/[std]/page.tsx:366`

要求：
- 逐个核查 `src/` 下所有 `next/image` 的 `<Image>`：凡用 `fill` 的卡片缩略图，参照第二批 `ProductCardClient.tsx` 的写法，去掉 `fill`，补显式 `width`/`height`（缩略图建议 600×450 或与现容器比例一致）+ `className="w-full h-full object-cover"` + `loading="lazy"`；保留现有 `sizes`。
- `VideoSection.tsx:265`、`SearchResults.tsx:53`、`LatestArticles.tsx:43`、`Header.tsx:43`、`HeroSection.tsx:91`、`products/[slug]/page.tsx:289`、`zimbabwe-fasteners-wholesale/page.tsx:116` 逐个确认：若已是显式宽高则不动；若仍是 `fill` 且父容器无固定比例，一并按上法处理；logo 类固定尺寸不动。
- 注意：SVG 的 `fill="none/currentColor"` 不是 Image 的 `fill` prop，不要误改。
- 目标：消除因缺宽高导致的 CLS 风险；不得删图、不得改图片 URL。

### B3-2 `fresh` 缺口 1 篇（口径内修正，不造假日期）
- slug：`zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`（当前 score 92，JSON `date=2026-06-19`，`updated` 缺）。
- 先读 `src/lib/freshness.ts` 与 `content/freshness.json` 该 slug 记录，搞清 `fresh` 缺口是 `published` 过旧还是 `modified` 缺失；新鲜度口径是 `modified = max(git 最后提交, JSON updated)`。
- 仅在**内容确实近期复核过**的前提下，按口径补 `updated`/`modified`；若内容本身就是旧稿、无依据刷新，**不得把 date 改新**，把原因写进报告存疑项。不编无出处数字。

### B3-3 `std` 缺口：只补能对照 `products.ts` 的品类（对应 P2-1 收尾）
- 当前 `std` 缺口 34 篇（清单取自 `check-geo-readiness.py --json` 的 `gaps`）。
- 逐篇判断：正文主题能在 `src/lib/products.ts` 找到对应紧固件品类的，才按该条目 `specs.standard` 补真实标准锚点（标准号/尺寸/材质/镀层只取 products.ts，不得新造）。
- **管理/流程/审计/物流/清关类**（如库存盘点、退货授权、供应商审计、装箱单差异、文档留存等）没有对应紧固件产品条目，**不硬编标准号**，把这些 slug 单列进报告「不处理理由」。
- 每补一条标准锚点必须可回溯到 products.ts 某条目；跨篇 ≥60 字符句子不得重复（`check-corpus-duplication.py` 硬判）。

### B3-4 第二批回归确认（不一定要改代码）
- 双斜杠折叠：复核 `src/proxy.ts` 308 与 CTA/Share/redirect 路径拼接，确认 10 语种无 `//`、无裸域、无缺语种前缀（`check-site-urls.py` 必须 0 畸形）。
- `og:locale`：本地核查 11 个定义 `openGraph` 的页面均已透传 locale；本批确认无回归即可，缺哪个补哪个。
- 复核第一批 P0-1/P0-3/P0-4、第二批 P1-3 的关键落点没有被本批改动带坏。

### B3-5 SABS/SANS 1195 与首页 ISO 1052：只读核查，不改承诺
- 继续按第二批报告 §4 的影响面清单做只读核查；**不改 `products.ts` 标准承诺、不批量回写文章标准号**。
- 若能从公开标准目录核实到屋面钉/紧固件对应的正确 SANS/EN/ASTM 编号，把候选映射与出处写进报告；核实不到就维持「待业务/技术拍板」结论（任务 #40）。

## 2. 明确不做（边界）

1. **不批量自动补 80 篇 FAQ**：FAQ 属任务 #36，需按 90 天曝光人工撰写买家原话问答，本批不生成套话 FAQ、不凑条数。
2. **跳过 `link` 缺口 1 篇**：即 `drc-kolwezi-fastener-stockist-network-2026`，是他人在途排队文，本批不碰。
3. **在途三文件禁止修改**：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`（红线 §6）。
4. 冻结期：禁止 `git commit`/`git push`/`vercel`/部署脚本；禁止 `git add -A` 或 `git add .`，只按需 add 自己改的文件。
5. 不报价、不写计价基准；CTA（WhatsApp +86 159 6340 9951）不动；`/api/quote` 展示价保留。
6. `src/lib/specSheets.ts` 的 github.io 规格页是站外反链资产，**不删链、不迁移**。
7. 不碰 `.env`、数据库、任何 VPS/云主机；不新增发信/爬取/代理进程。
8. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠。

## 3. 备份与闸门

- 改文章 JSON 前，整目录备份到 `backups/articles-20261222-batch3/`，报告里写回滚命令：
  ```bash
  rm -rf content/articles && cp -R backups/articles-20261222-batch3 content/articles
  ```
- 改完按 brief §5 顺序跑全套闸门：`check-geo-readiness.py --json`、`check-corpus-duplication.py`、`check-body-lang.py`、`check-claims.py`、`check-money-claims.py`、`check-unsourced-stats.py`、`check-publish-cadence.py`、`check-site-urls.py`，最后 `npx tsc --noEmit` 必须 **RC=0**；改动文章逐篇过 `content_gate.py --slug <slug>`，BLOCK=0。

## 4. 报告落点

写入 `docs/BATCH3-EXEC-20261222.md`，含：
- 每一项改动的文件路径与 slug；B3-3 分「已补标准锚点（附 products.ts 条目）」与「不处理（附理由）」两栏；
- 全套闸门实测数字（均分/分布/缺口计数/RC）；
- 备份目录与回滚命令；
- B3-2 fresh 篇的处理结论（补了 updated 还是保留旧稿及原因）；
- SABS/ISO 1052 只读核查结论与候选映射；
- 仍存疑需人工核验的点。

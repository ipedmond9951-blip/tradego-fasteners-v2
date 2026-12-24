# 第四批整改执行单（冻结期本地收尾，2026-12-22）

> 前置：P0 见 `docs/P0-EXEC-20261222.md`，第二批见 `docs/BATCH2-EXEC-20261222.md`，第三批见 `docs/BATCH3-EXEC-20261222.md`（均含主 Agent 复核记录）。
> 通用约束、必读路径、JSON 字段、8 条红线、闸门命令以 `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md` 为准。
> 本批仍是**冻结期本地改动**，不上线、不发版。

## 0. 当前基线（2026-12-22 闸门实测）

435 篇在库，GEO 均分 95.8；`<50`=0、`50-69`=0、`70-84`=18、`85+`=417。剩余缺口：`std 22`、`faq 80`、`link 1`、`fresh 1`、`entity 0`。

## 1. 执行项

### D1 高曝光 FAQ 子集补写（15 篇，其余 65 篇低曝光不动）
仅对下列 90 天有曝光（≥10 次展示或有点击）的 15 篇，逐篇基于**正文已有内容**补到 ≥3 条买家原话 FAQ：

1. `africa-origin-rules-antidumping-fastener-import-2026`
2. `reach-rohs-compliance-fastener-coating-2026`
3. `slip-critical-vs-bearing-bolted-connection-africa-2026`
4. `container-loading-lashing-fastener-cargo-2026`
5. `corridor-document-retention-audit-2026`
6. `cold-heading-vs-hot-forging-large-fastener-2026`
7. `anchor-in-cracked-concrete-selection-africa-2026`
8. `head-mark-grade-identification-fastener-2026`
9. `inventory-count-accuracy-fastener-warehouse-corridor-2026`
10. `high-strength-bolt-connection-set-incoming-verification-2026`
11. `weight-tolerance-fastener-shipment-shortage-2026`
12. `gs1-labeling-barcode-fastener-shipments-2026`
13. `foreign-currency-shortage-procurement-rhythm-zimbabwe-2026`
14. `fastener-failure-analysis-fracture-surface-liability-2026`
15. `coating-system-selection-dacromet-zinc-flake-hot-dip-2026`

要求：
- 问题用买家口吻（选型、合规、验收、运输、成本疑虑类），答案**先给结论再给依据**；答案只能复述正文或 `products.ts` 已有事实，不新增无出处的百分比/寿命/排名/认证词。
- 标准号/尺寸/材质/镀层只取 `src/lib/products.ts` 对应条目；流程/政策类文章不硬挂紧固件标准。
- 每篇 FAQ 表述独立，任何 ≥60 字符句子不得在 8 篇及以上逐字重复（`check-corpus-duplication.py` 硬判）；不得回填全站通用套话。
- FAQ 写进文章 JSON 的对应 `faqItems` 结构（参照既有篇目字段：`q{10语种}` / `a{10语种}`），多语种不得英文兜底。
- **其余 65 篇低曝光/零曝光 FAQ 本批不动**（属任务 #36 人工撰写队列）。

### D2 `std` 22 篇复核归类
- 逐篇再核对第三批 §3「不处理」清单：若某篇其实能在 `products.ts` 找到对应紧固件品类，按该条目 `specs.standard` 补真实标准锚点；确无对应条目的维持不处理，并在报告里更新/确认理由。
- 无出处标准号一律不写。

### D3 SABS/SANS 1195 与首页 ISO 1052 替换审阅草案（只读，不改事实源）
- 产出 `docs/SABS-REPLACEMENT-DRAFT-20261222.md`，供业务/技术负责人拍板，**本批不落地替换**：
  - 逐条列出 6 个屋面钉条目（`ibr-nails`、`roofing-top-nails`、`umbrella-head-roofing-nails-hdg`、`ring-shank-roofing-nails`、`stainless-steel-roofing-nails`、`roofing-nails-pvc-washer`）现用错配标准、候选标准与依据；
  - 候选范围：`SANS 820`（低碳钢丝钉）、`SANS 1273`（屋面/墙面覆盖板紧固件）、`SANS 10237`（自承式金属围护系统）、`EN 10230-1`、`ASTM F1667`、`ISO 1461`（镀锌）；注明各候选适用边界与待核出处；
  - 首页 `src/app/[locale]/page.tsx:273` 已废止的 `ISO 1052` 单列处置建议；
  - 附影响面清单（products.ts 条目、src 文件数、文章篇数/处数，沿用第三批 §4 盘点口径）。
- **不改 `products.ts`、不批量回写文章标准号、不删不迁 github.io 外链。**

### D4 技术 SEO 收尾排查（只修有明确证据的问题）
- `title` / `metaDescription` 长度与跨页重复；H1 唯一性与标题层级跳级；图片空 `alt`（装饰图 aria-hidden 除外）；孤儿文章与失效内链；`robots.txt` / sitemap / `indexable:false` / canonical 一致性。
- 发现问题先在报告里列证据（文件:行号 / slug），能安全本地修的再修；判定不了的（需线上或业务确认）单列存疑，不强行改。

**主 Agent 只读预体检结论（2026-12-22，435 篇文章英文层）**：
- 跨篇重复英文 title：**0 组**；title 过短(<30)：0；meta 过短(<70)/过长(>170)：0；meta 中位长度 146 字符。
- 缺 `imageAlt`：**0 篇**。
- 待修小项：`drc-diamond-mining-fasteners` title 70 字符（>65），适当压缩到 ≤60，关键词不丢。
- 页面层 H1 唯一性/层级、空 alt（组件侧）、孤儿链与 404、robots/sitemap/noindex 一致性，需在运行页面/组件层核查，JSON 静态扫不全。

## 2. 明确不做（边界）

1. 不批量自动补剩余 65 篇低曝光 FAQ；`link` 缺口 `drc-kolwezi-fastener-stockist-network-2026`（在途排队文）跳过；`fresh` 缺口 1 篇无依据不造假日期。
2. 在途三文件禁止修改：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`。
3. 冻结期：禁止 `git commit`/`git push`/`vercel`/部署脚本；禁止 `git add -A` 或 `git add .`，只按需 add 自己改的文件。
4. 不报价、不写计价基准；CTA（WhatsApp +86 159 6340 9951）不动；`/api/quote` 展示价保留。
5. `specSheets.ts` 的 github.io 反链不删不迁；不碰 `.env`、数据库、任何 VPS/云主机；不新增发信/爬取/代理进程。
6. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠，无双斜杠/裸域/缺语种前缀。

## 3. 备份与闸门

- 改文章 JSON 前整目录备份到 `backups/articles-20261222-batch4/`，报告写回滚命令：
  ```bash
  rm -rf content/articles && cp -R backups/articles-20261222-batch4 content/articles
  ```
- 改完按 brief §5 跑全套闸门：`check-geo-readiness.py --json`、`check-corpus-duplication.py`、`check-body-lang.py`、`check-claims.py`、`check-money-claims.py`、`check-unsourced-stats.py`、`check-publish-cadence.py`、`check-site-urls.py`，最后 `npx tsc --noEmit` 必须 **RC=0**；改动文章逐篇过 `content_gate.py --slug`，BLOCK=0。

## 4. 报告落点

写入 `docs/BATCH4-EXEC-20261222.md`：改动文件与 slug；D1 15 篇 FAQ 结果；D2 归类两栏（已补/不处理及理由）；D3 草案文档指引；D4 排查发现与已修/存疑；全套闸门数字；备份与回滚；仍存疑项。

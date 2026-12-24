# 第六批整改执行单（冻结期本地收尾，2026-12-22）

> 前置：第五批见 `docs/BATCH5-EXEC-20261222.md`（含 §6 主 Agent 复核）；通用约束、字段、8 条红线、闸门命令以 `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md` 为准。
> 仍处部署冻结期（至 2026-12-24 00:00）：只改本地，不 commit/push/vercel/部署。缺口以当日 live 闸门实跑为准。

## 0. 当前 live 基线（2026-12-22 实测）

435 篇，均分 98.1；`<50=0 / 50–69=0 / 70–84=18 / 85+=417`；剩余缺口 `std 20 / link 1 / fresh 1 / entity 0`。清单：`docs/geo-remediation-20261222/gap-std-live5.json`、`gap-link-live5.json`、`gap-fresh-live5.json`。

## 1. 执行项

### F1 复核并清理「已确证错误 / 已撤销」的标准引用（事实源 + 首页）

**前置复核（必须先做，证据入报告；复核存疑则保留现状、列人工，不得擅删）：**
- 联网核验 `SABS 1195` / `SANS 1195` 的现行官方标题与范围。第四批线索：该号对应 Busbars（铜/铝母线），与紧固件无关；需再次取公开目录/官方出处确认，记录可引用链接。
- 联网核验 `ISO 1052:1982` 状态（线索：ISO 目录标 withdrawn，范围为一般工程用钢热轧板/棒材，非屋面钉产品标准），记录 ISO 官方链接。

**两项前提都获公开可引用证据确证后，才做清理：**
- 首页 `src/app/[locale]/page.tsx`：
  - `:274` 移除 `ISO 1052`（已撤销、范围不符）。
  - `:158` / `:172` / `:265` 处的 `SABS 1195` 文案按复核结论处置：错挂母线标准的表述删除或改为不含错误标准号的中性描述；**不得填入未受控确证的候选号**。
- `src/lib/products.ts` 中 8 个条目（`ibr-nails`、`anchor-bolts`、`coach-screws`、`roofing-top-nails`、`umbrella-head-roofing-nails-hdg`、`ring-shank-roofing-nails`、`stainless-steel-roofing-nails`、`roofing-nails-pvc-washer`）：
  - 从 `specs.standard` / `features` / `faq` 中移除错挂的 `SABS 1195` / `SANS 1195`。
  - **保留**各条目原本确证的标准（如 anchor-bolts 的 `DIN 529 / ASTM F1554 / SABS 153`、coach-screws 的 `DIN 571 / LS 1993`、roofing-top-nails 已有的 `EN 10230-1` 等），这些不删。
  - 移除后该字段若无其他确证标准，留空或仅写已确证项；**严禁补入 SANS 820/1273、ASTM F1667 等尚未取得受控正文逐型确证的候选号**。
  - 每条改动在报告里列出：条目 slug、字段、改前 → 改后。

### F2 六个屋面钉 SKU 候选标准决策表（只出建议，不回写新号）

在 `docs/SABS-REPLACEMENT-DRAFT-20261222.md` 基础上，逐 SKU 列：现用错配号 / 可确证候选 / 缺受控正文的待核项 / 建议处置（保留中性描述 or 待受控目录核定后再挂）。`products.ts` 与文章标准号本批不据此回写新号。

### F3 `std` 20 篇收口（清单 `gap-std-live5.json`）

- std 闸门口径：正文英文出现 ≥3 个标准锚点（ISO/ASTM/DIN/EN/ANSI/ASME/GB/SABS/JIS）。
- 逐篇核对主题与 `products.ts`：该文确有对应紧固件品类、且产品条目 `specs.standard` 有真实标准号的，可在正文自然引用对应锚点；流程、仓储、物流、清关、政策、售后、管理类无单一产品规格对应的，**不硬凑标准号**，在报告列豁免理由。
- 不得写入 products.ts 之外的标准号，不得造版本/条款。

### F4 文章 1195 引用分类盘点（不盲改）

- 扫描 `content/articles/*.json` 全部 `1195` 命中（约 602 处 / 155 篇），分三类：① 关联具体产品条目的事实引用；② 泛化营销/历史文案；③ 政策/对比语境引用。
- 出回写计划清单（按类 + slug + 处数 + 建议动作）。本批**仅对与 F1 已清理产品条目直接对应、且明确错挂 1195 的文章表述做同步清理**；泛化/历史/对比类保留，列入下一批事实源定稿后统一处理。每篇改动逐条记录。

### F5 明确跳过（不要动）

- `link`：`drc-kolwezi-fastener-stockist-network-2026`（在途排队文，禁止修改）。
- `fresh`：`zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`（无近期复核依据，不造假日期）。

### F6 解冻后线上验收清单（本地备料，不发生产请求）

- 整理 `docs/ACCEPTANCE-CHECKLIST-20261222.md`：双斜杠 308 抽查、5 个代表页 DOM/Schema 与 JSON-LD 一致性、27 条跨语种 canonical 复核、渲染 alt/404/robots/sitemap 核对项；写明每条的本地检查命令或线上只读 curl 方法。**本批不执行线上核验、不触生产写接口。**

## 2. 边界红线（违反即返工，没有例外）

1. 冻结至 2026-12-24 00:00：禁止 `git commit` / `git push` / `vercel` / 部署脚本；禁止 `git add -A` / `git add .`，只按需 add 自己改的文件；不跑 `content_contract.py --write-baseline`。
2. 对外不报价、不写计价基准（单价、按支/只/吨、价格区间、MOQ 数字）；CTA 统一 WhatsApp +86 159 6340 9951；`/api/quote` 展示价保留。
3. 标准号/尺寸/材质/镀层只取 `src/lib/products.ts` 已确证条目；无出处统计、寿命、排名、"leading/best/trusted" 不写。
4. 不制造新套话；≥60 字符句子不得在 8 篇及以上逐字重复。
5. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
6. 站内 URL `/{locale}/` 前缀 + 尾斜杠；无双斜杠、裸域、缺语种前缀。
7. `specSheets.ts` 的 github.io 反链不删不迁。
8. 禁止修改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`。

## 3. 备份与闸门

- 改文章 JSON 前整目录备份到 `backups/articles-20261222-batch6/`；改 `src/lib/products.ts` 与首页前，先复制到 `backups/override-20261222-batch6/`。
- 报告写回滚命令。
- 改完按 brief §5 跑全套闸门：`check-geo-readiness.py --json`、`check-corpus-duplication.py`、`check-body-lang.py`、`check-claims.py`、`check-money-claims.py`、`check-unsourced-stats.py`、`check-publish-cadence.py`、`check-site-urls.py`、`npx tsc --noEmit`（RC=0）；改动文章逐篇 `content_gate.py --slug`，BLOCK=0。

## 4. 报告落点

写入 `docs/BATCH6-EXEC-20261222.md`：F1 复核证据链接与结论、products.ts/首页逐条 diff；F2 决策表；F3 两栏（已补 / 豁免及理由）；F4 分类盘点与已改/留存清单；F5 跳过记录；F6 验收清单指引；全套闸门真实 RC 与数字；备份与回滚；仍待人工拍板项。**严禁谎报通过**，卡住写清证据与已尝试步骤。

# 第五批整改执行单（冻结期本地收尾，2026-12-22）

> 前置：第四批见 `docs/BATCH4-EXEC-20261222.md`（含主 Agent 复核记录 §5）；通用约束、必读路径、JSON 字段、8 条红线、闸门命令以 `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md` 为准。
> 本批仍是**冻结期本地改动**，不上线、不发版。缺口清单一律以**当日 live 闸门** `python3 scripts/check-geo-readiness.py --json` 为准，不引用 20261220 旧快照。

## 0. 当前 live 基线（2026-12-22 实跑）

435 篇在库，GEO 均分 96.3；`<50=0 / 50-69=0 / 70-84=18 / 85+=417`。剩余缺口：`std 20`、`faq 65`、`link 1`、`fresh 1`、`entity 0`。
清单落盘：`docs/geo-remediation-20261222/gap-faq-live.json`、`gap-std-live.json`、`gap-link-live.json`、`gap-fresh-live.json`。

## 1. 执行项

### E1 FAQ 65 篇补写（清单 `gap-faq-live.json`）

逐篇基于**该篇正文已有内容**提炼买家口吻问答，补到 ≥3 条：

- 问题覆盖选型、合规、验收、运输、质量、采购疑虑类；答案先结论后依据。
- 只能复述正文或 `products.ts` 已有事实；不新增无出处的百分比、寿命、排名、认证词、价格/计价基准、MOQ。
- 写进文章 JSON 既有 `faqItems` 结构（`q{10语种}` / `a{10语种}`，嵌套对象，参照既有篇目）。
- **10 语种不得英文兜底**：翻译通道不可用时，缺的语种如实留空并在报告标注该篇缺哪些语种；**严禁把英文原文复制进非英语字段充当译文**。
- 任何 ≥60 字符句子不得在 8 篇及以上逐字重复（`check-corpus-duplication.py` 硬判）；不回填全站通用套话。
- 正文 <200 词或不足以支撑 3 条独立问答的篇目，宁缺毋滥：能补几条补几条并在报告列存疑，不硬凑、不编造。

### E2 `std` 20 篇复核归类（清单 `gap-std-live.json`）

- 逐篇再核对 `products.ts` 是否存在对应紧固件品类；确有对应条目的，按该条目 `specs.standard` 补真实标准锚点。
- 流程/管理/物流/清关/政策/售后类、无单一产品规格对应的，**维持不挂标准号**，报告里更新/确认理由。无出处标准号一律不写。

### E3 SABS/SANS 1195 与 ISO 1052 候选核验（仍不改事实源）

- 在第四批草案 `docs/SABS-REPLACEMENT-DRAFT-20261222.md` 基础上，联网核验候选标准（SANS 820 / SANS 1273 / SANS 10237 / EN 10230-1 / ASTM F1667 / ISO 1461）的现行标题、范围与适用边界，补公开可引用出处；标注哪些仍缺 SABS 受控正文、不能宣布等同替代。
- **本批不改 `products.ts`、不批量回写文章标准号、不删不迁 github.io 外链。** 最终标准映射交主 Agent/负责人复核后再落地。

### E4 明确跳过项（不要动）

- `link` 缺口：`drc-kolwezi-fastener-stockist-network-2026`（在途排队文，禁止修改）。
- `fresh` 缺口：`zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`；无近期技术复核依据，不造假日期，保留旧稿。
- 在途三文件禁止修改：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、上述 drc-kolwezi 文章 JSON。

### E5 技术 SEO 收尾（只修有明确证据、安全可改的）

- 孤儿文章中存在**同主题、products.ts 有记录**的安全内链候选时才补；无安全候选的列人工确认项，不硬挂。
- 复扫正文产品/文章 href 失效目标；URL 一律 `/{locale}/` 前缀 + 尾斜杠，无双斜杠/裸域/缺语种前缀。
- 页面级 H1/渲染后 alt/404/线上 robots 行为无法静态证实的，列解冻后线上核验，不强行改。

## 2. 边界红线（违反即返工，没有例外）

1. 冻结至 2026-12-24 00:00：禁止 `git commit` / `git push` / `vercel` / 部署脚本；禁止 `git add -A` / `git add .`，只按需 add 自己改的文件；不跑 `content_contract.py --write-baseline`。
2. 对外不报价、不写计价基准（含按支/按只/按吨、价格区间、MOQ 数字）；CTA 统一 WhatsApp +86 159 6340 9951，不动；`/api/quote` 展示价保留。
3. 标准号/尺寸/材质/镀层只取 `src/lib/products.ts`；无出处统计、寿命、排名、"leading/best/trusted" 不写。
4. 不制造新套话；不回填全站通用声明。
5. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理用途进程。
6. `specSheets.ts` 的 github.io 反链不删不迁。

## 3. 备份与闸门

- 改文章 JSON 前整目录备份到 `backups/articles-20261222-batch5/`，报告写回滚命令：
  ```bash
  rm -rf content/articles && cp -R backups/articles-20261222-batch5 content/articles
  ```
- 改完按 brief §5 跑全套闸门：`check-geo-readiness.py --json`、`check-corpus-duplication.py`、`check-body-lang.py`、`check-claims.py`、`check-money-claims.py`、`check-unsourced-stats.py`、`check-publish-cadence.py`、`check-site-urls.py`，最后 `npx tsc --noEmit` 必须 **RC=0**；改动文章逐篇 `content_gate.py --slug`，BLOCK=0。

## 4. 报告落点

写入 `docs/BATCH5-EXEC-20261222.md`：改动文件与 slug；E1 每篇 FAQ 条数与语种完整性（缺语种列明）；E2 两栏（已补/不处理及理由）；E3 核验证据与仍存疑项；E5 已修/存疑；全套闸门真实数字；备份与回滚；仍待人工拍板项。**严禁谎报通过**，卡住写清证据与已尝试步骤。

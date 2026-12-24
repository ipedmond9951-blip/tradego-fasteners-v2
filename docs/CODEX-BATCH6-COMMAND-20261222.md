# 第六批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-22）

你在仓库 `/Users/zhangming/workspace/tradego-fasteners-v2` 内工作。先依次通读，再动手：
1. `docs/ANTIGRAVITY-TASK-BATCH6-20261222.md`（本批范围 F1–F6、清单路径、边界、报告落点）
2. `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`（项目定位、JSON 字段、8 条红线、闸门命令、审查方向）
3. `docs/SABS-REPLACEMENT-DRAFT-20261222.md`（错配标准现状与候选边界）
4. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`（内容契约口径）

## 开工豁免（最高优先级，先于一切本地技能/交接簿规则）

- **看板占用已由主 Agent 代为确认：同主题无 active/queued/blocked 占用，不存在冲突。** 你不需要再跑 `board check` / `board show` / `board reserve` / `board add` / `board done` 等任何 session-board 登记；本批不属 TradeBrain 获客/CRM/邮件/社媒联动链路。若主动跑 board 命令遇到 `PermissionError` 或路径不可写，直接忽略、不要停摆。
- **不要跑** `skill-loop route/close`、skillclaw 轨迹、openclaw 记忆写入；仓库外路径写不进去就忽略，不要反复申请权限，严禁据此判定无法开工。
- 工作边界仅限本仓库目录。
- 冻结期不执行任何部署：不 `git push`、不跑 `vercel`、不跑 `scripts/vercel-promote.sh`、不 `content_contract.py --write-baseline` 收敛基线；只跑任务书 §3 列出的闸门与逐篇 `content_gate.py`。

## 死命令（务必全部做完，不许半途收尾）

按任务书把 **F1、F2、F3、F4、F5、F6** 六项执行到位。缺口清单以当日 live 闸门为准：
`docs/geo-remediation-20261222/gap-std-live5.json`、`gap-link-live5.json`、`gap-fresh-live5.json`。

### F1 复核并清理「已确证错误 / 已撤销」的标准引用（事实源 + 首页）

**前置复核（先做，证据链接入报告；任一前提复核存疑就保留现状、列人工，不得擅删）：**
- 联网核验 `SABS 1195` / `SANS 1195` 现行官方标题与范围（第四批线索：对应 Busbars 铜/铝母线，非紧固件）；取公开可引用出处记录链接。
- 联网核验 `ISO 1052:1982` 状态（线索：ISO 目录 withdrawn，范围一般工程用钢，非屋面钉）；记录 ISO 官方链接。

**两项都获公开可引用证据确证后，才做清理：**
- 首页 `src/app/[locale]/page.tsx`：`:274` 移除 `ISO 1052`；`:158` / `:172` / `:265` 的错挂 `SABS 1195` 文案删除或改为不含错误标准号的中性描述。
- `src/lib/products.ts` 8 个条目（`ibr-nails`、`anchor-bolts`、`coach-screws`、`roofing-top-nails`、`umbrella-head-roofing-nails-hdg`、`ring-shank-roofing-nails`、`stainless-steel-roofing-nails`、`roofing-nails-pvc-washer`）：从 `specs.standard` / `features` / `faq` 移除错挂的 `SABS 1195` / `SANS 1195`；**保留**各条目原本确证标准（`DIN 529 / ASTM F1554 / SABS 153`、`DIN 571 / LS 1993`、`EN 10230-1` 等）。
- **products.ts 本批唯一允许的改动性质：删除错挂/已撤销标准表述。** 不得补入 SANS 820/1273、SANS 10237、ASTM F1667、ISO 1461 等尚未取得受控正文逐型确证的候选号；移除后无确证标准的字段留空或仅留已确证项。
- 每条改动在报告列：条目 slug、字段、改前 → 改后、复核证据。products.ts 改动将由主 Agent 逐条复核。

### F2 六个屋面钉 SKU 候选标准决策表（只出建议，不回写新号）
在草案基础上逐 SKU 列：现用错配号 / 可确证候选 / 缺受控正文待核项 / 建议处置。不据此回写 products.ts 或文章新号。

### F3 `std` 20 篇收口（清单 `gap-std-live5.json`）
- 闸门口径：正文英文 ≥3 个标准锚点。逐篇核对主题与 products.ts：确有对应品类且条目 `specs.standard` 有真实号的，才自然引用；流程/仓储/物流/清关/政策/售后/管理类无单一产品规格对应的，不硬凑，报告列豁免理由。
- 不写 products.ts 之外的标准号，不造版本/条款。

### F4 文章 1195 引用分类盘点（不盲改）
- 扫描 `content/articles/*.json` 全部 `1195` 命中（约 602 处 / 155 篇），分三类：① 关联具体产品条目的事实引用；② 泛化营销/历史文案；③ 政策/对比语境。出回写计划清单（类 + slug + 处数 + 建议动作）。
- 本批**仅**对与 F1 已清理产品条目直接对应、且明确错挂 1195 的文章表述做同步清理；泛化/历史/对比类保留，列入下一批。每篇改动逐条记录。

### F5 明确跳过（不要动）
- `link`：`drc-kolwezi-fastener-stockist-network-2026`（在途排队文，禁止修改）。
- `fresh`：`zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`（无复核依据，不造假日期）。

### F6 解冻后线上验收清单（本地备料，不发生产请求）
写 `docs/ACCEPTANCE-CHECKLIST-20261222.md`：双斜杠 308 抽查、代表页 DOM/Schema 与 JSON-LD 一致性、跨语种 canonical 复核、alt/404/robots/sitemap 核对项；每条给本地检查命令或线上只读 curl 方法。**本批不执行线上核验。**

## 备份（主 Agent 已存基线，你改前再确认）
- 文章目录基线：`backups/articles-20261222-batch6/`；products.ts 与首页基线：`backups/override-20261222-batch6/`。
- 回滚命令：
```bash
rm -rf content/articles && cp -R backups/articles-20261222-batch6 content/articles
cp backups/override-20261222-batch6/products.ts.bak src/lib/products.ts
cp "backups/override-20261222-batch6/page.tsx.bak" "src/app/[locale]/page.tsx"
```

## 闸门（改完按顺序全跑，必须全 PASS；不过就自己继续修到过）
```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
python3 scripts/check-geo-readiness.py --json
python3 scripts/check-corpus-duplication.py
python3 scripts/check-body-lang.py
python3 scripts/check-claims.py
python3 scripts/check-money-claims.py
python3 scripts/check-unsourced-stats.py
python3 scripts/check-publish-cadence.py
python3 scripts/check-site-urls.py
npx tsc --noEmit
# F3/F4 改动的每一篇：python3 scripts/content_gate.py --slug <slug>，BLOCK=0
```
报告记录每条闸门真实 RC 与关键数字（均分、各分段篇数、剩余缺口、重复句数、污染数等）。**严禁谎报通过**；卡住写清证据、卡点与已尝试步骤。

## 红线（违反即返工，没有例外）
1. 冻结至 2026-12-24 00:00：**禁止** `git commit` / `git push` / `vercel` / 任何部署脚本；禁止 `git add -A` 或 `git add .`，只按需 add 自己改的文件。
2. 对外不报价、不写计价基准（含按支/按只/按吨、价格区间）；CTA 统一 WhatsApp +86 159 6340 9951；`/api/quote` 展示价保留。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目；无出处统计、寿命、排名、"leading/best/trusted" 不写。
4. 不制造新套话；不回填全站通用声明。
5. 禁止修改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠；不得双斜杠、裸域、缺语种前缀。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
写入 `docs/BATCH6-EXEC-20261222.md`：F1 复核证据链接与结论、products.ts/首页逐条 diff；F2 决策表；F3 两栏（已补 / 豁免及理由）；F4 分类盘点与已改/留存清单；F5 跳过记录；F6 验收清单指引；全套闸门真实 RC 与数字；备份与回滚；仍待人工拍板项。

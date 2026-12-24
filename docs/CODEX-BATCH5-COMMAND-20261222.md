# 第五批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-22）

你在仓库 `/Users/zhangming/workspace/tradego-fasteners-v2` 内工作。先依次通读，再动手：
1. `docs/ANTIGRAVITY-TASK-BATCH5-20261222.md`（本批范围 E1–E5、清单路径、边界、报告落点）
2. `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`（项目定位、JSON 字段、8 条红线、闸门命令、审查方向）
3. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`（内容契约口径）

## 开工豁免（最高优先级，先于一切本地技能/交接簿规则）

- **看板占用已由主 Agent 代为确认：同主题无 active/queued/blocked 占用，不存在冲突。** 你不需要再跑 `board check` / `board show` / `board reserve` / `board add` / `board done` 等任何 session-board 登记；本批不属 TradeBrain 获客/CRM/邮件/社媒联动链路，不适用"改前 reserve、异主停写"。若你主动跑 board 命令遇到 `PermissionError` 或路径不可写，直接忽略、不要停摆。
- **不要跑** `skill-loop route/close`、skillclaw 轨迹、openclaw 记忆写入；仓库外路径写不进去就忽略，不要反复申请权限，也严禁据此判定无法开工。
- 工作边界仅限本仓库目录。
- 冻结期不执行任何部署：不 `git push`、不跑 `vercel`、不跑 `scripts/vercel-promote.sh`、不 `content_contract.py --write-baseline` 收敛基线；只跑任务书 §3 列出的闸门与逐篇 `content_gate.py`。

## 死命令（务必全部做完，不许半途收尾）

按任务书把 **E1、E2、E3、E4、E5 五项全部执行到位**，逐项达到验收标准后再写报告。缺口清单以当日 live 闸门为准：
`docs/geo-remediation-20261222/gap-faq-live.json`、`gap-std-live.json`、`gap-link-live.json`、`gap-fresh-live.json`。

### E1 FAQ 65 篇补写（清单 `gap-faq-live.json`）
逐篇基于**该篇正文已有内容**提炼买家口吻问答，补到 ≥3 条：
- 问题覆盖选型、合规、验收、运输、质量、采购疑虑类；答案先结论后依据。
- 写进文章 JSON 既有 `faqItems` 结构（嵌套 `q{10语种}` / `a{10语种}`，参照既有篇目）。
- 只能复述正文或 `products.ts` 已有事实；不新增无出处百分比/寿命/排名/认证词/价格/计价基准/MOQ。
- **10 语种不得英文兜底**：翻译通道不可用时，缺的语种如实留空并在报告列明缺哪些语种；严禁把英文原文复制进非英语字段充当译文。可复用仓库既有 i18n 脚本/通道（`scripts/` 下 `*i18n*`、`normalize-faq-i18n.py` 等），通道限流就逐篇降速重试，不要硬灌。
- 任何 ≥60 字符句子不得在 8 篇及以上逐字重复（过 `check-corpus-duplication.py`）；不回填全站通用套话。
- 正文不足以支撑 3 条独立问答的篇目，能补几条补几条并列存疑，不硬凑、不编造。

### E2 `std` 20 篇复核归类（清单 `gap-std-live.json`）
- 逐篇核对 `products.ts` 是否存在对应紧固件品类；确有对应条目的，按该条目 `specs.standard` 补真实标准锚点。
- 流程/管理/物流/清关/政策/售后类、无单一产品规格对应的，维持不挂标准号，报告更新/确认理由。无出处标准号一律不写。

### E3 SABS/SANS 1195 + ISO 1052 候选核验（只读，不改事实源）
- 在 `docs/SABS-REPLACEMENT-DRAFT-20261222.md` 基础上，联网核验候选标准（SANS 820 / SANS 1273 / SANS 10237 / EN 10230-1 / ASTM F1667 / ISO 1461）现行标题、范围、适用边界与公开可引用出处；标注哪些仍缺 SABS 受控正文、不能宣布等同替代。
- **本批不改 `products.ts`、不批量回写文章标准号、不删不迁 github.io 外链。** 最终标准映射交主 Agent/负责人复核后再落地。

### E4 明确跳过（不要动）
- `link` 缺口 `drc-kolwezi-fastener-stockist-network-2026`：在途排队文，禁止修改。
- `fresh` 缺口 `zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`：无近期复核依据，不造假日期，保留旧稿。

### E5 技术 SEO 收尾（只修有明确证据、安全可改的）
- 孤儿文章中存在同主题且 products.ts 有记录的安全内链候选时才补；无安全候选列人工确认项，不硬挂。
- 复扫正文产品/文章 href 失效目标；URL 一律 `/{locale}/` 前缀 + 尾斜杠，无双斜杠/裸域/缺语种前缀。
- 无法静态证实的页面级 H1/alt/404/线上 robots 行为，列解冻后线上核验，不强行改。

## 备份
改文章 JSON 前，整目录备份到 `backups/articles-20261222-batch5/`，报告写回滚命令：
```bash
rm -rf content/articles && cp -R backups/articles-20261222-batch5 content/articles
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
# E1 改动的每一篇：python3 scripts/content_gate.py --slug <slug>，BLOCK=0
```
报告记录每条闸门真实 RC 与关键数字（均分、各分段篇数、剩余缺口、重复句数、污染数等）。**严禁谎报通过**；卡住写清证据、卡点与已尝试步骤。

## 红线（违反即返工，没有例外）
1. 冻结至 2026-12-24 00:00：**禁止** `git commit` / `git push` / `vercel` / 任何部署脚本；禁止 `git add -A` 或 `git add .`，只按需 add 自己改的文件。
2. 对外不报价、不写计价基准（含按支/按只/按吨、价格区间）；CTA 统一 WhatsApp +86 159 6340 9951，不动；`/api/quote` 展示价保留。
3. 标准号/尺寸/材质/镀层只取 `src/lib/products.ts`；无出处统计、寿命、排名、"leading/best/trusted" 不写。
4. 不制造新套话；不回填全站通用声明。
5. 禁止修改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`；`src/lib/products.ts` 本批只读不改。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠；不得双斜杠、裸域、缺语种前缀。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
写入 `docs/BATCH5-EXEC-20261222.md`：改动文件与 slug；E1 每篇 FAQ 条数与语种完整性（缺语种列明）；E2 两栏（已补 / 不处理及理由）；E3 核验证据与仍存疑项；E5 已修/存疑；全套闸门真实数字；备份与回滚命令；仍待人工拍板项。

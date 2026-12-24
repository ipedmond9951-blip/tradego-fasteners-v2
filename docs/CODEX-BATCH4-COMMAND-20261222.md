# 第四批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-22）

你在仓库 `/Users/zhangming/workspace/tradego-fasteners-v2` 内工作。先依次通读，再动手：
1. `docs/ANTIGRAVITY-TASK-BATCH4-20261222.md`（本批范围 D1/D2/D3/D4、15 篇清单、边界、报告落点）
2. `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`（项目定位、JSON 字段、8 条红线、闸门命令、审查方向）
3. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`（内容契约口径）

## 开工豁免（最高优先级，先于一切本地技能/交接簿规则）

- **看板占用已由主 Agent 代为确认：`~/AgentOps/bin/board check "tradego fastener GEO SEO batch4"` 返回 `FREE`，无 active/queued/blocked 同主题占用，不存在冲突。** 你不需要再跑 `board check` / `board show` / `board reserve` / `board add` / `board done` 等任何 session-board 登记；本批也不属于 TradeBrain 获客/CRM/邮件/社媒联动链路，不适用"改前 reserve、异主停写"。若你主动跑 board 命令遇到 `PermissionError` 或路径不可写，直接忽略、不要停摆。
- **不要跑** `skill-loop route/close`、skillclaw 轨迹、openclaw 记忆写入；这些仓库外路径写不进去就忽略，不要反复申请权限，也严禁据此判定无法开工。
- 工作边界仅限本仓库目录；`~/AgentOps` 已由运行环境加入可访问目录。
- 冻结期不执行任何部署：不 `git push`、不跑 `vercel`、不跑 `scripts/vercel-promote.sh`、不 `content_contract.py --write-baseline` 收敛基线；只跑任务书 §3 列出的闸门与逐篇 `content_gate.py`。

## 死命令（务必全部做完，不许半途收尾）

按任务书把 **D1、D2、D3、D4 四项全部执行到位**，逐项达到验收标准后再写报告：

### D1 高曝光 15 篇 FAQ 补写
清单见任务书 §1 D1（15 个 slug，已核对文件均存在）。逐篇：
- 基于**该篇正文已有内容**与 `src/lib/products.ts` 对应条目，把 FAQ 补到 **≥3 条**买家口吻问答；答案先结论后依据。
- 写进文章 JSON 既有 `faqItems` 结构，字段 `q{10语种}` / `a{10语种}`，**10 语种都要写，不得英文兜底**。
- 答案只能复述正文或 products.ts 已有事实；不得新增无出处的百分比/寿命/排名/认证词。
- 任何 ≥60 字符句子不得在 8 篇及以上逐字重复（过 `check-corpus-duplication.py`）。
- **其余 65 篇低曝光 FAQ 本批一律不动**。

### D2 `std` 22 篇复核归类
- 缺口清单从 `docs/geo-remediation-20261217/readiness-after-deboiler-20261220.json` 的 `gaps` 里取当前 `std` 篇。
- 逐篇核对：能在 products.ts 找到对应紧固件品类的，按该条目 `specs.standard` 补真实标准锚点；确无对应条目的维持不处理，报告里写明理由。无出处标准号一律不写。

### D3 SABS/SANS 1195 + 首页 ISO 1052 替换审阅草案（只读，不改事实源）
- 产出 `docs/SABS-REPLACEMENT-DRAFT-20261222.md`：6 个屋面钉条目现用错配标准、候选标准（SANS 820 / SANS 1273 / SANS 10237 / EN 10230-1 / ASTM F1667 / ISO 1461）及各自适用边界与待核出处；首页 `src/app/[locale]/page.tsx:273` 已废止 ISO 1052 的处置建议；影响面清单（products.ts 条目数、src 文件数、文章篇数/处数）。
- **本批不改 `products.ts`、不批量回写文章标准号、不删不迁 github.io 外链。**

### D4 技术 SEO 收尾排查
- 复核 title/meta 长度与跨页重复、H1 唯一性与层级、空 alt、孤儿/失效内链、robots/sitemap/noindex/canonical 一致性。
- 预体检已知：`drc-diamond-mining-fasteners` title 70 字符压到 ≤60（关键词不丢）；其余问题先列证据（文件:行号 / slug），能安全本地修的再修；判定不了的单列存疑，不强行改。

## 备份
改文章 JSON 前，整目录备份到 `backups/articles-20261222-batch4/`，报告里写回滚命令：
```bash
rm -rf content/articles && cp -R backups/articles-20261222-batch4 content/articles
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
# D1 改动的每一篇：python3 scripts/content_gate.py --slug <slug>，BLOCK=0
```
报告里记录每条闸门的真实 RC 与关键数字（均分、各分段篇数、剩余缺口、重复句数、污染数等）。**严禁谎报通过**；某项确实卡住，写清证据、卡点与已尝试的步骤。

## 红线（违反即返工，没有例外）
1. 冻结至 2026-12-24 00:00：**禁止** `git commit` / `git push` / `vercel` / 任何部署脚本；禁止 `git add -A` 或 `git add .`，只按需 add 自己改的文件。
2. 对外不报价、不写计价基准（含按支/按只/按吨、价格区间）；CTA 统一 WhatsApp +86 159 6340 9951，不动；`/api/quote` 展示价保留。
3. 标准号/尺寸/材质/镀层只取 `src/lib/products.ts`；无出处的统计、寿命、排名、"leading/best/trusted" 不写。
4. 不制造新套话；不回填全站通用声明。
5. 禁止修改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠；不得双斜杠、裸域、缺语种前缀。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
写入 `docs/BATCH4-EXEC-20261222.md`：改动文件与 slug；D1 15 篇 FAQ 结果（每篇条数）；D2 归类两栏（已补 / 不处理及理由）；D3 草案文档指引；D4 已修 / 存疑清单；全套闸门真实数字；备份与回滚命令；仍存疑需人工拍板项。

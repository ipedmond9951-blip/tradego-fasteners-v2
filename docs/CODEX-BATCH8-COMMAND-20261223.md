# 第八批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

你在仓库 `/Users/zhangming/workspace/tradego-fasteners-v2` 内工作。先依次通读，再动手：
1. `docs/ANTIGRAVITY-TASK-BATCH8-20261223.md`（本批 H1–H3 范围、降级/保留边界、清单）
2. `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`（项目定位、JSON 字段、8 条红线、闸门命令）
3. `docs/BATCH7-EXEC-20261223.md` §7 与 `docs/BATCH6-EXEC-20261222.md` §7（前两批复核结论与口径）
4. `docs/SABS-REPLACEMENT-DRAFT-20261222.md`（已核验事实与候选边界）
5. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`

## 开工豁免（最高优先级，先于一切本地技能/交接簿规则）

- **看板占用已由主 Agent 代为确认：同主题无 active/queued/blocked 占用。** 不需要跑 `board check/show/reserve/add/done` 等 session-board 登记；本批不属 TradeBrain 获客/CRM/邮件/社媒链路。遇 `PermissionError` 或路径不可写直接忽略，不要停摆。
- **不要跑** `skill-loop route/close`、skillclaw 轨迹、openclaw 记忆写入；仓库外写不进去就忽略。
- 工作边界仅限本仓库目录。
- 冻结期不部署：不 `git push`、不跑 `vercel`、不跑部署脚本、不 `content_contract.py --write-baseline`；只跑本命令书闸门与逐篇 `content_gate.py`。

## 死命令（务必做完，不许半途收尾；拿不准就列人工，不硬编）

### H1 移除已核验错配号 SABS/SANS 1215（2 篇）
- 核验事实：SANS 1215 是混凝土砌块标准，与紧固件/盐雾无关；盐雾标准 SANS 9227/ISO 9227 未受控收录，**不得回写**。
- `ibr-nails-sizes-specification-guide`：删去 `under SABS 1215`，保留 salt spray 中性语义。
- `ibr-roofing-nails-installation-guide`：删去 `SABS 1215` 错号；`voids SABS compliance` 模糊断言一并中性化；`SANS 10160` 风荷载引用保留。
- 每条改动报告：篇目、字段、改前→改后。

### H2 无出处寿命年数降级（逐句甄别，别误伤）
- **降级**：产品/镀层/紧固件的精确预期寿命年数承诺（service life X years、X+ year lifespan/roof life、years of protection/rust、lasts X、fails within X years、coating gives X years）。去掉精确年数，改成"耐久度取决于大气环境、镀层厚度与维护，干燥温和环境更久、沿海/酸性环境更短"一类定性说法。**不得写出新的年数、寿命保证、排名或头衔词。**
- **保留不动**：
  1. 公司年限：factory since 2004 / export entity 2022 / 20 years production；混用"20+ years"时按首页口径写成 `factory manufacturing since 2004; export entity established 2022`。
  2. 标准修订周期（revised every 3-5 years）。
  3. 合同/物流/货量年限（framework 2-3 year、last 12 months B/L、tonnage over 3 years）。
  4. 项目/矿山本身寿命（production horizon）。
  5. 不带精确年数的相对耐蚀定性句。
- 降级只动站不住的寿命断言；不要删整节、不要删既有 FAQ、不要改 products.ts 事实字段。
- 若某句年数挂在某个标准号下（如 ISO 1461 / ASTM F2329 / ISO 12944 / NIS），本批只降年数，标准号去留归 H3/#40，不擅删。

### H3 存疑标准号落待核清单
- 除已核验的 1195、1052、1215 与确认有效的 153、10160 外，全站文章里其余 SABS/SANS 号，整理进 `docs/SABS-REPLACEMENT-DRAFT-20261222.md` 新附录：标准号、篇目数、代表篇目、出现语境。**只记录，不删除、不替换、不补候选号。**

### 改写纪律
- 新增/改写句子必须贴合该篇语境，不得复制全站通用套话；过 `check-corpus-duplication.py`（≥60 字符句子不得在 8 篇及以上逐字重复）。
- 10 语种同步：en 改了寿命断言，其余语种对应句里的年数/承诺一并弱化；找不到对应译文就只改 en 并在报告注明，不硬译。
- 每篇改动前后跑 `python3 scripts/content_gate.py --slug <slug>`，BLOCK=0（WARN 可接受）。

## 备份（主 Agent 已存基线，改前确认存在）
- 文章目录：`backups/articles-20261223-batch8/`（435 篇）；override：`backups/override-20261223-batch8/`。
- 回滚：
```bash
rm -rf content/articles && cp -R backups/articles-20261223-batch8 content/articles
cp backups/override-20261223-batch8/products.ts.bak src/lib/products.ts
cp "backups/override-20261223-batch8/page.tsx.bak" "src/app/[locale]/page.tsx"
```

## 闸门（改完全跑，必须全 PASS；不过自己修到过）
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
# 每篇改动文章：python3 scripts/content_gate.py --slug <slug>，BLOCK=0
```
记录每条闸门真实 RC 与关键数字（均分、分段、剩余缺口、重复句、污染数）。**严禁谎报**；卡住写清证据、卡点、已尝试步骤。

## 红线（违反即返工，无例外）
1. 冻结至 2026-12-24 00:00：禁 `commit`/`push`/`vercel`/部署脚本；禁 `git add -A`/`git add .`，只按需 add 自己改的文件。
2. 不报价、不写计价基准（单价、按支/只/吨、价格区间、MOQ 入正文数字）；CTA 统一 WhatsApp +86 159 6340 9951；`/api/quote` 展示价保留。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目；表外候选号（SANS 820/1273、ASTM F1667、ISO 1461 等）不得回写；无出处统计/寿命/排名/"leading/best/trusted" 不写。
4. 不制造新套话；不回填全站通用声明。
5. 禁改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠；无双斜杠、裸域、缺语种前缀。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
`docs/BATCH8-EXEC-20261223.md`：H1 逐条 diff；H2 逐篇降级句（原句→改后、语种范围）与保留判别；H3 待核号清单；全套闸门真实 RC 与数字；备份回滚；仍待人工拍板项。

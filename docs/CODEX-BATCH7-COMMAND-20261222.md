# 第七批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-22）

你在仓库 `/Users/zhangming/workspace/tradego-fasteners-v2` 内工作。先依次通读，再动手：
1. `docs/ANTIGRAVITY-TASK-BATCH7-20261222.md`（本批范围 G1–G3、受控映射、白名单、豁免边界、报告落点）
2. `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`（项目定位、JSON 字段、8 条红线、闸门命令、审查方向）
3. `docs/BATCH6-EXEC-20261222.md` §7（上一批复核结论与剩余缺口分层）
4. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`（内容契约口径）

## 开工豁免（最高优先级，先于一切本地技能/交接簿规则）

- **看板占用已由主 Agent 代为确认：同主题无 active/queued/blocked 占用，不存在冲突。** 你不需要再跑 `board check` / `board show` / `board reserve` / `board add` / `board done` 等任何 session-board 登记；本批不属 TradeBrain 获客/CRM/邮件/社媒联动链路。若主动跑 board 命令遇到 `PermissionError` 或路径不可写，直接忽略、不要停摆。
- **不要跑** `skill-loop route/close`、skillclaw 轨迹、openclaw 记忆写入；仓库外路径写不进去就忽略，不要反复申请权限，严禁据此判定无法开工。
- 工作边界仅限本仓库目录。
- 冻结期不执行任何部署：不 `git push`、不跑 `vercel`、不跑 `scripts/vercel-promote.sh`、不 `content_contract.py --write-baseline` 收敛基线；只跑本命令书 §闸门 列出的闸门与逐篇 `content_gate.py`。

## 死命令（务必全部做完，不许半途收尾）

按任务书把 **G1、G2、G3** 三项执行到位。改前先实跑 `python3 scripts/check-geo-readiness.py --json` 取当日真实缺口清单，以实跑 slug 为准，不沿用本命令书里的分数。

### G1 `durban-fastener-supplier`（faq / link / std / entity）
- **std**：products 节自然引用任务书「受控标准映射」内该篇涉及族的已确证标准，使 en 正文标准锚点 ≥3。只可引用映射表内的号，不得新增表外标准号。
- **link**：body.en 内嵌 ≥3 个站内产品页链接，写法 `<a href="/en/products/<slug>/">锚文本</a>`；slug 只取任务书白名单，且必须是 products.ts 真实存在的条目。其余 9 语种 body 用各自 locale 前缀（如 `/zh/`、`/es/`）挂同一条链接，结构一致；不得双斜杠、裸域、缺语种前缀。
- **faq**：在 `faq` 节 `faqItems` 补 1 条中性 FAQ。答案只做询价引导：请对方加 WhatsApp +86 159 6340 9951、索要对方 WhatsApp、报价以 WhatsApp 回复为准、可索要对方现用产品照片；**不得**写单价、价格区间、按支/只/吨、MOQ 数字承诺或任何计价基准。10 语种 q/a 都要给对应译文，不得只写 en。
- **entity**：overview 首节 lead（前 110 字符）内自然出现正则产品词（fastener/bolt/screw/washer/anchor 之一），en_all 点到 TradeGo；措辞自然，不堆头衔词。

### G2 产品类 guide 受控回填 + 实体词
- `ibr-roofing-nails-installation-guide`：品牌已在 body/cta；只在首节 lead 内自然补一个正则产品词。语境匹配处可引用 roofing-top-nails EN 10230-1。
- `ibr-nails-sizes-specification-guide`：补 TradeGo 提及；首节 lead 内自然补正则产品词；语境匹配处引用 roofing-top-nails EN 10230-1、coach-screws DIN 571/LS 1993。
- `zimbabwe-fastener-wholesaler-stocking-sku-list-2026`：仅当 SKU 清单确实涉及对应产品才回填 EN 10230-1；语境不匹配就保留现状并在报告记豁免，不硬凑锚点。

### G3 物流短文：豁免优先
- `beira-corridor-rainy-season-ordering-calendar-2026`：首节自然补一个 fastener 词与 TradeGo 提及以满足 entity；**不回填任何标准号**。
- `mozambique-nacala-vs-beira-northern-fastener-routing-2026`：物流路由语境，std 记豁免；不塞标准锚点。

### 改写纪律（本批最易踩的坑）
- 新增句子必须是该篇语境下的具体表述，**不得**复制全站通用套话；`check-corpus-duplication.py` 硬判 ≥60 字符句子在 8 篇及以上逐字重复，新增后须过闸。
- 补标准/内链/实体词时，不得改动既有正确事实、不得删除既有小节或既有 FAQ（第六批已回补过的节不得再删）。
- 每篇改动前后，用 `python3 scripts/content_gate.py --slug <slug>` 判 BLOCK=0（WARN 可接受）。

## 备份（主 Agent 已存基线，你改前再确认存在）
- 文章目录基线：`backups/articles-20261222-batch7/`（435 篇）。
- products.ts 与首页基线：`backups/override-20261222-batch7/`。
- 回滚命令：
```bash
rm -rf content/articles && cp -R backups/articles-20261222-batch7 content/articles
cp backups/override-20261222-batch7/products.ts.bak src/lib/products.ts
cp "backups/override-20261222-batch7/page.tsx.bak" "src/app/[locale]/page.tsx"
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
# 本批改动的每一篇：python3 scripts/content_gate.py --slug <slug>，BLOCK=0
```
报告记录每条闸门真实 RC 与关键数字（均分、各分段篇数、剩余缺口及 slug、重复句数、污染数等）。**严禁谎报通过**；卡住写清证据、卡点与已尝试步骤。

## 红线（违反即返工，没有例外）
1. 冻结至 2026-12-24 00:00：**禁止** `git commit` / `git push` / `vercel` / 任何部署脚本；禁止 `git add -A` 或 `git add .`，只按需 add 自己改的文件。
2. 对外不报价、不写计价基准（含按支/按只/按吨、价格区间、MOQ 入正文数字）；CTA 统一 WhatsApp +86 159 6340 9951；`/api/quote` 展示价保留。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目与任务书受控映射；表外候选号（SANS 820/1273、ASTM F1667、ISO 1461 等）不得回写；无出处统计、寿命、排名、"leading/best/trusted" 不写。
4. 不制造新套话；不回填全站通用声明。
5. 禁止修改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠；不得双斜杠、裸域、缺语种前缀。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
写入 `docs/BATCH7-EXEC-20261222.md`：逐篇改动前/后缺口与措辞、引用的受控标准、内链 slug、新增 FAQ 及其 10 语种覆盖情况；豁免篇及理由；全套闸门真实 RC 与数字；备份与回滚；仍待人工拍板项。

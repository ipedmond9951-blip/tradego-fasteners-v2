# CTR 整改管线派单说明（E 批：摘要对齐 / 薄文 / 套话去重）

> 配套：`CTR-TRIAL-REMEDIATION-20261219.md`（审计结论）、`ctr-remediation-backlog-20261219.csv`（34 条明细）、`zero-click-query-pages-20261219.json`（词 × 落地页 × 本地标题描述）。
> 上游须知沿用 `CONTENT-BRIEF.md` §5 红线、§6 验收闸门；本文件只补充 CTR 批次的专门口径。
> 数据窗口：2026-11-16 ~ 2026-12-16（GSC Search Console API 实读，延迟约 3 天）。

## 0. 总原则

- 这批改动只在本地改文章 JSON，**不自动部署**；上线走唯一入口 `scripts/deploy-flush.sh`，先过预算闸门。
- 一次只改一个变量组（E1 摘要 / E2 薄文 / E3 套话），每批跑完闸门再进下一批，便于归因。
- 事实只能从文章既有素材与 `docs/COMPANY-FACTS-SSOT.md` 提炼；无出处的标准号、牌号、百分比、价格、年限一律不写。
- 零点击尾未收窄前，**不新增同日大批量文章**。

## P0（硬约束，2026-12-20 加）：发布节奏与语种释放

> 起因：`docs/SPAM-UPDATE-20261220.md` 核查发现 12-04 单日上线 149 篇、11-23 单日 26 篇，正是 Google
> spam update 打击的 *scaled content abuse* 画像。以下为不可绕过的口径，**写完内容先跑闸门再排期**。

| 约束 | 阈值 | 闸门命令 |
|---|---|---|
| 单日上线篇数 | ≤ 20 | `python3 scripts/check-publish-cadence.py` |
| 任意连续 7 天 | ≤ 60 | 同上（内置周窗口） |
| 单篇同时进索引的语种数 | ≤ 3 | 同上（按本地语正文 ≥800 字符判定，空壳语种不计） |

- 多语种不再"一次铺 10 个"：先发 en（+zh），等 en 版在 GSC 拿到首个展现，再按表现逐语种放开；
  没有本地内容的语种由 `isThinForLocale` 自动 noindex，不要用空壳页去凑语种数。
- 拟大批量排期前，先跑 `--plan N` 预演当天是否越线：
  `python3 scripts/check-publish-cadence.py --plan 30`。
- 语料级重复也是硬闸门（2026-12-20 新增）：
  `python3 scripts/check-corpus-duplication.py` —— 同一句话出现在 ≥8 篇、同一段出现在 ≥5 篇即 FAIL；
  单篇跨篇重复字数占比 >30% 判模板文，必须整篇重写，不许靠删句凑过闸门。

## E1. 标题/首段对齐查询意图（14 词，约 10 个落地页）

判据：查询位置 ≤10 且 0 点击，说明页面已进 SERP 但标题/摘要没接住查询意图。动作是**对齐意图**，不是堆关键词、不是重复标题。

| 查询 | 落地页 | 曝光 | 位置 | 意图缺口与改写方向 |
|---|---|---|---|---|
| ibr nails | `/en/industry/ibr-roofing-nails-installation-guide/` | 44 | 3.1 | 产品词落到安装向标题；首段先给产品定义+适用屋面/工况，安装步骤后置 |
| carriage bolt | `/en/industry/carriage-bolts-guide/` | 67 | 8.1 | 产品规格词；标题/首段补品类定义（round head square neck / coach bolt）与常见规格，木材用途作为适用场景而非唯一主语 |
| carriage bolt（fr 页） | `/fr/industry/carriage-bolts-guide/` | 36 | 6.6 | 本地 JSON 法语标题已存在；先核对法语首段是否承接产品词，**不要回退英文标题** |
| doppelkopfnägel / doppelkopfnagel / doppelkopf nägel / doppelkopf nagel | `/de/industry/duplex-nails-buying-guide/` | 55/47/34/30 | 7.5–9.7 | 本地 JSON 德语标题已存在（`Doppelkopfnägel: …`）；GSC 展示英文是旧抓取快照。本批只核对德语首段与摘要，**不重译标题**，等重抓后复查 |
| agricultural fasteners | `/en/industry/agricultural-machinery-fastener-guide/` | 125 | 14.0 | 位置靠后，先观察；若改，首段补农机/棚舍/灌溉场景品类词 |
| corrugated roof washers | `/en/industry/roofing-screws-epdm-washer-guide/` | 61 | 23.0 | 位置靠后，先观察 |
| self drilling screw market | `/en/industry/self-drilling-screws-selection-guide/` | 40 | 15.5 | "market" 意图与选型指南错配；不在指南页硬接市场词，记录观察 |
| oil and gas project fastener supplier nigeria | `/en/industry/lagos-industrial-fasteners/` | 28 | 6.3 | 采购供应意图；首段补面向油气项目采购的承接（可供应品类、对接方式按 SSOT），不写报价、不写产能承诺 |
| mining power generation construction fastener distributor zimbabwe | `/en/industry/zimbabwe-construction-fastener-market/` | 23 | 4.5 | distributor 意图落到市场指南；区分"市场概览"与"供应对接"两段，供应引导指向既有联系口径 |
| oil and gas project fastener supplier zambia | `/en/industry/zambia-fastener-supplier/` | 22 | 5.0 | 同 Nigeria 口径 |
| black phosphate vs zinc plated | `/en/industry/zinc-plated-vs-black-phosphate-screws/` | 20 | 4.5 | 主题相关；标题词序对齐查询（black phosphate vs zinc plated），首段先给两种镀层对比结论 |

### E1 撰写口径

- 标题：含核心品类词 + 一个区分限定（场景/对比/规格），≤60 字符（CJK 按自身中位线）；不改产品名、不造型号。
- 首段 40–60 词直答查询：品类 + 适用对象/场景 + 可核实锚点；不复述标题、不用 When/How/Choosing/Understanding 开场。
- 采购供应类页面只写 SSOT 允许的对接口径（WhatsApp / 索要对方 WhatsApp / 索要现用产品照片），**不写价格、不写计价基准**。
- 位置 >15 的词本轮不改写，列入下轮体检观察。

## E2. 薄内容处置（15 篇 <800 词）

先判**独立检索价值**，再决定补足还是合并：

- **可合并**（229–314 词，12-04 批次，主题与相邻长文重叠）：`zambia-copperbelt-maintenance-shutdown-fastener-plan-2026`、`mozambique-nacala-vs-beira-northern-fastener-routing-2026`、`zimbabwe-fastener-wholesaler-stocking-sku-list-2026`、`zimbabwe-mining-camp-solar-mounting-fasteners-2026`、`beira-corridor-border-post-queue-management-2026`。合并时把独有信息并进相邻长文，旧页 301 到目标页，不留双份薄内容。
- **需补足**（453–796 词）：补到 ≥1200 英文词，补产品实体、标准族锚点（只写有出处的）、3–5 条 FAQ；清单见 CSV `B-thin` 段。
- 5 篇国别市场指南（senegal / algeria / egypt / ethiopia / tanzania，均约 792–796 词）：核对是否半译或章节空缺，按 §11 各语种长度口径补，不拿英文长度压 CJK。

## E3. 跨篇套话去重（5 组脚手架句）

命中篇数为英文正文包含计数（2026-12-19 扫描）：

| 套话片段 | 命中 | 处置 |
|---|---|---|
| "20 years of production" 厂龄/自有品牌出口声明 | 133 | **先核 SSOT 口径**：工厂 2004 年起生产（20+ 年制造经验），出口主体 2022 年成立，两句必须都说，不得单独用"2004 成立"。核完后逐篇把固定段落换成文章-specific 表述，淘汰逐字复用版 |
| "we produce to SABS…" 标准适配 | 95 | 标准族只在与本篇产品/工况相符时保留，其余删除或换成该篇实际涉及的标准 |
| "for B2B buyers in Africa…" 地域开场 | 83 | 开场改为该篇具体市场/场景，不套用泛地域句 |
| "standardized specifications that travel…" | 76 | 论述句落地到本篇具体规格对比，不重复抽象论述 |
| "standards-based procurement requires…" | 79 | 同上，去抽象套话 |

- 去重不是删实体：每篇首节仍须出现产品类名词；套话替换后跑 `check-template-filler.py` 确认无新增样板指纹。
- FAQ 样板引导句（`See frequently asked questions below.` 等）已在 `docs/gsc-dup-paragraph-2026-1126.csv` 登记为 B 线，本批不动 en。

## 验收闸门（每篇必过）

```bash
python3 scripts/content_gate.py --slug <slug>
python3 scripts/check-body-lang.py --slug <slug>
python3 scripts/geo_audit.py --slug <slug>
python3 scripts/check-claims.py
python3 scripts/check-template-filler.py
```

每批结束：

```bash
python3 scripts/content_gate.py --brief
python3 scripts/check-money-claims.py
python3 scripts/check-geo-readiness.py
node scripts/gsc-ctr-health.mjs 30
```

## 复盘节奏（对应视频"第 5 天 / 第 14 天"口径）

- 体检任务已落地：`com.tradego.ctr-health`（每小时唤醒、wrapper 按 CST 每日跑一遍，只读）；日志 `~/Library/Logs/tradego/ctr-health-*.log`，状态标记 `data/ctr-health.last`（`data/` 已在 .gitignore）。
- 新文章上线**第 5 天**：跑 `node scripts/gsc-ctr-health.mjs 30`，拉出前十位零点击词进 E1。
- **第 14 天以后**再判断去留；头一周曝光高峰不作为成绩依据。
- 12-04 批次满 14 天后（2026-12-19 起）复核一次曲线；若零点击曝光占比仍 >80%，按 E1/E2 逐篇处置或合并。

## 回滚

- 文章目录基线备份：`backups/articles-20261217-baseline/`；单篇改动可用备份覆盖回滚。
- 体检定时任务回滚：`launchctl bootout gui/$(id -u)/com.tradego.ctr-health`，删除 `~/Library/LaunchAgents/com.tradego.ctr-health.plist`，并从 `launchd-intent.json` 的 `unaffected` 移除该条（备份 `~/Doubao/agents/backup/launchd-intent.json.bak-20261219-ctrhealth`）。

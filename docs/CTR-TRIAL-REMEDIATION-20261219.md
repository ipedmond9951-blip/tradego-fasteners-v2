# CTR 试用（"谷歌考试"）对照审计与整改 — 2026-12-19

> 触发：抖音视频「AI写了2000多篇文章，曝光跌7成，原来是谷歌在考试」（作者 张小吉，aweme `7719903272705854758`，短链 `https://v.douyin.com/4XFj_n9kHuM/`）。
> 审计对象：TradeGo 站点仓库 `/Users/zhangming/workspace/tradego-fasteners-v2`；GSC 域名资源 `sc-domain:tradego-fasteners.com`。
> 数据窗口：2026-11-16 ~ 2026-12-16（GSC 延迟约 3 天，Search Console API 实读，非本地 mock）。

## 1. 视频观点（按页面可见文案与评论口径，未看到的不记到作者名下）

1. 一次性用 AI 发 2000+ 篇文章，第二周曝光从高点跌约 70%；抽查跌得最狠的 51 篇**仍在收录内、无技术问题**。
2. 掉量规律与上线天数相关、与发布日期无关：多数在上线第 **9–11 天**跌到一半；谷歌先把新文章放到第一页靠后位置测试，看用户点不点——被撤下的词 1000+ 曝光才 1 次点击，留下的约 100 曝光 1 次点击。
3. 处置口径：头一周高峰不算成绩，**第 14 天以后再判**；上线**第 5 天**做一次体检，把排进前十却没人点的词拉出来改标题和开头；没有数据的方向直接下掉。
4. 作者评论补充：这属于正常测试现象，不是内容质量或曝光惩罚，主要是测方向，没数据就下掉。

## 2. TradeGo 站内实测

### 2.1 发文批次（本地文章 JSON，435 篇）

| 批次 | 篇数 | 说明 |
|---|---|---|
| 2026-12-04 | 149 | 单日大批量，本轮重点观察对象 |
| 2026-11-23 | 26 | 单日批量 |
| 其余 | 260 | 1–11 月分散发布 |

### 2.2 近 30 天 GSC 按批次表现（页面维度归因到文章批次）

| 批次 | 被抓取页面 | clicks | impressions | CTR | 平均位置 | 零点击曝光占比 |
|---|---|---|---|---|---|---|
| older | 672 | 126 | 18,795 | 0.67% | 16.9 | 49.5% |
| batch-2026-11-23 | 216 | 67 | 7,850 | 0.85% | 14.1 | 62.9% |
| non-article | 663 | 24 | 4,236 | 0.57% | 33.3 | 87.0% |
| **batch-2026-12-04** | 155 | 8 | 953 | 0.84% | 18.0 | **88.7%** |

- 全站：222 clicks / 31,381 impressions / CTR 0.71% / 位置 18.4。
- 零点击页（≥30 曝光）**137 个，占总曝光 37.8%**。
- batch-2026-12-04 截至窗口结束仅上线约 12 天，曝光规模尚小（953），整体 CTR 0.84% 并未低于老文章；但 147/155 个页面零点击、零点击曝光占比 88.7%，属于早期偏弱，**第 14 天以后才能下定论**，现在不判惩罚。

### 2.3 前十位零点击词与落地页（标题/首段改写候选）

完整关联表：`docs/geo-remediation-20261217/zero-click-query-pages-20261219.json`。抽样核对：

| 查询 | 曝光 | 位置 | 0 点击 | 落地页 | 初步判断 |
|---|---|---|---|---|---|
| carriage bolt | 104 | 7.5 | 是 | `/en/industry/carriage-bolts-guide/` | 产品词落到木材指南页，标题/摘要偏"timber"，产品规格意图承接不足 |
| ibr nails | 44 | 3.1 | 是 | `/en/industry/ibr-roofing-nails-installation-guide/` | 位置已进前 3 仍 0 点击，摘要未满足查询意图（安装向 vs 产品向） |
| doppelkopfnägel / doppelkopfnagel / 变体 | 55+47+34+30 | 8.6–9.7 | 是 | `/de/industry/duplex-nails-buying-guide/` | 本地 JSON 已有德语标题（`Doppelkopfnägel: Größen und Einsatz im Schalbau`），GSC 展示的是旧抓取快照；源码侧不缺翻译，等重抓 |
| agricultural fasteners | 125 | 14.0 | 是 | `/en/industry/agricultural-machinery-fastener-guide/` | 位置靠后，先观察 |
| mining ... distributor zimbabwe | 34 | 3.7 | 是 | `/en/industry/zimbabwe-construction-fastener-market/` | "distributor/supplier"采购意图落到市场指南页 |
| special alloy ... distributor mozambique | 30 | 8.4 | 是 | 同上类市场页 | 意图错配 |
| oil and gas ... supplier nigeria / zambia | 28 / 22 | 6.3 / 5.0 | 是 | Lagos / Zambia 指南页 | 采购供应意图落到地区指南页 |
| black phosphate vs zinc plated | 20 | 4.5 | 是 | `/en/industry/zinc-plated-vs-black-phosphate-screws/` | 主题相关，标题词序与查询相反，摘要待对齐 |

异常历史查询：`屋面螺丝undername文件`（40 曝光 pos5.5）——当前源码与产品数据中**搜不到 undername 占位符**，判定为已改动/下线页面的历史抓取残留；本轮不改源码，下次 GSC 体检观察该词是否复现。另有印地语查询混入英文片段、`4.6 bolt mesning`（拼写错误长尾），记录在案，不专项改写。

### 2.4 薄内容与跨篇重复

- 英文正文 <800 词 **15 篇**（其中 10 篇来自 2026-12-04 批次，最短 229 词）；<1200 词 25 篇。清单见 backlog CSV `B-thin` 段。
- 跨篇复用脚手架句（英文正文命中篇数）：
  - "20 years of production" 相关厂龄/出口声明：**133 篇**，58 种措辞，主体是同一段关于我们套话；
  - "we produce to SABS…" 标准适配套话：95 篇；
  - "for B2B buyers in Africa…" 地域开场：83 篇；
  - "standardized specifications that travel…"：76 篇；
  - "standards-based procurement requires…"：79 篇。
- 标题无重复；FAQ 样板引导句此前已登记在 `docs/gsc-dup-paragraph-2026-1126.csv`（B 线，不改 en）。

### 2.5 流程机制缺口

- TradeGo 的 launchd 任务里**没有** GSC/CTR 体检项（现有 plist 为 backlink、deploy-flush、ego-reap、offsite-guard、vercel 系列、web-leads）；`gsc-insight.mjs` 为手工按需运行。
- 没有按文章上线天数（第 5 天 / 第 14 天）的复盘口径；现有 GSC 快照停留在 2026-11-24，本地 `data/gsc-cache/2026-06-01.json` 为 mock，不作结论依据。

## 3. 结论：是否命中视频所说的问题

**部分命中，不能定性为惩罚性降权。**

- 命中：① 存在单日大批量发文（149 篇/12-04）；② 头部页面存在"进前十位但零点击"的摘要/意图错配；③ 全站零点击尾大（37.8% 曝光）；④ 有薄内容与跨篇套话复用；⑤ 缺第 5 天/第 14 天体检机制。
- 不命中/证据不足：① 跌量页面是否仍在收录、是否第 9–11 天规律性下跌——本轮未取索引覆盖与逐日曲线，不能套用视频结论；② batch-1204 仅约 12 天数据，未到第 14 天判定点；③ 老文章批次 CTR 同样偏低，问题是结构性的摘要/意图匹配与内容厚度，不是新批次单独被惩罚。

## 4. 本轮已落地（本地、只读/新增，不改文章事实内容）

1. 新增只读体检脚本 `scripts/gsc-ctr-health.mjs`：总量 / 按批次 CTR / 零点击页占比 / 前十位零点击词；`node scripts/gsc-ctr-health.mjs 30`，加 `--json` 落盘。API 请求带 45s AbortController 超时。
2. 定时体检任务：wrapper `scripts/ctr-health.sh`（CST 每日一遍，失败不写标记、下一小时重试，外层 90s 超时兜底）+ launchd `com.tradego.ctr-health`（StartInterval 3600，RunAtLoad false）；已载入并通过 `launchd-cst.py check`（PASS）。任务只读，不部署、不改文章。
3. 管线派单说明：`docs/geo-remediation-20261217/CTR-PIPELINE-BRIEF-20261219.md`（E1 摘要对齐 / E2 薄文处置 / E3 套话去重，含逐页意图缺口、红线、闸门、第 5 天/第 14 天复盘节奏、回滚方式）。
4. 证据快照：
   - `docs/geo-remediation-20261217/cohort-ctr-20261219.json`（批次归因）
   - `docs/geo-remediation-20261217/zero-click-query-pages-20261219.json`（词 × 落地页 × 本地标题描述）
5. 整改 backlog：`docs/geo-remediation-20261217/ctr-remediation-backlog-20261219.csv`（34 行：A 摘要改写 14、B 薄内容 15、C 套话去重 5）。

> 备注：落地时 GSC/Token 接口从本机暂时不可达（curl 直连 oauth2/searchconsole 均超时），体检任务已注册但首次成功取数要等网络恢复；成功才写 `data/ctr-health.last` 标记，失败不阻断、不标记。

**未改动任何文章 JSON**；本轮新增文件可直接删除回滚。文章内容改动继续走内容管线，不在本地凭模板编造。

## 5. 交内容管线的整改项（并入 #33 批次）

- **A 摘要/首段对齐**：对 backlog `A-snippet` 中位置 ≤10 的零点击词，改标题与首段承接查询意图（产品规格 / 采购供应 / 对比选型），不堆关键词、不改价格与年限口径；德语页标题源码已具备，先观察重抓。
- **B 薄内容**：15 篇 <800 词逐篇判独立检索价值——无独立价值的合并到相邻长文，有价值的补足至 ≥1200 词并补实体与 FAQ；10 篇 12-04 批次优先。
- **C 套话去重**：133 篇复用的厂龄/出口年限声明先核口径（工厂 2004 投产、自有品牌出口 2022 的表述需与实际一致），再逐篇弱化或替换为文章-specific 内容；其余 4 组脚手架句降重复度。
- **D 流程**：新文章上线第 5 天跑 `gsc-ctr-health.mjs` 拉出前十位零点击词；第 14 天再判一次去留；头一周曝光高峰不作为成绩依据；零点击尾未收窄前，不再追加同日大批量发文。

## 6. 风险与待补

- GSC 数据延迟 3 天；batch-1204 需在 2026-12-19 之后再取一次（满 14 天以上）复核曲线。
- 索引覆盖（已抓取未索引 / 重复规范 / 软 404）本轮未重取；11-24 快照显示 2144 页"已抓取-尚未编入索引"，属另一类问题，需线上 GSC 覆盖报告另核，不在本报告结论内。
- 历史残留查询 `屋面螺丝undername文件` 仅观察，不据此改源码。

## 7. 复核命令

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
node scripts/gsc-ctr-health.mjs 30          # 批次 CTR + 零点击词
python3 scripts/check-geo-readiness.py --json   # 既有 GEO 闸门基线
```

回滚：删除本轮新增的 `scripts/gsc-ctr-health.mjs` 与 `docs/geo-remediation-20261217/*20261219*` 文件即可；文章目录未被本轮改动，基线备份 `backups/articles-20261217-baseline/` 保持不动。

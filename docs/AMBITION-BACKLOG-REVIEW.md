# 积压事项 ÷30 复盘（Ambition / Backlog Review）

> 方法来源：Addy Osmani《Your Ambition is your Agent's Bottleneck》*scope it down to a prototype in 30 minutes*。
> 落地口径：每个大任务先切出一个 30 分钟内能产出、且有明确验证点的最小原型；其余按四类分流，不把"想做"当成"现在能做"。
> 复盘时间：2026-12-04　依据文件均为仓库内真实积压清单，未编造条目。

## ÷30 分流规则

| 分类 | 判定 | 去向 |
| --- | --- | --- |
| `now` 可执行 | 输入清楚、验证点可执行、有现成脚本/通道 | 排进批量流水线，先 3 篇样本 |
| `underspecified` 缺输入 | 卡点是上下文/决策依据不足，不是能力问题 | 先补信息、验收标准，再判能力 |
| `impossible` 当前过不去 | 试过且受能力/通道/额度/合规限制 | 进 `data/impossible-list.jsonl`，到期重跑 |
| `kill` 暂缓/淘汰 | 低价值、重复、下线候选 | 记淘汰原因，不占批次额度 |

## 现有积压逐条归类

### 1. 内容契约：单篇补齐（`docs/content-contract-backlog.md`）

- 条目：`south-africa-fasteners-china-import-guide` — 缺 faq 字段；FAQ 0 条（建议 ≥3）；英文正文 607 词 < 1600，中文 437 汉字偏薄（WARN）。
- **÷30 第一步**：30 分钟内先补 3 条本地化 FAQ（带验证点：每语种 q/a 不与 en 雷同、书写系统正确）；正文加厚走既有 `fill_body_zh.py` / 契约重建脚本，不堆在一次会话里。
- **分类**：`now`（FAQ 补齐）+ `underspecified`（正文加厚的目标词数与术语口径需先对齐）。
- 验证：`content_contract.py --write-baseline` 收窄基线；L1 `run-all.sh --fast` 退出码 0。

### 2. FAQ 多语种本地化（`docs/FAQ-LOCALIZATION-BACKLOG.md`）

- 规模：扫描 279 篇，受影响 169 篇；英文泄漏条目 ar 1031 / hi 971 / pt 917 / ru 917 / de 917 / es 915 / fr 915 / ja 910 / zh 734。
- **÷30 第一步**：不一次性承诺 9 语种全量；先取 3 篇样本，走既有 `i18n-minimax-section-translation` 单段通道规避 3 分钟超时，按 es/de/fr/pt → ar/ru/hi/ja/zh 顺序，每批 20 篇。
- **分类**：`now`（有通道、有判据、有批次节奏）；受 `quota` 约束（通道/免费额度），额度卡点已记台账 `imp-20261204-005`。
- 验证信号：回退/纠错率看返工与泄漏复扫；批次样本未过契约闸门不全量。

### 3. 语种混杂回扫（`docs/lang-mix-backlog-2026-1125.csv`）

- 规模：399 条数据行，ja/ru 段落残留拉丁词（如 tunisia、african-ftz 两篇的多个 section）。
- **÷30 第一步**：按语种分组，先处理 1 篇（tunisia-mediterranean-fastener-export-guide）的 ja/ru 段落回译，核对书写系统与词数；脚本复扫通过再推一批。
- **分类**：`now`（可脚本化扫描+定点回译）；回译质量不足的段落标 `underspecified`，补术语表后再译。

### 4. 孤立页内链（`docs/orphan-backlog-2026-1125.csv`）

- 规模：20 条；动作分两类——"人工确认后挂宿主"（19 条）与"内容重写或评估下线"（`frp-grp-composite-fasteners`）。
- **÷30 第一步**：先不批量挂链；挑 1 条宿主候选（建议词数与现链数已在表内）做人工确认样本，确认挂链规则后再批量。
- **分类**：`underspecified`（挂宿主需人工确认语义与锚文本，属决策依据不足，非 agent 能力卡点）；`frp-grp-composite-fasteners` 记 `kill` 候选，评估下线或重写，不占内链批次。

## 本次复盘结论

1. **可立即排批**：FAQ 本地化样本 3 篇、lang-mix 单篇回译、单篇 FAQ 补齐——都有现成脚本和验证点。
2. **先补输入**：orphan 挂宿主、正文加厚口径；补完再进流水线。
3. **已入台账的硬卡点**：出口风控、验证码、平台接口受限、免费额度；合规红线永久 `never`，不绕行。
4. **不照搬的部分**：原文的 10–100x 并行放量不适用本站——免费额度、发信上限、GA4 样本量与验证闸门都只支持小步快跑；每个批次先样本、看回退信号，再决定是否加下一个"零"。

## 后续节奏

- 每周复盘一次 backlog：新条目先 ÷30 归类；到期台账条目批量重跑（`scripts/impossible-list.py due`）。
- 批量任务保持"先 3 篇样本 → 回退可控 → 全量"；kill 候选归档原因，不重跑同一变体。

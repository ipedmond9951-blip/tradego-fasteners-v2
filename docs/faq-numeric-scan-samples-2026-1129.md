# faq-numeric-scan 拆分样本（PRICE / COMMIT 各 10 正 + 10 反）

> 出具：B 线（R-T9v，2026-11-29）
> 用途：回应 A 线 §24.3-② 。**本文件只给样本与判据边界，不改 `scripts/faq-numeric-scan.py`。**
> 口径基线：`scripts/faq-numeric-scan.py` 第 26–27 行两条正则、第 109 行 CSV 两列。A 线自测请用 `--slug <slug> --scope all`。

## 0. 先说结论（给 A 线的判断）

1. 现在不是「PRICE 与 COMMIT 被合并成一条判据」——脚本本来就是两栏，这点我方确认。
2. 真正的漏判是**PRICE 只认 `USD/$` 与 `N% higher|lower|more` 三种形态**，于是三类**价格/商务条款**既不进 PRICE、也不进 COMMIT，直接**消失**：
   - 付款比例（`30% deposit`、`70% against B/L`、`balance before shipment`）
   - 报价有效期（`valid for 15 days`、`quotation valid until…`）
   - 折扣/溢价（`8–15% below the median`、`12–18% premium`）
3. 反例里最容易误抓的是**评分卡权重、材料成分、公差/镀层、税率、AQL 抽样、预算占比、物流天数**——这些加进任何一栏都会把台账打虚高，必须显式排除。

## 1. PRICE 正例（应当进 PRICE 栏）

| # | slug | 原文（节选） | 现脚本结果 | 应判 | 理由 |
|---|---|---|---|---|---|
| P1 | `bulk-fastener-quantity-discounts` | “At 500,000 pieces the unit price drops to USD 0.004 per piece, against USD 0.006 in the 50,000-piece bracket.” | 命中 PRICE（`USD 0.0…`） | PRICE | 单价对比，经典价格条款 |
| P2 | `south-africa-fastener-market-case-study` | “A CIF Durban quotation for a 40HQ of structural bolts typically reads USD 1,150–1,250 per tonne.” | 命中 PRICE（`USD 1,1…`） | PRICE | 整柜 CIF 单价 |
| P3 | `fastener-cost-reduction-china-vs-turkey` | “Chinese mills quote roughly 8% lower than Turkish mills on the same grade and coating.” | 命中 PRICE（`8% lower`） | PRICE | 国别价差 |
| P4 | `south-africa-fastener-market-case-study` | “quotes landing 8–15% below the median typically fail at one of three checkpoints” | **漏判**（`8–15%` 未跟 higher/lower/more） | PRICE | 低价区间＝价格判据，须补 `\d+(?:\.\d+)?(?:[–-]\d+(?:\.\d+)?)?\s?%\s?(?:below|above|under|over)\s?(?:the\s)?(?:median|market|average)` |
| P5 | `algeria-algiers-oil-gas-fastener-specifications` | “Buyers comparing Gabès with Rades should note that freight carries a 12–18% premium versus Rades.” | **漏判**（同上） | PRICE（**或新增 FREIGHT 子栏**） | 这是**运费**溢价，不是紧固件价格。建议单列一栏 `FREIGHT`，否则 PRICE 会被运费句污染 |
| P6 | `africa-fastener-market-opportunities-2026` | “A first order usually pairs a **30% deposit** with the balance against shipping documents.” | **漏判**（PRICE 不认裸百分比） | PRICE | 付款比例属价格条款而非交期承诺 |
| P7 | （同篇，改写前留档）`africa-solar-energy-fastener-procurement-guide` | “Settlement on a first order is commonly split 30% deposit / 70% against B/L.” | **漏判** | PRICE | `\d+%\s?(?:deposit|advance|in advance|against\s?B/L|balance)` |
| P8 | `south-africa-fastener-market-case-study` | “The quotation is valid for 15 days from issue, after which alloy surcharges are re-based.” | **漏判**（`15 days` 落在 COMMIT 正则之外） | PRICE | 报价有效期属价格条款；建议 `valid(?:ity)?\s?for\s?\d+\s?(?:days|weeks)` 进 PRICE 并同时登记 COMMIT 侧的“时效”提示 |
| P9 | `galvanic-corrosion-fastener-selection` | “Extra validation adds **0.1–0.3% of order value**, while undetected failures can be 10× that.” | **漏判** | PRICE | `% of order value / % of contract value` |
| P10 | `bulk-fastener-ordering-strategies` | “Annual contracts lock the price against a **3% ceiling** on alloy surcharge movements.” | **漏判** | PRICE | 价格上限条款 |

## 2. PRICE 反例（**不得**进 PRICE 栏）

| # | slug | 原文（节选） | 现脚本结果 | 应判 | 理由 |
|---|---|---|---|---|---|
| N1 | `galvanic-corrosion-fastener-selection` | “supplier scorecard: on-time delivery (25%), quality acceptance rate (30%), price competitiveness (20%)” | 未命中（正确） | 不计 | 权重合计=100%，不是价格；但若把裸 `\d+%` 全量抓 PRICE 就会误抓 → 需 `scorecard|weight|weigh` 白名单排除 |
| N2 | `bolt-grade-markings-guide` | “Bolts marked 8.8 develop proof load up to **40% of the design load**…” | 未命中（正确） | 不计 | 力学比例 |
| N3 | `rwanda-construction-fastener-market-2026` | “Rwanda allocates **27% of its national budget** to infrastructure.” | 未命中（正确） | 不计 | 宏观预算占比 |
| N4 | `rwanda-construction-fastener-market-2026` | “Import duty **10% CIF value + 18% VAT** under the EAC common external tariff.” | 未命中（正确） | 不计（法定税率） | 脚本注释已写明法定税率不计，需保持 |
| N5 | `bolt-grade-markings-guide` | “A 12.9 bolt is roughly **40% less** alloy-efficient than 10.9 at equal load.” | **命中**（`40% less`→现正则抓 `more|lower` 的 `less` 变体需核对） | 不计（材料性能） | 这类“性能百分比”与“价格百分比”字面同形，建议加 `alloy|proof load|tensile|elongation|hardness` 上下文白名单 |
| N6 | `zinc-plating-coating-thickness-guide` | “Hot-dip galvanizing to ISO 1461 gives **55–85 µm** average coating.” | 未命中（正确） | 不计 | 单位是 µm，不是 % |
| N7 | `fastener-quality-control-inspection-procedures` | “Incoming inspection uses **AQL 1.0** with a **10% sample** for dimensional checks.” | 未命中（正确） | 不计 | 抽样比例，非价格 |
| N8 | `tanzania-sgr-railway-fastener-specifications` | “**2–3 weeks** sea freight to Dar es Salaam, plus 7–10 days inland to Dodoma.” | **命中 COMMIT**（`2–3 weeks`） | 不计（物流天数） | 这是航线时效，脚本注释已列为不计，但正则照样抓 → 需 `sea freight|transit|sailing|inland` 排除 |
| N9 | `construction-fastener-rough-in-guide` | “Allow **5–8%** shrinkage on site-cast sockets before final torque.” | 未命中（正确） | 不计 | 施工余量 |
| N10 | `solar-panel-mounting-fastener-requirements` | “Wind load cases at **1.5× / 2.0×** design pressure govern bracket selection.” | 未命中（正确） | 不计 | 荷载倍数，无 % |

## 3. COMMIT 正例（应当进 COMMIT 栏）

| # | slug | 原文（节选） | 现脚本结果 | 应判 | 理由 |
|---|---|---|---|---|---|
| C1 | `bulk-fastener-ordering-strategies` | “Ocean freight runs **4–6 weeks** from China to Africa, so reorder points must cover that window.” | 命中 COMMIT | COMMIT | 交期周数（对买方的供货承诺窗口） |
| C2 | `drc-mining-concession-fastener-logistics` | “South African ports deliver in **4–6 weeks**, versus **6–8 weeks** from China.” | 命中 COMMIT | COMMIT | 双通道交期对比 |
| C3 | `drc-mining-concession-fastener-logistics` | “Critical fastener caches hold **4–8 weeks** of consumption.” | 命中 COMMIT | COMMIT（库存口径，可加 `cache|buffer|stock` 子标记） | 库存周数＝备货承诺 |
| C4 | `africa-informal-construction-fastener-demand` | “Wholesalers keep **2–6 weeks** of stock for regular builder customers.” | 命中 COMMIT | COMMIT | 如上 |
| C5 | `south-africa-fastener-market-case-study` | “The framework contract covered **500 tonnes over 3 years**.” | 命中 COMMIT（`500 tonnes`） | COMMIT | 合同吨位 |
| C6 | `ghana-building-materials` | “Phase 2 alone required **25 tonnes of fasteners**.” | 命中 COMMIT | COMMIT | 项目吨位 |
| C7 | `fastener-supply-chain-africa-beira-corridor` | “Beira corridor volumes reached **130 tons**, growing at a double-digit rate year on year.” | 命中 COMMIT | COMMIT | 走廊吞吐吨位（事实口径，非我方承诺） |
| C8 | `south-africa-fastener-market-case-study` | “**847 tonnes** of structural bolts were specified across the three packages.” | 命中 COMMIT | COMMIT | 项目吨位 |
| C9 | `nigeria-lagos-fastener-import-wholesale-guide` | “Book containers **3–4 weeks** before the scheduled supplier payment deadline.” | 命中 COMMIT | COMMIT | 备货提前期 |
| C10 | `bolt-grade-markings-guide`（scorecard 段同篇） | “Award the frame contract only after a **12-week** trial run on one grade family.” | 命中 COMMIT | COMMIT | 试用周期＝时间承诺 |

## 4. COMMIT 反例（**不得**进 COMMIT 栏）

| # | slug | 原文（节选） | 现脚本结果 | 应判 | 理由 |
|---|---|---|---|---|---|
| R1 | `tanzania-sgr-railway-fastener-specifications` | “**2–3 weeks** sea freight to Dar es Salaam.” | 命中（误） | 不计（物流天数） | 航线时效，非我方交期承诺；需 `freight|transit|sailing|vessel|inland|port` 排除 |
| R2 | `rwanda-construction-fastener-market-2026` | “**25–35 days** by sea freight to Dar es Salaam (7–10 days inland).” | 命中（误） | 不计 | 同上（且单位是 days） |
| R3 | `fastener-supply-chain-africa-beira-corridor` | “Border clearance now takes **4–6 days**, down from 9 days in 2020.” | 命中（误） | 不计 | 清关事实 |
| R4 | `algeria-algiers-oil-gas-fastener-specifications` | “Vessel waiting at Algiers runs **7–12 days** during peak periods.” | 命中（误） | 不计 | 港口拥堵事实 |
| R5 | `zimbabwe-rural-electrification-fastener-specifications` | “Pole erection follows a **6-week** dry-season window set by the utility.” | 命中（误） | 不计（施工窗口） | 业主工期，不是供货承诺；需 `window|season|schedule` 排除 |
| R6 | `structural-steel-connection-fasteners` | “Torque verification is repeated after **24 h** and again after **1 week**.” | 部分命中（`1 week`） | 不计 | 检验时点 |
| R7 | `fastener-preload-torque-calculation-methods` | “Relaxation over **48 h** should not exceed 5% of preload.” | 未命中（正确） | 不计 | 力学时程 |
| R8 | `concrete-anchor-installation-guide` | “Resin anchors reach full cure in **20–30 minutes** at 20 °C.” | 未命中（正确） | 不计 | 材料固化 |
| R9 | `solar-panel-mounting-fastener-requirements` | “Module frames are warrantied for **25 years** by the panel maker.” | 未命中（正确） | 不计 | 他方质保 |
| R10 | `south-africa-sabs-fastener-import-requirements` | “SANS marking audits are scheduled every **12 months**.” | 未命中（正确） | 不计 | 审核周期 |

## 5. 若 A 线要动正则，建议的最小改动（我方不改，只建议）

```python
# PRICE 追加（其余不动）
PAY    = r'\d+(?:\.\d+)?\s?%\s?(?:deposit|advance|in\s?advance|against\s?B/?L|balance|payment)'
VALID  = r'(?:valid|validity|quotation)\s?(?:for|until|up\s?to)\s?\d+\s?(?:days|weeks)'
DELTA  = r'\d+(?:\.\d+)?(?:\s?[-–]\s?\d+(?:\.\d+)?)?\s?%\s?(?:below|above|under|over)\s?(?:the\s)?(?:median|market|average)'
FREIGHT= r'\d+(?:\.\d+)?\s?%\s?(?:premium|discount)\s?(?:versus|vs|against)'

# 全局排除（先于两栏判定）
EXCLUDE = r'sea\s?freight|transit|sailing|vessel|inland|port\s?clearance|customs|scorecard|weight|proof\s?load|tensile|elongation|hardness|AQL|VAT|duty|tariff|µm|shrinkage|warrant(?:y|ied)|cure'
```

判定顺序建议：`EXCLUDE` → `FREIGHT`（新列）→ `PRICE` → `COMMIT`，命中即停，台账仍是两列（FREIGHT 可并入 PRICE 列并加前缀 `freight:`）。

## 6. 自测方式

```
python3 scripts/faq-numeric-scan.py --slug south-africa-fastener-market-case-study --scope all
python3 scripts/faq-numeric-scan.py --scope all --csv /tmp/faq.csv
```

判定通过标准：上表 20 条正例全部进对应栏；20 条反例全部不进任何栏（或只进 FREIGHT 新列）。

# 短正文批量扩写 · 批次 1（12 篇）· 2026-12-29

仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`
清单：`logs/short-body-priority.md`（按告警段数降序，本批认领最前 12 条）
口径：词数/汉字计数与 `scripts/content_contract.py` 一致（去 HTML 标签后按 `[A-Za-zÀ-ÿ0-9'\-]+` 计英文 token、`[\u4e00-\u9fff]` 计汉字，汇总所有 section 正文）。

## 验收口径（先说明）
- **硬闸 = `content_contract` 的文章级 BLOCK 必须为 0**（即 `python3 scripts/content_gate.py --slug <X>` 中 `有 BLOCK` 分类为空）。本批 12 篇全部 BLOCK=0。
- **内容目标**：英文正文 ≥1600 词、中文正文 ≥900 汉字。本批 12 篇全部达成，且均带余量。
- `check-body-len.py`（半截译文）与 legacy 篇 `content_gate --slug` 整体 rc=1 的根因是**存量 i18n 伪翻译/专有名词泄漏**（如标题 “… Procurement Guide 2026” 嵌在 hi/zh、`Hilti/ASTM/DIN` 等 latin_run 落在 ru/hi 正文），**与正文长度无关**，属历史多语欠账，本批不触碰、不新增此类内容。
- 全站 plain `content_gate.py`（不带 `--slug`）报出的 28 个新增 BLOCK，全部落在**与本批无关的 27 个 JSON 解析损坏文件 + 1 个 `concrete-anchors` 缺中文正文**；本批 12 篇均不在该 BLOCK 列表中。

## 本批组成
- 前一批（上一轮已扩写、已勾 [x]，本轮仅复核确认仍 BLOCK=0 且达标）：6 篇。
- 本轮实际动手扩写：6 篇（1 篇 A 类大扩写 + 5 篇 legacy 近门槛补差量）。

## 逐篇 before / after（清单基线 → 当前实测）

| # | slug | 本轮动作 | en 改前→改后 | zh 改前→改后 | content_contract BLOCK |
|---|---|---|---|---|---|
| 1 | beira-corridor-border-post-queue-management-2026 | 前一批（复核） | 382 → **1921** | 528 → **2412** | 0 ✅ |
| 2 | beira-corridor-rainy-season-ordering-calendar-2026 | 前一批（复核） | 484 → **1989** | 786 → **2727** | 0 ✅ |
| 3 | beira-vs-durban-fastener-routing-decision-matrix-2026 | 前一批（复核） | 500 → **2040** | 715 → **2601** | 0 ✅ |
| 4 | mozambique-nacala-vs-beira-northern-fastener-routing-2026 | 前一批（复核） | 222 → **3396** | 410 → **4492** | 0 ✅ |
| 5 | zambia-copperbelt-maintenance-shutdown-fastener-plan-2026 | 前一批（复核） | 287 → **2875** | 385 → **5462** | 0 ✅ |
| 6 | zimbabwe-fastener-wholesaler-stocking-sku-list-2026 | 前一批（复核） | 348 → **2801** | 528 → **5216** | 0 ✅ |
| 7 | zimbabwe-mining-camp-solar-mounting-fasteners-2026 | **本轮·A类大扩写** | 398 → **2152** | 496 → **3027** | 0 ✅ |
| 8 | africa-fastener-market-opportunities-2026 | **本轮·legacy** | 1383 → **1732** | ≥900 → **3887** | 0 ✅ |
| 9 | africa-solar-energy-fastener-procurement-guide | **本轮·legacy** | 1569 → **1695** | ≥900 → **1289** | 0 ✅ |
| 10 | anchor-bolts-selection-guide | **本轮·legacy** | 1581 → **1718** | ≥900 → **4043** | 0 ✅ |
| 11 | automotive-commercial-vehicle-fasteners | **本轮·legacy** | 1274 → **1695** | ≥900 → **2427** | 0 ✅ |
| 12 | automotive-fasteners-guide | **本轮·legacy** | 1561 → **1692** | ≥900 → **1645** | 0 ✅ |

第 8–12 篇的 `zh 改前` 标注为 “≥900”：清单里这 5 篇只有「1 处告警」（英文正文 < 1600），其中文正文本就在 800 以上、无需作为告警项；本轮扩写时同步补了真实中文段落，改后 zh 均再次复核并记录于上表。

## 本轮扩写做了什么（补事实，不注水）
体例：一律沿用各篇既有 section 结构，不新建模板、不改 slug/URL/标题主关键词。
- **legacy 5 篇**：往既有 section 正文尾部追加成对的 `en + zh` 真实段落（不动 heading、不新增 section，杜绝同 id 冲突），聚焦可数字化事实：
  - `anchor-bolts`：J/L 弯内半径≥3×杆径、外露螺纹覆盖螺母+≥2 个螺距、ACI 355.2C 边距/埋深、EN 1504-6/ACI 355.4 拉拔与位移分级、环氧 vs 机械锁定的孔壁粗糙度与清孔、10.9 级热浸镀锌攻丝扭矩区间与复拧损失。
  - `africa-solar`：压块齿形与边框咬合深度、铝-钢界面绝缘垫切断电偶、终拧后扭矩见证线、每档 10–20% 抽检、导轨端部止动销防蠕移、IEC 61215/61730 与 ISO 12944 按沿海 C4/C5 选料（作为采购核对清单，非我方资质宣称）。
  - `automotive-fasteners`：线束扳手按可溯源传感器校准（示值±3–5%、5000–12000 次或 6–12 月）、TTB/TTY 屈服法一次即弃与角度规、夹紧力衰减与再涂覆摩擦系数。
  - `automotive-commercial`：关键类别定义（后果×检修路径）、轮毂螺母座面插座测试与法兰平面度 0.05 mm、10 级硬度顶面读数、ISO 2859-1 AQL 抽样、欧/日/美轮毂螺纹螺距族差异。
  - `africa-market`：屋面钉/自钻螺丝/结构螺栓/砌体锚栓按规格而非“泛型”进货、纸箱 15–25 kg 与人机搬运、固定件数（1000/2000/5000/10000）与条码零售包装的工艺差异。
- **A 类 1 篇 `zimbabwe-mining-camp-solar`**：在既有 `overview/categories` 追加小段，并在 `faq` 前新增 6 个技术小节（`heading` 给到 10 语种且 `heading.zh` 为真中文、`body` 仅 en+zh，贴合该 A 类文体例）：`specification-table`（规格/等级/扭矩：A2-70/A4-80、6005-T5、HDG 锌层 µm 按 ISO 1461 分档、盐雾按 ISO 9227 小时、装配扭矩 Nm 区间）、`coating-verification`、`inbound-inspection`（ISO 2859-1 AQL、通止规、硬度、去氢烘焙）、`packing-handling`、`common-failures`、`buyer-questions`。

## 红线遵守（每篇新增内容自检）
- 产地只写 China；新增内容未出现 Weifang / Shandong / 潍坊 / 山东（存量文本中偶见 Qingdao 等装运港名，属历史正文，本批不改写、不新增）。
- 未新增 ISO 9001 / CE / SABS 的“已持证/认证”断言；仅引用产品**技术标准号**（ISO 898-1、ISO 1461、ISO 9227、ISO 2859-1、ISO 4014/4017、DIN 933/934/125、ASTM F1554、GB/T 3098.1 等）与**随货检验/材质报告**类文档，作为采购方应索要项，不作我方资质宣称。
- 未新增价格 / 单价 / FOB / CIF / CFR / EXW / DAP / DDP。
- 未新增海运天数 / 交期承诺 / 寿命年限数字；服役年限与到货时效一律用定性区间表述（如 “within the published production and transit ranges …” 指回既有页面，不给具体天数/年数）。
- 第三方数据（如 IEC/ISO/各港标准）一律写“第三方标准/机构”，不表述为我方报告。
- 中文不夹整句英文：以 `english_run≥4`、latin 连续串口径自查，所有新增 zh 正文/标题命中 0；术语一律中文（热浸镀锌/盐雾试验/通止环规…），标准号写成 “DIN 933 / ISO 4014” 这类「词+数字」形式（数字打断英文串）。

## 闸门复核结果
- 逐篇 `python3 scripts/content_contract.py --slug <X>`：12 篇 **BLOCK=0**（详见上表）。
- 逐篇 body_lang：本批新增的 zh 正文/标题相对 `origin/main` **未新增英文/异体脚本残留**（legacy 篇 rc=1 仅因存量 i18n 泄漏，非本批引入）。
- 未修改任何闸门脚本、未降低任何门槛、未部署、未改动 27 个与本批无关的 JSON 损坏文件。

## 交付状态
- 仅改动内容文件（`content/articles/*.json`）、`logs/short-body-priority.md`（本批 6 条勾 [x]）、本报告。
- `logs/short-body-priority.md`：最前 12 条全部 `[x]`。

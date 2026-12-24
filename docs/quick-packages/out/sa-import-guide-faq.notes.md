# PKG-2026-12-04-01 · 南非进口指南 FAQ 草稿 · 出处与自查笔记

- 文章：`content/articles/south-africa-fasteners-china-import-guide.json`（slug 与 patch 顶层 key 一致）
- 产物：`docs/quick-packages/out/sa-import-guide-faq.patch.json`（本文件为其对应笔记）
- 状态：仅草稿。未运行 `faq_add.py`，未改文章/脚本，未 git，未部署。

## 逐条出处

### FAQ 1 — 本地进口商 vs 中国直发
- 问：Should a South African buyer buy from a local importer or order a container direct from China?
- **出处：`sections[0]`（id=`market-overview`），第 1 段**
- 用到的原句要点：
  - "a buyer here is choosing between two supply models rather than between two prices"
  - 本地进口商/批发商库存："priced for immediate delivery and carrying the importer's risk on grade and documentation"
  - 中国工厂/贸易商直发："priced lower and carrying the buyer's own risk on everything that happens between the mill gate and the port of entry"
- 状态：有直接依据。

### FAQ 2 — 中国直发常见失误与规避
- 问：What most often goes wrong with fasteners shipped direct from China, and how is it avoided?
- **出处：`sections[1]`（id=`china-import`），第 2、3 段**
- 用到的原句要点：
  - 失误清单（第 2 段）：grade 与标记不符、镀层比样品薄、每箱数量少几件、文件对应的批次与实发不符
  - 归因（第 2 段）："failures of the order being written loosely and inspected too late"
  - 规避（第 3 段）：写明 standard、property class/grade、coating 及厚度范围、marking、packing count；需要 mill certificate 或第三方检验时"at quotation stage rather than at shipment"
- 状态：有直接依据。

### FAQ 3 — 高风险用途的额外验证与成本
- 问：What extra checks do high-risk applications need, and what do they cost?
- **出处：`sections[3]`（id=`faq`）的 `body.en`，"For high-risk applications ..." 一句**
- 用到的原句要点：
  - 适用：load-bearing structural、pressure vessels、mining、marine
  - 验证：fatigue testing、salt-spray testing (ASTM B117)、torque-tension testing、post-installation inspection
  - 成本："0.1-0.3% of order value"；未检出的质量损失 "10-100x the order value"
- 状态：有直接依据。注意该句在 s3 的 `body.en`，不在 `faqItems` 里。

## UNSUPPORTED
无。三条均在 s0–s3 正文找到直接依据，无残留。

## 红线自查（任务包 §5）
1. 未修改 `content/articles/**`、`scripts/**`：已用 SHA-256 前后比对文章与 `faq_add.py`，一致。
2. 未运行 `faq_add.py --apply`，未写入任何文章 JSON。以内存模拟方式复刻其去重逻辑，未调用脚本。
3. 未编造价格、MOQ、交期、认证、标准号、船期、库存数量。答案中的数字仅有 `0.1-0.3%`、`10-100x`、`ASTM B117`，均逐字出现在 s3 正文；已用脚本核对"答案里的每个数字都在 s0–s3 正文中出现"。
4. 未出现公司自身年限表述，未出现"20 年制造并出口"类说法，也未写 2004/2022。
5. 未提及美国发货地，未触碰其他仓库、VPS、git、Vercel。
6. 除两个产物外未新增文件（`out/` 目录本就存在且为空）。

## DoD 核对
1. patch.json 可被 `json.load` 解析，slug 正确，恰好 3 条 `[q, a]`：通过。
2. 本笔记逐条给出 section 出处，无 `UNSUPPORTED`：通过。
3. 每条答案可在正文找到依据：通过。
4. 红线检查：通过。

## 需要验收方注意的 4 点
1. **落库会是空操作。** 该文章 `sections[3].faqItems` 已有 5 条（品类、边境、关税、需求城市、质量标准）。`faq_add.py` 的规则是"已有 ≥3 条的不动"，所以按现状对本 patch 执行 `--apply`，会新增 0 条。我在内存里模拟过：existing=5 → would add 0。如需真正加入这 3 条，需要验收方先决定替换或扩容，或调整脚本；这超出本轮范围，我没有动。
2. **与现有 FAQ 的重叠。** 3 条的问句与现有 5 条均不重复。但 FAQ 3 与现有第 5 条（质量标准）的末句有部分重叠，现有那条写了 "high-risk applications add ASTM B117 salt-spray and post-installation inspection"。本条的新增内容是疲劳测试、扭矩-张力测试和 0.1-0.3% / 10-100x 的成本对比。验收方可酌情取舍。
3. **只有英文。** 按任务包，patch 只含英文问答。现有 5 条已有 10 语种，新增项经 `faq_add.py` 落库后只有 `en` 键，需走后续本地化批次。
4. **未采用的正文事实。** 正文里还有关税 10–20%、ISO 4017/4032、SANS 1195，但任务包 §4 的可用事实清单没列它们，且现有 FAQ 已覆盖，所以我没有写入。

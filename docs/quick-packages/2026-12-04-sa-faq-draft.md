# 任务包 PKG-2026-12-04-01：为南非进口指南起草 3 条英文 FAQ（仅草稿，不落库）

- 发包对象：本机 AWS Quick（桌面会话，设备 Python 只读 + 草稿写盘）
- 发包时间：2026-12-04
- 仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`
- 验收方：Doubao（本代理）；Quick 只产出草稿，**不执行落库**

## 1. 任务目标

为文章 `content/articles/south-africa-fasteners-china-import-guide.json` 起草 **3 条英文 FAQ 问答**，写成可被 `scripts/faq_add.py` 消费的 patch 草稿。本轮只做草稿与事实核对，不修改文章本体。

## 2. 输入（只读）

- 文章：`content/articles/south-africa-fasteners-china-import-guide.json`
- 重点阅读 `sections[0..3]` 的 `body.en`；事实只能来自这些段落。
- 参考既有 FAQ 写法：`content/articles/drc-kolwezi-fastener-stockist-network-2026.json` 中 `faqItems` 的问答语气（采购方视角、答案 1–3 句、不堆参数）。

## 3. 产出（只允许写这两个文件）

### 3.1 `docs/quick-packages/out/sa-import-guide-faq.patch.json`

结构必须与 `scripts/faq_add.py` 的 patch 格式一致：

```json
{
  "south-africa-fasteners-china-import-guide": [
    ["<English question?>", "<English answer.>"],
    ["<English question?>", "<English answer.>"],
    ["<English question?>", "<English answer.>"]
  ]
}
```

- 顶层 key 必须等于上述 slug；数组恰好 3 条；每条是 `[string, string]`。
- 问答一律英文；本轮不做其他语种（本地化由后续流水线处理）。
- 问句不重复；答案 1–3 句，简洁直接。

### 3.2 `docs/quick-packages/out/sa-import-guide-faq.notes.md`

逐条注明：每条 FAQ 取自哪个 section 索引、用到的原句/事实要点；若某条在正文里找不到直接依据，标注 `UNSUPPORTED` 并删除该条，不要硬写。

## 4. 可用事实（限于正文已出现的口径）

- 南非是紧固件进口市场；采购方在两种供应模式间选择：本地进口商/批发商库存（即期交货，质量与单证风险在进口商）vs 中国工厂/贸易商直发整柜（价格更低，工厂大门到入境港之间的风险由买方承担）。
- 中国供应的优势是品类组合：一单可含 hex bolts、socket products、anchor bolts、self-drilling screws、washers、nuts。
- 集装箱进口三大门户：Durban（最大箱量，公路/铁路供 Gauteng 工业带）、Cape Town（西开普）、Ngqura（近 Port Elizabeth，服务东开普汽车集群）；Richards Bay 是散货港，不是集装箱门户。
- 高风险用途（结构承重、压力容器、矿山、船舶）补充验证：疲劳测试、盐雾测试（ASTM B117）、扭矩-张力测试、安装后检验；额外验证成本约为订单货值的 0.1–0.3%，未检出的质量损失可达货值 10–100 倍。

## 5. 禁止事项（硬红线）

1. **不得修改** `content/articles/**`、`scripts/**`、配置、规则文件或其他任何文章。
2. **不得运行** `scripts/faq_add.py --apply`，不得把 FAQ 写进文章 JSON。
3. 不得编造：价格、MOQ、交期、认证、标准号、船期、库存数量；正文没写的一律不写。
4. 对外口径：工厂 2004 年起生产，出口主体 2022 年成立；**禁止**出现 "20 年制造并出口" 类表述；本轮草稿尽量不涉及公司自身年限表述。
5. 不得伪造美国发货地；不得触碰其他仓库、VPS、git commit/push、Vercel 部署。
6. 除第 3 节两个产物文件外，不在仓库里新增其他文件。

## 6. 完成判据（DoD）

1. `patch.json` 可被 `json.load` 解析；slug 正确；恰好 3 条 `[q, a]`。
2. `notes.md` 逐条给出 section 出处；无 `UNSUPPORTED` 残留。
3. 每条答案都能在正文找到依据；无第 5 节禁止项。
4. 完成后回报：写出的两个文件路径、每条 FAQ 的出处 section、自查命中的红线检查结果。

## 7. 验收方后续动作（不在本轮 Quick 范围内）

- 对照正文复核事实与口径 → 通过后由本代理运行 `faq_add.py` 落英文问答 → 再走 FAQ 多语种本地化批次。

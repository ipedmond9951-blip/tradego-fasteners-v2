# faq-numeric-scan 四级口径（2026-11-29，B 线定给 A 线）

> 用途：A 线升级后的 `faq-numeric-scan.py` 首跑自亮 **PRICE 5 / FREIGHT 1 / COMMIT 4**，等本线定口径才能改稿。本文给"**哪一类保留、哪一类改成结构表述、哪一类必须删**"，每条附正例/反例，A 线照此改稿即可，不需要再问。
> 判定顺序（不可颠倒）：**EXCLUDE → FREIGHT → PRICE → COMMIT**。命中前者即不再进后三栏。

## 0. 一句话结论

| 类别 | 处置 | 理由 |
|---|---|---|
| **EXCLUDE** | **原样保留**（不算债） | 属"物理/法理常数或用户自有口径"，不是对客户的商业承诺 |
| **FREIGHT** | **保留但改口径**：写成"区间 + 触发条件 + 谁承担"，不写单点报价 | 运费随航线/季节/柜型波动，写死等于承诺 |
| **PRICE** | **删数字，改结构表述**（成本构成 + 驱动因素 + 比较前提） | 无实时报价数据源，金额一写就是不可追溯的价格承诺 |
| **COMMIT** | **删数字，改流程表述**（"按订单确认""以合同为准"） | 付款比例/交期/MOQ/吨位是合同条款，页面不得代签 |

## 1. EXCLUDE（保留，不判债）

**定义**：与本公司报价/承诺无关的客观常数或**读者自有**的工程口径。

正例（保留）：
- 航线时效：`Shanghai→Mombasa 直航约 25–30 天`（行业共性 transit time）
- 整柜载重：`40HQ 有效载重约 26 吨 / 容积约 76 m³`
- 法定税率/罚则/有效期：`VAT 16%`、`customs penalty up to 3x duty`、`SABS 证书有效期 12 个月`
- TEU/柜型单位：`1×40HQ = 2 TEU`、`20GP/40GP/40HQ`
- 工程性能比：`proof load = 0.9 × yield`、`preload ≈ 70% of proof load`
- 自有评分权重（**买家侧**工具）：`on-time delivery 25% / quality 30% / price 20%`（这是给读者打分的模板，不是我们的条件）
- payload/transit 这类结构参数：`payload 26 t`、`transit 28 days`

反例（不该进 EXCLUDE）：
- `Our lead time is 25 days`（是我们的交期 → COMMIT）
- `FOB Shanghai USD 1,150/ton`（是我们的价 → PRICE）
- `30% deposit`（是我们的付款条件 → COMMIT）

**判定要点**：主语是"行业/法规/物理/读者"，则 EXCLUDE；主语是"我们/TradeGo/本厂/订单"，则进后三栏。

## 2. FREIGHT（保留但改口径）

**定义**：**运费**本身（海运费、港到门、内陆拖车），不含货值。

正例（按此写法保留）：
- `海运运费随航线与季节波动，通常按 40HQ 计；具体金额在下单时按当期运价确认`（区间+触发条件+责任方）
- `CIF 报价含海运费与保险，运费按装运港当期运价计`

反例（必须改）：
- `Freight to Dar es Salaam is USD 1,800 per 40HQ`（单点报价 → 改"按当期运价确认"）
- `DDP price includes USD 300 inland trucking`（把运费镶嵌进单价 → 拆成结构表述）

**与 PRICE 的边界**：**只谈运费**（不含货值）→ FREIGHT；**运费+货值一起给总价**→ PRICE（整柜总价）。

## 3. PRICE（删数字，改结构）

**定义**：任何指向**我方货价**的金额：单价、吨价、整柜总价、成本加成。

正例（改成这样）：
- `报价由四段构成：基价（按钢种/规格/表面处理）+ 包装 + 内陆运输 + 单证；实际金额以询盘回复为准`
- `价格主要由钢、锌、能源三类输入驱动；比较须同规格、同 Incoterm、同包装`

反例（必须删数字）：
- `USD 0.045/pc for M8×30 galvanized`（单价）
- `USD 1,180/ton FOB Tianjin`（吨价）
- `USD 28,500 per 40HQ mixed container`（整柜总价）
- `our cost plus 12% margin`（成本加成）

**判定要点**：出现 `USD/$/€` **且** 与 `pc/kg/ton/container/柜` 组合、且主语可归到我方 → PRICE。

## 4. COMMIT（删数字，改流程）

**定义**：构成合同义务的商业条件：付款比例与里程碑、交期周数/天数、MOQ、吨位承诺。

正例（改成这样）：
- `付款条件按订单确认（常见为分段支付，具体比例以合同为准）`
- `交期在订单评审后确认；常规规格通常为数周，旺季需预留排产窗口`
- `MOQ 按规格与包装方式确定，混装可协商`

反例（必须删数字）：
- `30% T/T deposit, 70% against B/L copy`（付款比例）
- `Lead time: 20–25 days after deposit`（交期）
- `MOQ: 5 tons per size`（MOQ 吨数）
- `we commit 12 containers per month`（吨位/产能承诺）

**判定要点**：数字后面跟的是**我方履约**（付款、交货、起订、产能）→ COMMIT。

## 5. 给 A 线的最小正则草案（仅作分类提示，不替代人工判读）

```
EXCLUDE  : (transit|sailing)\s*(time)?[^\n]{0,20}\d+\s*(days?|週|天) |
           (40HQ|40GP|20GP|TEU)[^\n]{0,20}\d+\s*(t|m³|CBM) |
           (VAT|duty|penalty|validity)[^\n]{0,20}\d+ |
           (proof load|preload)[^\n]{0,20}\d+\s*% |
           (25%|30%|20%|15%|10%)[^\n]{0,20}(delivery|quality|price|response|documentation)
FREIGHT  : (freight|ocean freight|inland|trucking|CIF|DDP)[^\n]{0,30}(USD|\$|€)\s*\d
PRICE    : (USD|\$|€)\s*\d[^\n]{0,12}(/pc|/kg|/ton|per ton|per container|/40HQ)
COMMIT   : (\d+\s*%[^\n]{0,15}(deposit|T/T|advance|balance)) |
           (lead time|delivery)[^\n]{0,20}\d+\s*(days?|weeks?) |
           (MOQ)[^\n]{0,10}\d+ |
           \d+\s*(containers|tons)\s*(per|/)\s*(month|month)
```

## 6. 首跑 10 条的落法（A 线照改）

- **PRICE 5 条**：全部走 §3 的结构表述；若原句同时带运费，先拆 §2。
- **FREIGHT 1 条**：改成"区间 + 当期运价确认"。
- **COMMIT 4 条**：改成"按订单/合同确认"；**原文里的数字一律不留**，包括区间（"20–25 天"也不留，只说"数周"）。
- 任何一条若你判为 EXCLUDE（例如"proof load 0.9×yield"），**不必改**，在报告里标注 `EXCLUDE-保留`。

> 口径变更后请把 `docs/faq-numeric-class-2026-1129.md` 的路径写进 `faq-numeric-scan.py` 头部注释，避免下一轮再问一次。

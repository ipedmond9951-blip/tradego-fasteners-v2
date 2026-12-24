# 第七批任务单（冻结期本地，2026-12-22）

## 背景
第六批（F1–F6）已完成错配/撤销标准号清理并通过主 Agent 独立复核。本批只做**受控中性充实**：在不引入未确证事实、不报价、不造假日期的前提下，把本地可收口的剩余缺口补齐；语境不匹配的一律记豁免，不硬凑。

## 闸门实跑基线（第六批复核后）
- avg 97.9；`<50` 0 / `50-69` 1 / `70-84` 22 / `85+` 412。
- 缺口：std25 / faq1 / link2 / entity3 / fresh1。

## 闸门口径（写命令前先认）
- `std`：`en_all` 出现 ≥3 个标准锚点（ISO/ASTM/DIN/EN 10/ANSI/ASME/GB/SABS/JIS）。
- `faq`：`faqItems` 总数 ≥3。
- `link`：`en_all` 内嵌 `href="/` 站内链接 ≥3。
- `entity`：`en_all`/`cta`/`description` 含 `TradeGo`，**且**首节 lead（前 110 字符）含正则产品词 `bolt|nut|screw|washer|anchor|stud|rivet|fastener`（注意：`nail` 不在正则内）。
- `fresh`：`updated` 在 `date` 之后 180 天内——本批**不碰**。

## 本批范围 G1–G3

### G1 `durban-fastener-supplier`（faq / link / std / entity 四缺，60 分）
- **std**：products 节自然引用该篇涉及族的已确证标准（见受控映射），en 正文 ≥3 个锚点。
- **link**：body.en 内嵌 ≥3 个站内产品页链接，写法 `<a href="/en/products/<slug>/">…</a>`；白名单 slug 见下。其余语种用各自 locale 前缀，结构一致。
- **faq**：补 1 条中性 FAQ（询价引导 WhatsApp +86 159 6340 9951；不报价、不写单价/MOQ 数字承诺、不写计价基准），10 语种问答同步译文。
- **entity**：overview 首节 lead 内自然出现正则产品词（fastener/bolt/screw/washer 等），en_all 点到 TradeGo。

### G2 产品类 guide 回填受控标准 + 实体词
- `ibr-roofing-nails-installation-guide`（entity 80）：品牌已在 body/cta；仅需首节 lead 内自然补正则产品词。roofing 族标准 EN 10230-1 可在语境匹配处引用。
- `ibr-nails-sizes-specification-guide`（entity 92）：补 TradeGo 提及 + 首节 lead 内正则产品词；语境匹配处引用 roofing-top-nails EN 10230-1、coach-screws DIN 571/LS 1993。
- `zimbabwe-fastener-wholesaler-stocking-sku-list-2026`（std 82）：仅当 SKU 清单语境确实涉及对应产品，才回填 roofing-top-nails EN 10230-1；不匹配则记豁免。

### G3 物流短文：记豁免，不硬凑
- `beira-corridor-rainy-season-ordering-calendar-2026`（entity 77，物流日历）：可在首节自然补一个 fastener 词与 TradeGo 提及以满足 entity；**不回填标准号**，不把物流篇改成规格文。
- `mozambique-nacala-vs-beira-northern-fastener-routing-2026`（std 82，路由短文 225 词）：语境为物流路由，std 记豁免；不硬塞标准锚点。

## 受控标准映射（仅可引用这些，均来自 products.ts 已确证条目）
| 产品族 slug | 已确证标准 |
|---|---|
| bolts-nuts | DIN 933/934，ISO 4014 |
| washers | DIN 125，ISO 7089 |
| anchor-bolts | DIN 529，ASTM F1554，SABS 153 |
| self-drilling-screws | DIN 7504，ANSI |
| coach-screws | DIN 571，LS 1993 |
| threaded-rods | DIN 975，ISO 898 |
| roofing-top-nails | EN 10230-1 |
| roofing-screws | DIN 7504K |

## 站内可链产品 slug 白名单
`bolts-nuts`、`washers`、`anchor-bolts`、`self-drilling-screws`、`coach-screws`、`threaded-rods`、`roofing-top-nails`、`roofing-screws`。链接必须指向真实存在的产品页；不得编造 slug。

## 明确跳过（不要动）
- `fresh`：`zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`（无复核依据，不造假日期）。
- `link`：`drc-kolwezi-fastener-stockist-network-2026`（在途排队文，禁改）。
- 149 篇残留 1195 的泛化/历史/政策/对比类文章（待 #40 事实源定稿后统一处理）。
- 20 篇流程/政策/管理类 std 豁免篇（第六批 F3 已判）。
- 在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、上述 drc 文。

## 报告落点
`docs/BATCH7-EXEC-20261222.md`：逐篇改动前后缺口与措辞、引用的受控标准、内链 slug、新增 FAQ 译文范围；豁免篇及理由；全套闸门真实 RC 与关键数字；备份与回滚；仍待人工项。

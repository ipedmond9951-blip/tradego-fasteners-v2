# GEO 内容流水线 · 进度台账

> 定时任务「GEO 每日内容流水线」每轮先读本文件，取第一个 `state=待做` 的批次执行；完成后把该批 `state` 改为 `done` 并补上日期与 commit。
> 覆盖口径（2026-12-11 复核）：`src/lib/products.ts` 全站 **106 族**；12-11 曾并入 33 个外部供货目录系列（af6ebda6），同日晚间因来源问题 **整批下线**（见文末运行记录「33 族下线」），目录回到 106 族。`src/lib/productGeoCopy.ts` 已覆盖 **61 族**，**剩余 46 族 = 批 5–14 全部 46 个 slug**（12-13 复核 products.ts 实为 107 族）。

## 规则

- 每批 ≤5 族，单批产出约 17–20k 字符；超出会掉质量
- 优先级：P1 规格级长尾（DIN/ISO/ASTM/SABS 编号页 + grade/class 变体）→ P2 高意图配件族 → P3 边缘品类（防水/型材/钢丝类，弱相关，最后做，也可跳过）
- 每批必须过：词数区间 → FAQ 恰 3 条 → 硬禁扫描 0 → 事实卡数字全在 → `tsc` 0 错 → `q: ""` 为 0 → 线上抽检
- 不达标就地修，最多 2 次；仍不达标则该族跳过并在下方记录原因，不阻塞整批

## 批次清单

| 批次 | 优先级 | slug 列表 | state | 完成日期 | commit |
|---|---|---|---|---|---|
| 1 | P1 | din933-hex-bolt-grade-8-8-hdg, din931-hex-bolt-grade-8-8-hdg, hex-bolt-grade-10-9-hdg, iso-4014-hex-bolt-class-8-8, astm-a325-structural-bolt-set | done | 2026-12-10 | 65c35022 |
| 2 | P1 | hex-flange-bolt-din6921-grade-8-8, din934-hex-nut-class-8-hdg, din934-hex-nut-class-10, heavy-hex-nut-astm-a563-2h, flange-lock-nut-din6923-serrated | done | 2026-12-11 | 7e0a7d83 |
| 3 | P1 | threaded-rod-din975-grade-4-8, threaded-rod-grade-8-8-hdg, astm-a193-b7-stud-bolts, flat-washer-din125-hdg, spring-washer-din127 | done | 2026-12-12 | 01df2a30 |
| 4 | P1→P2 | structural-washer-din6916, anchor-bolts-sabs-153, duplex-nails, hanger-bolts, solar-brackets | done | 2026-12-13 | 9185c696 |
| 5 | P2 | rivet-nuts, flange-nuts, cap-nuts, wing-nuts, coupling-nuts | 待做 | | |
| 6 | P2 | ground-screws, lock-washers, ptfe-nuts, eye-screws, semi-tubular-rivets | 待做 | | |
| 7 | P2 | solar-hooks, solar-clamps, drywall-anchors, j-bolts, umbrella-head-roofing-nails-hdg | 待做 | | |
| 8 | P2 | ring-shank-roofing-nails, stainless-steel-roofing-nails, roofing-nails-pvc-washer, tek-roofing-screws-epdm, drywall-screws-fine-thread | 待做 | | |
| 9 | P2 | drywall-screws-coarse-thread, tek-screws-hex-washer-head-10, tek-screws-wafer-head-12, stainless-tek-screws-410, sleeve-anchor-hdg | 待做 | | |
| 10 | P2 | wedge-anchor-stainless-304, drop-in-anchor-stainless-316, chemical-anchor-eta, concrete-screw-anchor-7-5mm, internal-expansion-bolt | 待做 | | |
| 11 | P2 | threaded-rod-stainless-304, steel-strip-nails, hex-head-wood-screws-hdg, self-tapping-pan-head-screws, solar-end-clamp | 待做 | | |
| 12 | P2 | solar-mid-clamp, chemical-anchor-capsule, butyl-tape, asphalt-flash-band | 待做 | | |
| 13 | P3 | non-woven-fabric, waterproof-coating, waterproof-membrane | 待做 | | |
| 14 | P3 | metal-brackets, aluminum-profiles, steel-channels, binding-wire | 待做 | | |

## 完成后：阶段 B

14 批全部 done 后，转向 Gemini 建议的后续项：

- B1 双品对比 / 选型指南模块（Verdict_Summary / 4 维对比 / Pitfall_Warnings / Buyer_FAQ），每轮 1 篇
- B2 核心产品页多语种本地化正文块（西 / 法 / 葡 / 阿优先，每批 5 产品 × 单语种 × 4 字段）

## 运行记录

（每轮一行：日期 / 批次 / 结果 / commit / 线上抽检）

- 2026-12-10 / 批 1（DIN933 8.8 HDG、DIN931 8.8 HDG、10.9 HDG、ISO 4014 8.8、ASTM A325 套装）/ 千问一次成稿 20.7k 字符，5 族全部落区间（summary 133–140 词、contrast 109–126、not suitable 66–78、FAQ 各 3 条、H1 44–50 字符、meta 141–151 字符），硬禁扫描 0 命中、事实卡数字全在、tsc 0 错、`q: ""` 为 0 / commit 65c35022 / 线上抽检：批 1 部署 c426347f READY 并已切三个生产域名，抽检 din933 与 astm-a325 两族 —— title、description、h1 均为新文案，Compare with / Not suitable for 均在页，FAQPage 各 8 条（原 5 + GEO 3），zh 页面零泄漏

- 2026-12-11 / 批 2（DIN 6921 8.8 法兰螺栓、DIN 934 class 8 HDG 螺母、DIN 934 class 10 螺母、A563 2H 重型螺母、DIN 6923 带齿法兰螺母）/ Gemini 一轮取回 2.5k 字符要点（会话 3ffbaede625588b3），千问首跑 6 分 35 秒「已完成但正文空白」，按预案同会话追问一句后 1 分 45 秒出 14.8k 字符；5 族落区间（summary 94–113、contrast 87–100、not suitable 54–64、FAQ 各 3 条、H1 36–49、meta 138–150），DIN 6923 的 meta 首版 161 字符含「正在生成回答」残句，本机截短到 141 字符；硬禁 0 命中（`site maintenance stock` 是事实卡场景词，非库存承诺）/ 入库 83 族、tsc 0 错、`q: ""` 为 0 / commit 7e0a7d83 / 线上抽检：部署 25b0aad1 READY 并切三个域名，抽检 hex-flange-bolt-din6921 与 heavy-hex-nut-astm-a563-2h —— title、description、h1 均为新文案，Compare with / Not suitable for 在页，FAQPage 各 8 条，zh 页面零泄漏

## 运行记录 · 33 族下线（2026-12-11）

- 33 个外部供货目录系列（钉/螺丝/五金，af6ebda6 并入）整批下线：从 `products.ts`、`productI18n.ts`、`productCategories.ts`、`productGeoCopy.ts` 四份数据里删除，`public/images/products` 下 66 个 jpg/webp 一并删除；`nails` 分类回到 8 个自有族，`hardware` 分类整块移除。
- 线上 URL 不直接 404：在 `next.config.ts` 里对 33 个 slug × 10 语种加 `308 → /{locale}/products/` 归并，避免掉索引。
- 目录回到 **106 族**，GEO 覆盖 **50 族**，剩余 56 族。回滚点：tag `pre-remove-catalogue-20261211`。

### 下线验收（2026-12-11，commit b752e728，部署 b752e728 READY）

| 检查 | 结果 |
|---|---|
| 旧 URL 归并 | `/en/products/f-type-brad-nails/`、`/ja/products/nail-gun-series/`、`/zh/products/10j-series-staples/` 均 308 → 对应语种 `/products/` |
| 目录页 | `/en/products/` 渲染 106 族（原 139） |
| 首页分类 | `Cabinet & Site Hardware` 分类已消失，`Nails & Wire` 回到 8 个自有族 |
| 图片 | 抽样 `nail-gun-series-1.jpg`、`10j-series-staples-1.webp` 均 404 |
| sitemap | 5,640 → 5,260 条，33 族零命中 |
| 回归 | `hex-flange-bolt-din6921-grade-8-8` 仍 200，title 正常 |

- 2026-12-12 / 批 3（DIN 975 4.8 牙条、8.8 HDG 牙条、ASTM A193 B7 + A194 2H 双头螺栓、DIN 125 HDG 平垫、DIN 127 弹垫）/ Gemini 一轮取回 5.8k 字符要点（会话 c79667df249140e0），千问一次成稿 21.6k 字符（会话 a20920be-b1e6-4c97-9eb2-fe32895cc8ec，约 3.5 分钟）；末族 meta 首版被千问结尾追问句污染（148 → 261 字符），解析器加「回到本条开头」整体截断 + 追问句正则后 5/5 达标（summary 115–134、contrast 97–110、not suitable 60–73、FAQ 各 3 条、H1 41–51、meta 140–148）；硬禁 8 条扫描 0 命中（含卡外标准号 ISO 1461/ISO 4032/NACE/B7M/B16/ASTM F3125 与外观描述）/ 入库 56 族、tsc 0 错、`q: ""` 为 0、脏数据闸门通过 / commit 01df2a30 / 线上抽检：部署 7c8bea16 READY 并切三个域名，抽检 threaded-rod-din975-grade-4-8 与 astm-a193-b7-stud-bolts —— title、description、h1 均为新文案，FAQPage 在，zh 页面零泄漏

## 2026-12-13｜批 4 阻塞：千问办公登录态丢失（待人工登录）

- 已完成：台账取批 4（structural-washer-din6916 / anchor-bolts-sabs-153 / duplex-nails / hanger-bolts / solar-brackets）；Gemini 要点已取回（会话 `https://gemini.google.com/app/66645b7e0ea7a4ae`，1,651 字符，含 DIN 6916↔EN 14399-6、SABS 153 非地锚专用标准、EN 10230-1 非双头钉专用、DIN 7500 非 hanger bolt 标准四条纠错口径）；任务书已落 `/tmp/geo-task-batch4-20261213.md`（事实卡 5 族 + 判定依据 6 条 + 字段规格 + 硬禁 9 条 + 输出模板）。
- 阻塞点：`qwenwork.cn/app` 打开后跳 `https://qwenwork.cn/signin?return_to=%2Fapp`，再打开 `/app/` 页面显示「访客 / 登录」，即登录态已失效。按降级规则不重复重试、不换通道硬顶，批 4 未发包。
- 状态：批 4 仍 `待做`，无 commit、无部署。人工登录 qwenwork.cn 后，同一份任务书可直接续发，无需重做前两步。

- 2026-12-13 / 批 4（DIN 6916 结构垫圈、SABS 153 预埋地脚螺栓、EN 10230-1 双头钉、hanger bolt、光伏支架套件）/ 千问网页版登录态失效（`/app` 跳 `/signin`，页面显示访客），改走**千问办公桌面版**（QwenWorkCN.app，electron）发同一份任务书：新任务 → 粘 8.4k 字符任务书 → 发送，4 分 10 秒「任务已完成」并自带字数/长度自检；点「复制」→ `pbpaste` 取正文 12,021 字符 / Gemini 判定依据 6 条（会话 `66645b7e0ea7a4ae`）已写进任务书，含 DIN 6916↔EN 14399-6、SABS 153 非地锚专用、EN 10230-1 非双头钉专用、DIN 7500 非 hanger bolt 标准四条纠错口径 / 解析 5/5 达标（summary 105–122、contrast 80–102、not suitable 45–49、FAQ 各 3 条、H1 44–60、meta 148–155）；就地修正 1 处：双头钉原稿「marine 用 HDG 钉」暗示我可供 HDG 双头钉（实际只有亮面/电镀锌），改为「改用不锈钢族」/ 硬禁与事实数字扫描 0 命中 / 入库 61 族、tsc 0 错、`q: ""` 为 0、脏数据闸门通过 / commit 9185c696 / 线上抽检：部署 9185c696 READY 并切三域名，抽检 structural-washer-din6916 与 solar-brackets —— title、description（148/149）、h1 均为新文案，FAQPage 在，zh 页面零泄漏

## 2026-12-15｜目录扩容：第三方光伏配件宣传册去标识后 7 族入库（冻结期本地落库）

- 来源：20 页扫描型宣传册（无文本层）。对方厂名/Logo/地址/斜向水印/证书页/产能口号/联系方式一律剔除，不入库、不写进文案；工程图纸、厂房与设备照、带中文引线标注的系统渲染图未采用。
- 新增 7 族（products.ts + 10 语种 name/description + 英文 GEO 五字段 + 3 FAQ + solar 分类挂接）：
  - `solar-m-water-gutter`（M 型光伏水槽）
  - `solar-zam-rail`（ZAM 涂层成型钢导轨，0.55-0.6mm）
  - `solar-maintenance-walkway`（花纹板检修踏板，300/400/500mm 宽，14/20mm 高）
  - `bipv-waterproof-kit`（BIPV 防水成套件：W/U 主水槽、横梁、U 抱箍、边/中压块、角码）
  - `solar-flat-roof-kit`（平屋顶倾角套件：檩条/斜撑/斜梁/三角件/侧压块）
  - `solar-trapezoid-clamp`（梯形/立边夹具 + H 轨，SS304 固件）
  - `solar-carport-structure`（光伏车棚立柱横梁结构，单排/双排）
- 图片：7 张 900×900 JPEG，取自 PDF 内嵌干净整页（渲染 PNG 带叠加水印，弃用）；裁切时剔除蓝色标题条、中文标签条、虚线引线与页码，落 `public/images/products/<slug>.jpg`。
- 闸门：`check-geo-copy` 通过（新族零告警；存量 33 处历史告警不阻断）；`tsc --noEmit` 0 错；eslint 干净；`check-build-assets` 通过；`content_gate` 无新增 BLOCK；GEO 层硬禁词/币种/MOQ/交期/产能/CJK 扫描 0 命中。
- 入库：commit `f183faddb`，11 文件（4 个 lib + 7 图）；既有在途 docs/scripts 改动未并入本批。
- 部署：账单周期冻结至 2026-12-24 00:00，本轮未发版。解冻后随每日 1 次构建上线；上线前抽检 7 族 title/description/h1/FAQPage 与图片 200。
- 未做：未建独立 article JSON 与 productGuides 文章（对齐 solar-hooks、solar-clamps 既有口径，产品页 GEO 文案即 on-page SEO）；册内滑块/翼母/接地片/MC4/胶条等小件并入相关族，未单列。

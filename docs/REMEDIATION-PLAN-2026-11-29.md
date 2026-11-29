# 整改方案（待批准）｜2026-11-29

范围：[tradego-fasteners.com](https://tradego-fasteners.com)。依据：[hsfastener.net](https://hsfastener.net) 竞品拆解 + 你提出的 5 条意见。

执行前置条件：**本文件经你批准后才动手**。以下所有改动都可单 commit 回滚。



***

## 0. 先纠正我上一版的一个错

我上一轮说 "我们的文章页 / 国家页 0 个结构化数据"——**这是我脚本正则写错导致的误判**。线上实测：



| 页面                             | 实际 JSON-LD 组数  |
| ------------------------------ | -------------- |
| 首页                             | 22             |
| 产品详情页（/en/products/ibr-nails/） | 12             |
| 行业文章页（津巴布韦大项目那篇）               | 14             |
| 津巴布韦落地页                        | 10             |
| 对手 hsfastener 首页 / 产品页         | **0 / 0**（复核过） |

结论：**结构化数据不是我们的短板，是对手的短板。** "补 schema" 这一项取消，省下的工时全部投到产品页扩容和 llms.txt。你上一版报告里 "补 JSON-LD" 那条作废。



***

## 1. 你 5 条意见的处理结论



| # | 你的意见               | 结论    | 本次动作                                                                                                                                                    |
| - | ------------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | 语言先不增加             | 采纳    | 10 个语种维持，不加非洲本地语                                                                                                                                        |
| 2 | 大陆访问全部放行           | 采纳    | 去掉 `BLOCKED_COUNTRIES = ['CN']`，并顺带收回全站过 Edge 函数的 matcher（省额度）                                                                                          |
| 3 | 广交会参展商，以后发图        | 采纳    | 先预留 3 个位置（about 资质页 / 首页信任条 /llms.txt Exhibitions 段），图到即插                                                                                               |
| 4 | 身份定位改过，先维持原样       | 已核，不动 | 线上 H1 已是 `Factory-Direct Fasteners, Quoted Within 24 Hours`；title 仍为 `Wholesale Fastener Manufacturer \| Zimbabwe & Worldwide`。**本次一律不动 title/H1 / 描述** |
| 5 | 产品页可以上，只动产品、不改网站结构 | 采纳    | 只往数据文件加记录，复用现有 `/products/[slug]` 模板；不改路由 / 布局 / 组件 / 分类体系                                                                                              |



***

## 2. 执行项 A：大陆访问全放行

**改什么**



* `src/proxy.ts`：`const BLOCKED_COUNTRIES = ['CN']` → `[]`（保留 `/go?k=` 自家兜底入口，无害）

* 不加 "国内风险提示页"，直接放行；`robots.txt` 不动

**顺带省的额度（建议同批做）**



* 现在 `matcher: '/((?!api|_next|favicon|.*\\.).*)'` 让**所有 HTML 请求都进 Edge 函数**，代码注释里已记着这是 Vercel 额度事故（Fast Origin Transfer 19GB / ISR Reads 2.5M）的主因之一。

* 放行后大陆流量会上升，建议把 matcher 收回 "只匹配根路径与无前缀旧路径"，语种页交回 CDN 缓存。**不影响访问、不改页面结构，只省钱。**

**代价与风控**



* 大陆真实流量进入 Vercel：上线后 24h 盯一次函数调用量 / 带宽，超阈值就加缓存或限流。

* 可选安全阀：给一个环境变量 `GEO_BLOCK=1` 保留一键恢复拦截的能力（默认 0）。

**验收**：大陆手机 4G 实测 200；`ChatGPT-User`、`Claude-Web`、`meta-externalagent`、`Gemini-Deep-Research` 四个 UA 全部 200；Vercel 函数调用 24h 曲线不上翘。



***

## 3. 执行项 B：对机器更友好的整改（全部不动结构）



| 编号 | 事项          | 现状                                                    | 动作                                                                                                                                   | 收益                                                    |
| -- | ----------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| B1 | llms.txt 增补 | 149 行，产品链接仅 11 条，无全量产品索引                              | 加 `## Product index`（全量产品 URL + 一句话规格）、`## Canonical numbers`（成立年 / 人数 / 月产能 / 交期 / MOQ / 港口 / 认证 单一口径表）、`## Exhibitions`（广交会，待图补展位） | AI 取数命中面直接扩大，成本最低                                     |
| B2 | 口径统一        | llms.txt 写 2004 年 / 150 人 / 50+ 柜；schema、about 页需核对一致 | 出一张三处对照表，不一致的以工厂真实口径为准统一                                                                                                             | 对手最大硬伤就是 "官网 1996/3 万㎡ vs 自家 SGS 报告 2007/2 万㎡"，别踩同一个坑 |
| B3 | 首页体积        | 394 KB，其中 72 个 script 共 144 KB（RSC 内联重复正文）            | 先在一页试点去重 + 图片懒加载，验证不破结构后再全站；目标 <150 KB                                                                                               | 抓取成本、渲染耗时、Core Web Vitals                             |
| B4 | 落地页事实密度     | 津巴布韦落地页仅 508 词                                        | 补 "可被直接引用的事实块"：港口 / 到岸价区间 / 交期 / 标准 / MOQ / 付款，沿用现有版式                                                                                | 对手全站零 Zimbabwe 内容，这是我们唯一的结构性优势                        |
| B5 | 内链与图片 alt   | 新品页之间缺同族内链；alt 偏泛                                     | 每新品页 3–5 条同族内链；alt 写成 "规格 + 材质 + 标准 + 用途"                                                                                            | 机器读图 / 读锚文本，也帮真人                                      |
| B6 | sitemap     | 新增页需进索引                                               | 走现有 next-sitemap 配置，lastmod 用真实构建时间                                                                                                  | 收录速度                                                  |

> 不做：不加新语言、不改 title/H1、不新增页面类型、不做站群。



***

## 4. 执行项 C：产品页扩容（核心，分两批）

### C0 硬约束（按你的 "不要改网站结构"）



* **只改两个数据文件**：`src/lib/products.ts` + `src/lib/productI18n.ts`（名称 / 描述 10 语种），必要时 `src/lib/productPhrases.ts` 补问句模板。

* **复用现有模板** `src/app/[locale]/products/[slug]/page.tsx`：不改路由、不改布局、不改组件、不新增分类页。

* 每页与现有 66 页同样的字段：`slug / image / pricePerPiece / specs / features / applications / faq`，缺一条会渲染断层，所以字段必须齐。

* 不虚标：拿不到的认证、没做过的等级不写进 specs。

* 现有 66 页内容不动（除明显错字）。

### C1 第一批 40 页清单（请你划掉 "我们不做" 的）

选取逻辑：津巴布韦 / 南部非洲真实询价词 × 我们能稳定出货的标准与等级。对手有而我们没有的分类（薄壁螺栓、料斗螺栓、螺母板、钛合金、火药射钉枪、集成吊顶 / 管道紧固件）**不跟**—— 那是它的品类宽度，不是我们的战场。



| #  | slug                              | 中文名                     | 核心规格                      | 图片源               |
| -- | --------------------------------- | ----------------------- | ------------------------- | ----------------- |
| 1  | din933-hex-bolt-grade-8-8-hdg     | DIN933 六角螺栓 8.8 热镀锌     | M6–M24×20–200，HDG 45–85μm | 螺栓螺母              |
| 2  | din931-hex-bolt-grade-8-8-hdg     | DIN931 半牙六角螺栓 8.8 HDG   | M8–M30×40–300             | 螺栓螺母              |
| 3  | hex-bolt-grade-10-9-hdg           | 10.9 级高强六角螺栓            | M10–M30×40–300            | 螺栓螺母              |
| 4  | iso-4014-hex-bolt-class-8-8       | ISO4014 六角螺栓 class 8.8  | M6–M24                    | 螺栓螺母              |
| 5  | astm-a325-structural-bolt-set     | A325 钢结构螺栓套装（栓 + 母 + 垫） | 1/2"–1"，重型六角              | 螺栓螺母              |
| 6  | hex-flange-bolt-din6921-grade-8-8 | DIN6921 六角法兰螺栓 8.8      | M8–M20                    | 螺栓螺母              |
| 7  | din934-hex-nut-class-8-hdg        | DIN934 六角螺母 class 8 HDG | M6–M24                    | 螺栓螺母              |
| 8  | din934-hex-nut-class-10           | DIN934 六角螺母 class 10    | M8–M30                    | 螺栓螺母              |
| 9  | heavy-hex-nut-astm-a563-2h        | ASTM A563 2H 重型螺母       | 1/2"–1"                   | 螺栓螺母              |
| 10 | flange-lock-nut-din6923-serrated  | DIN6923 锯齿法兰防松螺母        | M8–M20                    | 螺栓螺母              |
| 11 | umbrella-head-roofing-nails-hdg   | 伞头屋面钉 HDG               | 2.8–5.0×50–120            | IBR Nails / 钉子螺丝  |
| 12 | ring-shank-roofing-nails          | 环纹屋面钉                   | 3.15–4.0×65–100           | 钉子螺丝              |
| 13 | stainless-steel-roofing-nails     | 不锈钢屋面钉 304              | 3.0–4.0×50–90             | 需生成               |
| 14 | roofing-nails-pvc-washer          | 带 PVC 垫屋面钉              | 3.4–4.5×65–120            | Roofing Top Nails |
| 15 | tek-roofing-screws-epdm           | 屋面自钻钉带 EPDM 垫           | #10–#14×50–125            | 六角头钻尾丝            |
| 16 | drywall-screws-fine-thread        | 干壁钉 细牙                  | 3.5×25–75                 | 干壁钉               |
| 17 | drywall-screws-coarse-thread      | 干壁钉 粗牙                  | 3.5–4.8×25–100            | 干壁钉               |
| 18 | tek-screws-hex-washer-head-10     | TEK #10 六角华司头自钻钉        | 4.8–5.5×25–150            | 六角头钻尾丝            |
| 19 | tek-screws-wafer-head-12          | TEK #12 华司头自钻钉          | 5.5–6.3×25–200            | 六角头钻尾丝            |
| 20 | stainless-tek-screws-410          | 不锈钢自钻钉 410              | #10–#12                   | 需生成               |
| 21 | sleeve-anchor-hdg                 | 套管锚栓 HDG                | M8–M20×60–200             | sleeve anchor     |
| 22 | wedge-anchor-stainless-304        | 楔形锚栓 304 不锈钢            | M8–M16×60–160             | wedge anchor      |
| 23 | drop-in-anchor-stainless-316      | 内迫（沉头）锚栓 316            | M8–M16×25–50              | 需生成               |
| 24 | chemical-anchor-eta               | 化学锚栓（ETA 口径）            | M10–M24×130–300           | 膨胀螺丝              |
| 25 | concrete-screw-anchor-7-5mm       | 混凝土螺钉 7.5mm             | 7.5×60–200                | 需生成               |
| 26 | internal-expansion-bolt           | 内膨胀螺栓                   | M6–M12×50–150             | 膨胀螺丝              |
| 27 | threaded-rod-din975-grade-4-8     | DIN975 牙条 4.8 级         | M6–M24×1m–3m              | 螺栓螺母              |
| 28 | threaded-rod-grade-8-8-hdg        | 8.8 级 HDG 牙条            | M8–M30×1m–3m              | 螺栓螺母              |
| 29 | threaded-rod-stainless-304        | 不锈钢 304 牙条              | M6–M20                    | 需生成               |
| 30 | astm-a193-b7-stud-bolts           | A193 B7 双头螺栓            | 1/2"–2"，配 A194 2H         | 螺栓螺母              |
| 31 | flat-washer-din125-hdg            | DIN125 平垫 HDG           | M6–M36                    | 五金杂类              |
| 32 | spring-washer-din127              | DIN127 弹垫               | M6–M30                    | 五金杂类              |
| 33 | structural-washer-din6916         | DIN6916 结构垫圈            | M12–M30                   | 五金杂类              |
| 34 | steel-strip-nails                 | 钢排钉（气动枪用）               | 2.5–3.3×38–64             | 钉子螺丝              |
| 35 | hex-head-wood-screws-hdg          | 六角木螺钉 HDG               | M6–M12×40–200             | 钉子螺丝              |
| 36 | self-tapping-pan-head-screws      | 盘头自攻钉                   | 3.5–5.0×9.5–100           | 钉子螺丝              |
| 37 | solar-end-clamp                   | 光伏边压块                   | 30/35mm 边框                | 需生成               |
| 38 | solar-mid-clamp                   | 光伏中压块                   | 30/35mm 边框                | 需生成               |
| 39 | anchor-bolts-sabs-153             | SABS 153 地脚螺栓           | M12–M36×300–1200          | 膨胀螺丝              |
| 40 | chemical-anchor-capsule           | 化学锚栓玻璃管药剂               | M10–M24                   | 需生成               |

> 规则：素材里有实拍图的
>
> **优先用实拍**
>
> （去背后统一白底），实拍覆盖不到的才用 AI 生成白底实物图，
>
> **生成图不带任何型号文字 / 水印 / 别家 logo**
>
> 。同一产品多图统一光源与角度。

### C2 图片处理流水线（每张都过）



1. 取图：`~/Desktop/产品素材/产品图片/01_紧固件产品/<产品线>/`（钉子螺丝 1230 张、膨胀螺丝 165、螺栓螺母 108、sleeve/wedge 各 57/14…）

2. 处理：去背 → 白底 → 方形留白 → 1200×900 → webp ≤120 KB → 命名 `{slug}-1.webp`，存入 `public/images/products/`

3. 目检红线：不出现中文包装、不出现型号贴纸、不出现别家 logo、不出现手 / 桌面杂物

4. 每页至少 1 张主图；主图缺失即视为该页未完成

### C3 工作量与排期



| 批次  | 页数       | 内容量                                    | 预计工时                     |
| --- | -------- | -------------------------------------- | ------------------------ |
| 第一批 | 40       | 每页 800–1,200 词 ×10 语种名称 / 描述，6–8 条 FAQ | 文案 + 图 3 个工作日，构建上线 0.5 天 |
| 第二批 | 44       | 同上，按询价词 gap 与第一批的 GSC 表现定              | 3 个工作日                   |
| 合计  | 66 → 150 | —                                      | 约 1.5 周（不含你的审阅与发图时间）     |



***

## 5. 需要你给的东西



1. **广交会图片**（展位 / 证件 / 合影）—— 我处理后放 about 资质页 + 首页信任条 + llms.txt `Exhibitions` 段。

2. **C1 那 40 条，划掉 "我们不做 / 做不稳" 的**—— 你划完我按剩下的开工，不够 40 条我按你的产品线补。

3. **同意 / 不同意**第 2 节里 "顺带把 matcher 收回"（省 Vercel 额度，不影响访问）。



***

## 6. 风险与回滚



* 全部改动走分支、单 commit 粒度；部署后用未登录匿名视角抽查（CN 访问、4 个 UA、title、schema、sitemap、页面体积）。

* 产品数据单一来源 `products.ts`；10 语种缺一条会回退英文（`pick()` 逻辑），所以新增必须补齐 10 条，不能只填 en。

* 回滚：`git revert` + Vercel Instant Rollback；新品页可整批下架（删数据即删页，无残留路由）。

## 7. 批准后的验收清单



* [ ] 大陆 IP：首页 / 产品页 / 文章页 200，无拦截页

* [ ] 5 类 UA：Googlebot / ChatGPT-User / Claude-Web /meta-externalagent/ Gemini-Deep-Research 全 200

* [ ] 新品页：schema 12 组、hreflang 10 语种、图 alt 合规、内链 3–5 条

* [ ] sitemap 收录新增 URL，lastmod 为当日

* [ ] 首页体积下降（试点页达标后全站）

* [ ] llms.txt 产品索引条数 = 实际产品页数

* [ ] 移动端首屏 CWV 不劣化
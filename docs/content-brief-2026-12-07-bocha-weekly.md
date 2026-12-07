# 内容工单｜博查行业情报周报 2026-12-07

来源：`data/intel/bocha-weekly-2026-12-07.md`（tradebrain-v2，博查 5 条固定查询 + 4 次定向补采）
执行口径：选题 1/2/4 → SEO 文章（已落地）；选题 3/5/6 → 社媒，两周分批。
约束：不写价格承诺、不声称 ISO/CE/SABS 认证、对外地域只写 China。

---

## 一、选题去向与状态

| # | 选题 | 去向 | 状态 | 产物 |
|---|------|------|------|------|
| 1 | 前三季度出口 96.50 亿美元、+7.72% | SEO 文章 | ✅ 已入库待发 | `content/articles/china-fastener-exports-2026-q3-data-buyer-guide.json` |
| 2 | 南非对华紧固件 109.59% / 64.57% 临时反倾销 | SEO 文章 | ✅ 已入库待发 | `content/articles/south-africa-fastener-anti-dumping-2027-reroute.json` |
| 3 | 2027 展会日历（斯图加特 / 上海 / 武汉） | 社媒 | ✅ 文案就绪 | 本文第二节 S3 |
| 4 | 沙特 2027 预算 1.39 万亿里亚尔 | SEO 文章 | ✅ 已入库待发 | `content/articles/saudi-arabia-2027-budget-fastener-demand.json` |
| 5 | 中东采购转向中国供应链（霍尔木兹变量） | 社媒 | ✅ 文案就绪 | 本文第二节 S5 |
| 6 | 分销商销量涨、毛利掉 | 社媒 | ✅ 文案就绪 | 本文第二节 S6 |

三篇文章校验状态：`content_gate.py --slug` 均 **0 BLOCK**；`check-article-schema.sh` 全库 433 篇 ✅。

---

## 二、社媒两周排期（可直接发）

发布窗口沿用既有纪律：**北京 13:40** 发 Facebook / Instagram；**北京 22:05** 发 YouTube / Facebook Reel；LinkedIn 与 Reddit 不锁窗口，跟随同日 13:40 前后。
图文用图库既有资产，不新生成。

### S1｜12-08（周一）LinkedIn + Facebook — 南非反倾销
配图：`public/images/articles/south-africa-fastener-anti-dumping-2026.jpg`
正文：

> One container of hex screws into Durban, and the duty is bigger than the goods.
> 109.59% on 7318.15.39. 64.57% on 7318.15.43. Valid to 29 April 2027.
> The number that matters isn't the rate — it's which subheading your line actually sits in. A mixed container usually straddles both.
> If you're holding a South African order this quarter, check the subheading before you check the price.
> #Fasteners #SouthAfrica #TradeCompliance #SACU

### S2｜12-10（周三）LinkedIn + Facebook — 出口数据
配图：`public/images/articles/china-fastener-exports-2026.jpg`
正文：

> $9.65 billion of Chinese fasteners shipped in nine months. Volume up 3.82%. Value up 7.72%.
> The difference isn't inflation — it's mix. 10.9 structural bolts and coated assemblies moved up; plain zinc hex bolts stayed where they were.
> The practical result: "the China price" stopped being one number. Same M10×80 can be three different prices depending on whether it's heading to a mine, a fit-out or a distributor shelf.
> #Fasteners #Sourcing #SupplyChain #China

### S3｜12-12（周五）LinkedIn + Instagram — 2027 展会日历
配图：`public/images/articles/africa-industrial-1.jpg`（或展会/仓库类）
正文：

> Two shows, 20 days apart, and they decide your 2027.
> Shanghai, 17–19 March. Stuttgart, 6–8 April.
> If you plan to meet suppliers face to face next year, the sample list needs to be finalised in January — not March, when the factory is already loading.
> Booking hotels in Stuttgart after February is a separate sport.
> #FastenerFair #TradeShows #Sourcing2027

### S4｜12-15（周一）LinkedIn + Facebook — 沙特预算
配图：`public/images/articles/saudi-2027-budget-fastener-demand-2026.jpg`
正文：

> Saudi Arabia just approved SAR 1.39 trillion of spending for 2027 — about $371 billion.
> Every poured slab and every steel frame in that number is held together by something. The catch: regulated fastener lines need SASO conformity through SABER before they clear, and a product certificate can't be created after the container sails.
> Worth asking your supplier one question this week: which certificate number will be on the shipment?
> #SaudiArabia #SABER #SASO #Construction

### S5｜12-17（周三）LinkedIn + Reddit — 中东采购逻辑
配图：`public/images/articles/africa-industrial-2.jpg`
正文：

> A buyer in Jeddah used to open with price. This year the first question is "how many days to Jeddah".
> Hormuz disruption did what no sales deck could: it moved the conversation from unit price to arrival date. Cost is still on the table — it's just no longer the first thing on it.
> #MiddleEast #Logistics #Procurement #Fasteners

### S6｜12-19（周五）LinkedIn + Reddit — 分销商毛利
配图：`public/images/articles/bolts-nuts-2.jpg`
正文：

> Distributors are selling more fasteners this year and keeping less of it.
> Tariffs sit on the cost line. Freight sits on the cost line. The customer still wants last year's number.
> The suppliers who survive 2027 won't be the cheapest ones — they'll be the ones whose quote has a structure the buyer can argue with, line by line.
> #Distribution #Margins #Fasteners #2027Planning

---

## 三、三篇文章的定位与内链

| slug | 目标查询方向 | 主内链 |
|------|--------------|--------|
| `china-fastener-exports-2026-q3-data-buyer-guide` | china fastener exports 2026 / HS 7318 / fastener unit price | → 南非反倾销、沙特预算、摩擦型连接 |
| `south-africa-fastener-anti-dumping-2027-reroute` | south africa anti-dumping fasteners / 7318.15.39 | → 出口数据、螺栓等级标记、拧紧扭矩 |
| `saudi-arabia-2027-budget-fastener-demand` | saudi fastener demand / SASO SABER / Big 5 2027 | → 出口数据、南非反倾销、螺栓等级标记 |

三篇互链形成一个小簇（数据 → 政策 → 市场），任何一篇被搜到都能走到另外两篇。

---

## 四、事实与来源

- 出口数据：FES《2026 年前三季度中国紧固件贸易深度解读》，96.50 亿美元 / +7.72% / 485.17 万吨 / +3.82% / 单价 +3.76%。
  - http://news.e23.cn/caijing/2026-12-04/2026C0400247.html
  - http://www.chinadevelopment.com.cn/zxsd/2026/1103/2023356.shtml
- 南非案：2026-11-05 起临时措施，7318.15.39 → 109.59%，7318.15.43 → 64.57%，马来西亚 172.08% / 258.57%，有效至 2027-04-29；螺母调查进行中，主张幅度 125%。
  - https://toutiao.toocle.com/detail-11429568.html
- 沙特预算：2026-11-24 内阁批准，支出 1.39 万亿里亚尔（约 3710 亿美元），收入 1.2 万亿里亚尔。
  - https://english.news.cn/20261124/dfdb9c79b2c94ada9f4f612aa968150c/c.html
- 展会：Stuttgart 2027-04-06/08（RX）；上海第 40 届五金博览会 2027-03-17/19；武汉 2027-09-08/11；Big 5 Construct Saudi 2027-04-19/22。
  - https://www.showguide.cn/n/20105208297.html
  - https://m.11467.com/blog/d17819124.htm

## 五、未做与风险

- **已上线（2026-12-07 20:2x）**：提交 `ab9096e0` 已 push，Vercel 生产部署 `dpl_9goY4mSZvzCHJnm1616pupGsRbab` READY，三个生产域名（`tradego-fasteners.com` / `www` / `.vercel.app`）已由 `scripts/vercel-promote.sh --apply` 校验指向该部署，三篇 `/en/industry/<slug>/` 线上 200。踩坑记录：push 后只拿到 `git-main` 别名，域名仍钉在旧部署（新 slug 404），必须跑 promote 才算上线；deployment URL 有 SSO 保护，只能打生产域名验收。
- **FAQ 结构已修**：初版把问答写在顶层 `article.faq`，而渲染层只读 `sections[].faqItems`，导致线上 200 但 `FAQPage` schema 缺失、FAQ 区不显示；已用 `scripts/fix-faq-sections-20261207.py` 转成 `sections[].faqItems`（en/zh 双语），三篇重跑闸门 0 BLOCK。
- 三篇的 `sections[].heading` 与 FAQ 问答只做了 en/zh，其余八语种按渲染层既有策略整节回退/隐藏，闸门记为 WARN（与存量文章一致），列入 `docs/FAQ-LOCALIZATION-BACKLOG.md` 欠账。
- 社媒文案未做平台账号登录与发布，只出到可复制粘贴的程度。

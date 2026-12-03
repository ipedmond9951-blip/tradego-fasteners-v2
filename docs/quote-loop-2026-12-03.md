# 报价闭环（Request a quote → 自动报价单）— 2026-12-03

## 为什么要做

Google 购物要求商品"可购买"。TradeGo 是报价制，产品页原来只有一个跳 `/contact/` 的按钮，客户留不下结构化需求，站点也没有任何可成交动作——这是 free listings 反复被拒的结构性原因，不是配置能修的。本次补的是最小闭环：**数量 + 目的港进 → FOB 价 + 指示运费出 + 一封可回复的报价单**。

## 链路

```
产品页 #quote 区（QuoteForm，客户端组件）
  └─ POST /api/quote/   （注意带尾斜杠：站点 trailingSlash: true，否则 308）
       ├─ 校验：slug 必须存在、name/email 必填、蜜罐与填表时长
       ├─ 定价：pricePerTonneUsd(slug) × 吨数
       ├─ 运费：目的地为美国/美西港口才给 US$120/吨指示价，其它目的地只报 FOB
       ├─ 投递 1：销售邮件 → INQUIRY_EMAIL（含报价号、客户信息、全部数字）
       ├─ 投递 2：客户邮件 → 客户邮箱（同一套数字 + FOB 免责 + 条款链接 + WhatsApp）
       ├─ 投递 3：Telegram 推送（sendTelegramLead，source=quote_form）
       └─ 落库：data/quotes.jsonl（本地可用；Vercel 只读，云端以邮件+TG 留痕）
  └─ 前端拿到 quote 对象，当场渲染报价卡（报价号、单价、货值、运费、总价、有效期、交期）
```

## 口径（与站点页面、条款页、Merchant Center 三处同源）

| 项 | 值 |
|---|---|
| 单价 | FOB 中国港口（青岛/天津/上海），按吨 |
| 碳钢 | 1,000 美元/吨 ±5–40（slug 哈希确定性） |
| 不锈钢/合金 | 1,400–1,800 美元/吨（11 个显式 SKU） |
| 海运费 | 指示价 US$120/吨（美国港口），**订舱确认**，非承诺 |
| 目的地非美国 | 只报 FOB，运费"at booking" |
| 有效期 | 14 天 |
| 交期 | 7–10 天备货 + 30–45 天海运 |

## 关键文件

- `src/app/api/quote/route.ts` — 报价接口（限频 6 次/10 分/IP、全局 25、蜜罐、2.5s 最小填表时长）
- `src/components/QuoteForm.tsx` — 折叠式表单 + 结果卡，en/zh 文案，GA4 事件 `submit_quote`
- `src/app/[locale]/products/[slug]/page.tsx` — 首屏 CTA 改为 `#quote` 锚点；侧栏换成表单本体
- `src/lib/pricing.ts` — 单价与 `freightNotes` 的单一来源

## 投递与"落库"的真实边界

- Resend 已实测可用（域名 `tradego-fasteners.com` verified，发信返回 message id）。
- **Vercel 是无状态且只读文件系统**，`data/quotes.jsonl` 在线上必然失败（已 try/catch，只打日志不阻塞）。所以云端"库"目前等于：sales@ 邮箱里的结构化邮件 + Telegram 消息 + Vercel 日志里的 `[QUOTE] ...` 行。
- 要真落库，下一步接 TradeBrain CRM：把本地 CRM 用固定域名（Cloudflare Tunnel）暴露 `/api/leads`，在 Vercel 配 `CRM_API_URL` 即自动写入；`/api/inquiry` 已有这套代码，报价接口可直接复用。
- 上线前若 `RESEND_API_KEY` 缺失，会显式 503（非生产环境），不会假装成功。

## 已知坑

1. **Tailwind 会扫 .ts 源码里的 class 形状 token**。写时间戳时用了 `/[-:T]/g`，Tailwind 把 `[-:T]` 当灰色 class 生成 `.-:T { -: T }`，整站 CSS 解析失败、所有页面 500。已改为 `/[^0-9]/g`。**以后源码里不要出现方括号包住的符号组合。**
2. **trailingSlash**：接口要写 `/api/quote/`，写 `/api/quote` 会先吃一个 308。
3. 报价接口会真的发邮件，本地测试请把收件人写成 `sales@tradego-fasteners.com`，别拿外部地址试。

## 验收（本地已过）

- `POST /api/quote/` 10.9 级六角螺栓 2 吨 → 1,750/t × 2 = 3,500 + 240 = 3,740，sales/buyer 邮件均 true
- IBR 钉 5 吨 → 津巴布韦 Beira → 1,010/t，运费 null，总价 5,050（只报 FOB）
- 非法邮箱 400、未知 slug 400、蜜罐与 <2.5s 提交静默成功且不投递
- 产品页 `/en/products/ibr-nails/` 200 且含 `id="quote"`；`/zh/...` 文案走中文
- `npx tsc --noEmit` 无错；`npx next build` 见构建日志

## 下一步（若要继续）

1. 接 CRM 真落库（见上），并在后台加"报价单状态"（新单/已回/已成交）。
2. 报价单一键转 PI/合同（PDF），复用 `pdf` skill 的模板。
3. 把 `submit_quote` 在 GA4 里设为关键事件，与 `submit_inquiry` 并列观察转化。

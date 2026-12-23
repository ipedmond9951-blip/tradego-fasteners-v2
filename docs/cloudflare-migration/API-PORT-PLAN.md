# API 路由迁 Cloudflare 方案（关停 Vercel 的最后一块）

静态站已经能在 Pages 上跑（8,164 文件），220 条 redirects、geo 跳语种、/go 破例入口都在
`cf-worker/_worker.js` 里跑通。**唯一还压在 Vercel 上的就是 `/api/*`**，当前由 worker 反向
回源 `https://tradego-fasteners.vercel.app` 顶住（响应头 `x-cf-api-proxy: 1`）。
只要这条回源还在，Vercel 就不能停。

## 一、10 个路由的真实依赖

| 路由 | 干什么 | 现在依赖 | 迁 Pages Functions 的改法 |
|---|---|---|---|
| `/api/inquiry` | 表单留资 → CRM/Telegram/销售邮件/WhatsApp 多路 sink，15 分钟去重、90s 租约重试 | `node:fs` 落盘队列 + HTTP sinks | fs 队列换 **KV**（key = 提交哈希，TTL 15min），sink 全是 fetch，可直接搬 |
| `/api/quote` | 报价表单 + 生成指示价 + 同样 sink | `node:fs` + `@/lib/products` `pricing` 纯函数 | 同上；产品/价格表是编译期静态数据，直接内联进 Functions |
| `/api/chat` | 站点小助手问答（本地知识库兜底） | `@/lib/uiCopy` | 纯字符串匹配，零改动可搬 |
| `/api/unsubscribe` | RFC 8058 一键退订，HMAC 签名校验 | `node:crypto`、`UNSUB_SECRET`、`UNSUB_FORWARD_TO` | Workers 支持 `crypto.subtle` HMAC，可搬 |
| `/api/whatsapp-notify` | 询盘通知转发到 OpenClaw 网关 | `OPENCLAW_GATEWAY_URL`、`WHATSAPP_WEBHOOK_URL` | 纯 fetch，可搬（注意：网关在本机，需公网可达） |
| `/api/whatsapp-optin` | WA 订阅/退订记录 | 同上网关 | 纯 fetch，可搬 |
| `/api/email-webhook` | Resend 回调（送达/退信） | `RESEND_API_KEY` | 纯 fetch，可搬 |
| `/api/steel-prices` | 钢材/大宗价格数据（293 行） | 无外部依赖，内置数据 + 可能的抓取 | 需逐段确认是否 fetch 外部源 |
| `/api/seo-stats` | 站内 SEO 统计（演示数据） | 无 | 可搬或直接下线（页面不依赖） |
| `/api/product-upload` | 产品图上传 | 无明确存储后端 | 需产品侧确认；与静态站无关，可先保留在 Vercel 或下线 |

结论：**没有一个是「必须 node 运行时」的死结**，唯一要替换的是 inquiry/quote 的 fs 去重队列 → KV。

## 二、需要的 secrets（Pages 项目 → Settings → Environment variables）

| 变量 | 用途 | 现状 |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | 询盘即时告警 | 从 Vercel 环境变量搬 |
| `RESEND_API_KEY` | 事务邮件（销售通知 / 买家确认） | 同上 |
| `INQUIRY_EMAIL` | 询盘收件地址 | 同上 |
| `INQUIRY_WEBHOOK_URL` | 备用 webhook sink | 同上 |
| `CRM_API_URL` / `CRM_API_TOKEN` | TradeBrain CRM 落库 | 同上 |
| `LEADS_TOKEN` | CRM 鉴权 | 同上 |
| `UNSUB_SECRET` / `UNSUB_FORWARD_TO` | 退订签名与转发 | 同上 |
| `OPENCLAW_GATEWAY_URL` / `WHATSAPP_WEBHOOK_URL` | WhatsApp 通知网关 | 同上（注意本机网关需公网可达，或改用 WA Cloud API） |

另需新建：**KV namespace**（去重队列）绑定为 `INQ_KV`。

## 三、落地顺序（每步都可独立回滚）

1. `functions/api/inquiry.js`、`functions/api/quote.js` 先用 KV + fetch sinks 实现，**灰度**：
   worker 里加开关，`/api/quote` 先 5% 流量打本地实现、其余仍回源，比对响应码与 CRM 落库条数。
2. chat / unsubscribe / whatsapp-notify / whatsapp-optin / email-webhook 逐个搬（都是纯 fetch，风险低）。
3. steel-prices / seo-stats 搬或下线；product-upload 单独定。
4. 全部切本地后，删掉 worker 里的 `API_UPSTREAM` 回源分支 → 此时 Vercel 只剩「DNS 托管」一个用途。
5. 之后才谈关 Vercel：前提仍是 NS 已切到 `nora/wells.ns.cloudflare.com`。

## 四、当前铁律

**在 (a) NS 切到 Cloudflare 且 (b) `/api/*` 本地化完成 之前，不取消 Vercel Pro。**
本周期（12-24 16:00 北京）照付，属已发生用量结算，不算浪费；下周期之前把这两件做完，就能真正省下 $20+/月。

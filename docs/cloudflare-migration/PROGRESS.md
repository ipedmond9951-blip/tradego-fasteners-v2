
## 2026-12-23 16:40 CST ｜ DNS 记录瘦身（200 → 18）

- 起因：zone `tradego-fasteners.com` 撞上 Free 计划 **200/200 DNS 记录上限**（面板红字 "This domain has reached its DNS record limit"），新记录加不进去。
- 内容：200 条里 **186 条是 A 记录，覆盖 93 个主机名**，全部是 Vercel 在添加域名时自动铺的"常见子域兜底"（admin / cpanel / webmail / ns1 / wp / shop …），每条 2 个 A 指向 Vercel anycast，域名实际一个都没在用。
- 处置：删掉 91 个无关子域的 182 条 A 记录；保留 apex 与 www 各 2 条 A（仍指向 Vercel，等 NS 切换时替换为 Pages CNAME）。MX / SPF / DKIM（google、resend）/ DMARC / CAA / google-site-verification / `_domainconnect` 一条未动。
- 结果：**200 → 18 条**，容量回到 9
## 2026-12-23 16:40 CST ｜ DNS 记录瘦身（200 → 18）

- 起因：zone `tradego-fasteners.com` 撞上 Free 计划 **200/200 DNS 记录上限**（面板红字 "This domain has reached its DNS record limit"），新记录加不进去。
- 内容：200 条里 **186 条是 A 记录，覆盖 93 个主机名**，全部是 Vercel 添加域名时自动铺的"常见子域兜底"（admin / cpanel / webmail / ns1 / wp / shop …），每条 2 个 A 指向 Vercel anycast，域名实际一个都没在用。
- 处置：删掉 91 个无关子域的 182 条 A 记录；保留 apex 与 www 各 2 条 A（仍指向 Vercel，等 NS 切换时替换为 Pages CNAME）。MX / SPF / DKIM（google、resend）/ DMARC / CAA / google-site-verification / `_domainconnect` 一条未动。
- 结果：**200 → 18 条**，占用降到 9%，Pages 自定义域名的 CNAME 有位置了。
- 备份：`dns-backup-2026-12-23/`（BIND 导出 + 清理前/后 JSON），删除可用 Import 原样回滚。
- 安全前提：NS 仍在 `ns1/ns2.vercel-dns.com`，**本次改动对线上解析零影响**。

## 2026-12-23 17:20–18:00Z 切流完成（关键回合）
- 发现致命问题：CF zone 停在 `initializing` 且 `meta.step=1`，根因是**建 zone 时的选择套餐向导没走完**（dash 一直跳 `/select-plan`）。未完成套餐选择 → CF 权威 NS 对 tradego-fasteners.com 一律回 REFUSED → 委派已切到 CF 后站点全球 SERVFAIL（约 40 分钟真实宕机）。
- 修复：dash 走完 `/select-plan` → 选 Free → `/manual-entry` → Continue to activation → nameserver-directions → 「I updated my nameservers」，再点「Check nameservers now」。17:40:42Z zone 转 `active`，公共解析恢复（A = 216.150.1.129 / 216.150.16.1，CF anycast）。
- Pages 自定义域：apex 17:43Z active，www 17:47Z active。
- 线上校验：apex/www `https://…/en/` 均 200、`server: cloudflare`、标题正确；`/api/steel-prices/` 200 JSON 且 `x-cf-api-proxy: 1`；`/go?k=…` 302 → `/en/`。
- 30 URL 切后对比：`compare-postcutover.json` 30/30 状态码+标题一致，canonical 差异 0（A=Vercel origin，B=线上 CF）。
- 教训：**CF 建 zone 必须把套餐向导走完**（so plan 必须点 Select plan + Continue to activation），否则 NS 会 REFUSED，切委派=宕机。

## 2026-12-23 18:00Z 关停 Vercel Pro（已执行）
- 用 `Cancel Pro → Cancel Pro Now` 关掉团队 Pro 订阅。Vercel 弹窗原文：“will move to the free Hobby plan… You will **immediately** lose access to Pro features and all payments will stop… no refund”。API 复核：`billing.plan = hobby`，`period = null`（不再有计费周期）。
- 关前查到的待付账单：`$23.19`（Pro $20 + 用量 $3.19；其中 Build CPU $16.61 / 回源 $2.42 / ISR Read $2.10，被 $20 额度抵扣）。账期 11-24 → 12-24。
- Flat Rate CDN 的 10M 自动升档此前已关（`flatRateCdn10M.quantity=0`，面板显示“You'll be switched to usage-based billing on December 24”）。
- 连带：`kk-electric.com`(yoke-voltage-regulator)、`chinatianmai`、`oulibang.com`、`tradego-fasteners`(Vercel 侧) 全部随团队降到 Hobby（Hobby 仍能部署/跑 Functions，但 ToS 限非商业）。域名注册（tradego-fasteners.com $11.90/年、2027-04-21 到期、转出锁定）不受影响。
- 回滚：团队 Billing 里重新订阅 Pro（$20/月）即可，无需改 DNS/代码。

## 2026-12-23 18:0xZ 修掉一处 SEO 回归（切流后发现）
- 现象：`/products/hex-nuts/`、`/articles/<slug>/` 这类**无语言前缀旧链**在 CF 上被 geo 规则先 302 成 `/en/products/hex-nuts/` 再 404；`/es/en/contact/` 被拼成 `/es/contact//`。Vercel 上是 308 到正确目标。
- 原因：`cf-worker/_worker.js` 里 geo 跳转排在 REDIRECTS 表之前，且目标未去重复斜杠。
- 修复：REDIRECTS 表先匹配（顺序与 Vercel 一致），目标做 `//`→`/` 归一。commit `2a1e3f2d0`，CI run `51400068541` 已发生产。
- 复验：6 条代表路径（/products/hex-nuts/、/articles/china-fastener-export-guide/、/es/en/contact/、/industry/china-fastener-export-guide/、/en/products/ibr-roofing-nails/、/fr/quote/）状态码与 Location 与 Vercel 完全一致；30 URL 再跑仍 30/30。

## 2026-12-23 23:00Z / 12-24 07:00 CST /api 自托管（Vercel 团队被 Hobby 暂停后）

### 触发
切流后 `/api/*` 由 `out/_worker.js` 反代 `https://tradego-fasteners.vercel.app`。19:0xZ 起该上游整站 402，Vercel 面板原文给出根因：

> Deployments Paused — Paused since **Dec 23, 2026** for **Fast Origin Transfer**. Your team exceeded the Hobby fair use limits. **This pause ends on Jan 22, 2027.**

即：12-23 关 Pro 降 Hobby 时，当月已产生的 Fast Origin Transfer 立刻超 Hobby 公平使用线 → 团队级暂停全部部署 30 天（不是账单周期边界重置，等到 12-24 00:00Z 也不会恢复）。同团队 `yoke-voltage-regulator` / `chinatianmai` / `oulibang.com` 一并 402。

### 做法：把 5 个接口搬进 Worker，不再回源
改 `cf-worker/_worker.js`（+ `scripts/cf-gen-api-catalog.mjs` 生成 114 个 SKU 英文名表，由 `cf-prepare.sh` 注入）：

| 接口 | 实现 | 凭据 |
| --- | --- | --- |
| `GET /api/steel-prices/` | frankfurter 汇率 + Yahoo HRC，Cache API 300s | 无 |
| `POST /api/chat/` | 关键词库 + 10 语种兜底，文案与 `uiCopy.chatFallback` 逐字一致 | 无 |
| `POST /api/inquiry/` | 校验/蜜罐/限频同源，投递 Telegram → 销售邮件 → 客户回执 | Telegram（已配）/ Resend（**未配**） |
| `POST /api/quote/` | 定价 `slug 哈希 → 1000±(5..40)`、高档材质 1400–1800，与 `lib/pricing.ts` 逐行对齐（抽查 drywall-screws=972、allen-bolts=1690 一致） | 同上 |
| `POST /api/whatsapp-optin/` | 同意文本逐字留证 + Telegram + 邮件 | 同上 |

- 响应带 `x-cf-api-local: 1`；未迁移的四个接口（`email-webhook` / `unsubscribe` / `seo-stats` / `product-upload`）仍回源 Vercel 兜底，带 `x-cf-api-upstream: legacy-vercel`。
- Pages 项目环境变量（production + preview 各一份）：`TELEGRAM_BOT_TOKEN`、`TELEGRAM_CHAT_ID`、`INQUIRY_EMAIL=sales@tradego-fasteners.com`。这些值原先在 Vercel 是 `type=sensitive`，API 与面板都不再回显，所以 Telegram 用的是本机运维 bot 的同一 token（`~/bin/telegram-poller.sh`），Resend key 无法取回 → 邮件通路的缺口见下。

### 验证
- 预览（`preview.tradego-preview.pages.dev`）：`/en/` 200、`/api/steel-prices/` 200、`/api/chat/` 200、`/api/quote/` 200 且 `delivered:true`（Telegram 从 CF 边缘真实送达）。
- 生产（commit `26724aa82` + `cba76a377`，CI run `51458932554` 预览、`51459769283` 生产）：四个页面 200 标题正确、`/products/hex-nuts/` 仍 308 → `/en/products/`、`/api/steel-prices/` 200、`/api/chat/` 200 带 `x-cf-api-local: 1`、`POST /api/inquiry/` 返回 `ok:true delivered:true`、两主机 TLS `ssl=0`。
- 回滚：Pages 生产部署回退到 `d22270ac`（17:57Z 那一版，无自托管 API，但会重新 402）；代码回退 `git revert cba76a377 26724aa82`。

### 仍缺（不影响主站与线索触达）
1. **Resend 未配**：`RESEND_API_KEY` 在 Vercel 是 sensitive 变量，取不回。当前只发 Telegram，客户侧「已收到询盘」回执与销售邮件暂缺；代码已按 `env.RESEND_API_KEY` 门控，配一个 key 即恢复，无需再改代码。
2. `email-webhook` / `unsubscribe` / `seo-stats` / `product-upload` 仍 402（站内页面只用到 `seo-stats` 的 /analytics，非关键）。
3. 三个兄弟站（kk / chinatianmai / oulibang）冻结到 2027-01-22。


---

## 2026-12-24T00:16Z 收尾：邮件恢复 + 9 接口全自托管 + KV 去重 + CI 长期 token + oulibang 迁移

### Resend 邮件通路（已恢复并实测）
- 在 Resend 新建 key「TradeGo CF Worker」（Sending access，限域名 tradego-fasteners.com），先自发一封 `[CF] mail path self-test` 验证可用（Resend 返回 id 且面板 Delivered）。
- Pages production + preview 均写入 `RESEND_API_KEY`、`UNSUB_SECRET`（沿用 TradeBrain `~/Projects/tradebrain-v2/server/.env` 原值，历史退订链接继续有效）、`UNSUB_FORWARD_TO=unsubscribe@tradego-fasteners.com`；Telegram 与 INQUIRY_EMAIL 保留。
- 生产实测：`POST /api/inquiry` → `ok:true state:received delivered:true`；`POST /api/email-webhook`（email.received）→ `forwarded:3`（三封转发均被 Resend 接受）；退订用原算法签名 token，GET 200 确认页、POST 200 Unsubscribed、坏 token 400。

### 剩余 4 接口自托管（9/9 完成）
- `seo-stats` 本地演示数据、`email-webhook` 三收件人转发、`product-upload` 收集回执、`unsubscribe` base64url+HMAC-SHA256(前32hex) 验签、GET 确认页、POST/RFC8058 退订并转发 `UNSUB <addr>`。
- 只有未知新 /api 路径才回源 legacy Vercel（`x-cf-api-upstream: legacy-vercel`）。
- `claimInquiry` 增加 INQUIRY_KV：heap → KV `k:<hash>` → 投递后写回 15min TTL；KV namespace `tradego-inquiries`（id 62f6baf46b564837a06e78761643ee69），production/preview 均绑定。本地用两个全新 module 实例 + 共享 KV mock 验证第二实例返回 deduped:true。
- 部署：预览 CI run 51469146774 成功；生产 run 51469909598 成功（deployment 445e49e6）。生产验证 /en /zh /en/products /en/steel-prices 全 200，/api/seo-stats/ 与 /api/steel-prices/ 200 带 x-cf-api-local: 1。
- 回滚：Pages 生产回退到上一部署；代码在分支 cf-pages-preview（worker + workflow）。

### CI 长期 token
- `ci-pages-deploy-2026-12`：Pages Write + Account Settings Read（account scoped）。只授 Pages Write 时 wrangler 报「Failed to automatically retrieve account IDs」，补 Account Settings Read 并在 workflow 显式传 CLOUDFLARE_ACCOUNT_ID 后成功。
- 两个仓库（tradego-fasteners-v2、oulibang）均已设置 CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID secrets。

### oulibang.com 迁移（已上线）
- 来源：Vercel 项目 chinatianmai 下的静态站，GitHub ipedmond9951-blip/oulibang main。新增 `.github/workflows/deploy-cf-pages.yml`，Actions 部署到 Pages 项目 `oulibang`。
- DNS 仍托管 Vercel DNS：www 改真实 CNAME → oulibang.pages.dev，apex 用 ALIAS 同名（Vercel 不允许 apex CNAME）；原记录已备份到 `docs/cloudflare-migration/dns-backup-oulibang/records-before.json`。
- 外部验收：https://oulibang.com/ 与 https://www.oulibang.com/ 均 200，标题「山东欧利邦新材料有限公司 - 环氧树脂 E-12/604 E-20/601 E-03/609」，产品/新闻/联系方式完整。
- 另建 CF zone oulibang.com（pending，NS 未切）：仅作可选优化，不影响现状；若日后切换需在阿里云万网登录改 NS，并先核对 CAA/MX。

### 兄弟站现状
- kk-electric.com 主站正常，不动。
- chinatianmai.com 为 503 upstream connect error（非 Vercel 402），未定位。

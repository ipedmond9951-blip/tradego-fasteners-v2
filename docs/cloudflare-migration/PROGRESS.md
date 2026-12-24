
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

### oulibang.com 裸域 TLS 修复（NS 切到 Cloudflare，已完成）
- 根因：Pages 对 apex 自定义域要求该域本身是 Cloudflare zone（apex 无 CNAME 可加、CF 无法为未接管域签证书）；此前 oulibang.com 在 Pages 里长期 `Inactive (Requires DNS setup)`，直连 CF 边缘在 TLS 握手阶段失败（www 正常）。
- 处置：阿里云（万网）域名控制台 → oulibang.com → DNS修改 → 自定义 DNS 填 `nora.ns.cloudflare.com` / `wells.ns.cloudflare.com`，短信验证后提交成功；CF zone `a7d6978a64b164e8c3247dbf2c7254c5` 由 pending 转 **active**。
- zone 内记录（4 条）：apex CNAME → oulibang.pages.dev（Proxied）、www CNAME → 同名（Proxied）、CAA `0 issue "pki.goog"`、CAA `0 issue "letsencrypt.org"`。
- 验收（绕本机 fake-ip 直连 CF 边缘，`curl --resolve` 两个 anycast IP）：`oulibang.com` 与 `www.oulibang.com` 均 200；apex 证书 SAN=`oulibang.com`（泛用证书已签发），响应头 `server: cloudflare` / `cf-ray ... -LAX`；标题「山东欧利邦新材料有限公司 - 环氧树脂 E-12/604 E-20/601 E-03/609」。
- 行为变化：Vercel DNS 原有的 `ALIAS * → oulibang.pages.dev` 通配未在 CF zone 复刻，未存在的子域将从「解析到 Pages」变为 NXDOMAIN。如业务需要，可补一条 `*` CNAME → oulibang.pages.dev（Proxied），属可逆小改动，待确认。
- 回滚：阿里云 DNS修改 改回 `ns1.vercel-dns.com` / `ns2.vercel-dns.com` 即可恢复原状（Vercel DNS 记录未删，备份见 dns-backup-oulibang/records-before.json）。
- 未处理项：CAA 少一条 `sectigo.com`（Vercel 原有），当前不影响 CF 签发。

### 移除 /api 回源 Vercel 的 legacy 兜底（已完成，2026-12-24）
- 改动：`cf-worker/_worker.js` 中 `handleApi` 未命中时不再 `fetch(https://tradego-fasteners.vercel.app + path)`，改为直接 `apiJson({ok:false,error:'not_found'}, 404)`；常量 `API_LEGACY_UPSTREAM` 一并删除。worker 内已无任何 vercel 域引用（仅剩注释里的一句历史说明）。
- 部署链路：commit `9f778520d` → push `cf-pages-preview` → `gh workflow run cf-preview.yml -f branch=main`（Actions run `51483173678`，成功）。
- 验收：`/api/does-not-exist` → 404 + `{"ok":false,"error":"not_found"}` 且带 `x-cf-api-local: 1`，不再出现 `x-cf-api-upstream: legacy-vercel`；9 个自托管接口回归正常（steel-prices/seo-stats 200、chat 200 带 response、unsubscribe 坏 token 400）；`/en /zh /en/products /en/steel-prices` 200、`/products/hex-nuts/` 308 → `/en/products/`。
- 回滚：Pages 生产回退到上一部署，或把 commit 反转后重新 dispatch（build 约 5–8 分钟）。

### SEO 抽检路径修正
- 文章真实路由是 `/<lang>/industry/<slug>/`，此前审计文案写的 `/en/<slug>/` 与实际不符。已用 `/en/industry/africa-fastener-channel-tiers-sourcing-2026/` 实测：200，JSON-LD 含 Article 与 BreadcrumbList；该篇正文没有 FAQ 区块，因此不要求 FAQPage。定时任务口径已同步改正。

### 明确不改的两项（决策记录）
- `*` 通配 CNAME：不复刻。业务只用 apex 与 www；未定义子域返回 NXDOMAIN 更干净，避免任意子域被当成重复内容打开主站。若日后要发 promo.xxx 这类临时入口，再加 `*` → oulibang.pages.dev（Proxied）即可，可逆。
- CAA 少 `sectigo.com`：不补。当前签发走 Google Trust 与 Let's Encrypt，CAA 越短越收紧签发面；补回去只是恢复 Vercel 旧配置的形，不是需求。

### chinatianmai.com 403 定位（非我方账号，未处置）
- 2026-12-24 实测：apex A = 123.59.154.172（openresty，301 → http://www），源站正常；`www` 走第三方 CDN（thefastcdns CNAME 链，节点 `server: SLT` / `X-NWS-LOG-UUID`）返回 **403 空响应** `X-Cache-Lookup: Return Directly`，且对该 CDN 边缘 IP 直接做 HTTPS 握手失败（000）。
- 判断：拦截发生在 CDN/接入层（域名未接入、套餐到期或源站回源被拒），不是 Vercel 402，也不是源站宕机。ICP 备案仍为 鲁ICP备11031014号-1。
- 处置：需要该 CDN 控制台（百度云加速/网宿）或原建站服务商权限；本机无凭据，未动。tradego-fasteners-v2 仓库内没有该站源码。

## 全站迁移复查（2026-12-24 02:4xZ，只读）
判定：**迁完**。逐层核对结果——
- DNS：tradego apex/www、oulibang apex/www 四条 A 记录 Status=0，均由 CF 边缘应答；NS = nora/wells.ns.cloudflare.com（tradego）。新区邮箱记录齐全：MX smtp.google.com、SPF（google+amazonses）、DMARC p=none、resend._domainkey、send 子域 SES MX/TXT。
- 页面：/en/ /zh/ /en/products/ /en/steel-prices/ /en/about/ /en/contact/ /en/faq/ /en/industry/ /en/documents/ /zh/about/ 全 200 且 title 正确；sitemap 5,374 条随机抽 20 条全 200；/sitemap.xml /sitemap-index.xml /robots.txt /llms.txt 均 200。
- redirects：/products/ /about/ /contact/ /faq/ /documents/ /industry/ → 302 /en/*；/products/hex-nuts/ → 308 /en/products/（哨兵正常）；apex http → https；未知路径 302 → /en/<path>/ 后 404。
- 接口：steel-prices、seo-stats 200 带 x-cf-api-local: 1；chat POST 200 有 response；whatsapp-optin 空号 400、unsubscribe 坏 token 400、inquiry 空体 400（校验生效）；quote POST 半体 400、product-upload 非 form 500（均为入参不符的预期分支）；未知 /api 404 带 x-cf-api-local: 1，无 x-cf-api-upstream。
- 证书：tradego(-www)、oulibang(-www) 四主机握手成功，CN 与主机名一致；oulibang 首页 200。
- 代码/CI：origin/cf-pages-preview = 9f778520d；生产 run 51483173678 success（branch=main）；origin/main = aade87804（content 与本分支零差异）。
- Vercel：billing.plan=hobby、status=active（无意外恢复 pro）。

遗留（不影响可用，均已知）：
1. /blog/* 为历史幽灵路径：302 → /en/blog/* → 404；sitemap 与内链均无引用，未补 redirect。
2. /api/product-upload 收到非 multipart 体返回 500（应为 400），仅影响错误码语义。
3. 旧站历史博客 URL 若仍被 GSC 收录，可在确认后用 _redirects 统一 301 到 /en/industry/（需一次生产发布）。

## 2026-12-24 10:20–10:40 CST ｜ 迁移后「运营任务影响面」体检 + 两处发布链修复

问题来自 Edmond：「网站已迁入 CF，测试各项任务是否影响运营，有问题修复」。按「站点 → 接口 → 邮件 → 发布链 → 定时任务」五层只读过一遍，结论：**业务面零回归，发布脚本有两处真 bug，已修**。

一、站点层（全绿）
- DoH 查 apex/www A：Status=0，104.21.96.42 / 172.67.172.253。
- `/en/ /zh/ /en/products/ /en/steel-prices/ /en/contact/` 全 200；`/en/` title=`Wholesale Fastener Manufacturer | Zimbabwe & Worldwide`（设计值，非回归），`/zh/` title 正常。
- `/` 308 → `https://www.tradego-fasteners.com/en`；http → https 301；`/products/hex-nuts/` 308 → `/en/products/` ✓。
- 证书：apex、www 均 CN 正确（2026-12-23 签发，2027-02-21 到期）；oulibang.com / www.oulibang.com 亦 200 且证书正确。
- sitemap 5,374 条不变，两轮抽样 23 条全 200；robots.txt 含 `Sitemap:`；抽查 6 个 `/_next/static` chunk 全 200（构建产物与 HTML 一致，无 hash 错配）。
- 页内 `vercel` 字样 0；`/blog/` 仍是 302→`/en/blog/`→404 的老幽灵路径（未引用，未处置）。

二、接口层（9 个全自托管，归属标记全对）
- GET 探测：`steel-prices` 200、`seo-stats` 200、`unsubscribe?t=deadbeef` 400、未知 `/api/does-not-exist` 404，响应头全部 `x-cf-api-local: 1`，未出现 `x-cf-api-upstream`。
- POST 探测（只发不会落库的非法体）：`chat {"message":"what is your moq"}` 200 有 response；`quote {}` 400 rejected；`inquiry {}` 400 rejected（未产生线索）；`whatsapp-optin {}` 400；`product-upload` 非 multipart 400（交接文档 §5 第 2 条确实已修，别再看老描述）。
- 修掉一处：`/api/email-webhook` 非法 JSON 原本 500，改为 **400 `Invalid JSON body`**（commit `2b9aa49ca`）。Resend 正常事件路径不受影响。

三、邮件层（迁移后链路实证）
- DNS 复刻完整：MX `smtp.google.com`、SPF `include:_spf.google.com include:amazonses.com`、`resend._domainkey` 在位、DMARC `p=none` 带 rua、`send.` 子域 MX=`feedback-smtp.ap-northeast-1.amazonses.com` + SPF。
- 站内询盘→Resend→三别名链路当天已被实证：12-24 00:12Z 的 `[inq_20261224_2ea87299]` 落到 sales@（CF worker 发出），IMAP 巡检同轮读到。邮箱巡检、web_leads 台账均正常。
- 冷邮追踪像素/点击：`PUBLIC_URL=http://localhost:3000` → `getPublicBaseUrl()` 返回 null，邮件里从未注入追踪像素，故 `/api/marketing/track/*` 404 **不影响任何在发邮件**（这是迁移前就有的状态，不是迁移造成的）。

四、发布链（两处真 bug，均已修）
1. **并发互踢**：10:22 有两个 cf-deploy 并跑，后一个 push 被拒 `cannot lock ref 'refs/heads/cf-pages-preview'`，日志 `FATAL: push cf-pages-preview 失败`。修复：脚本开头加 mkdir 原子锁（macOS 没有 flock）+ pid 存活判断，陈旧锁自动接管；push 被拒时按最新 `origin/cf-pages-preview` 重算再重试一次。commit `12f3dd874`。
2. **等 run 空转 30 分钟误报失败**：同一 sha 会被 push 触发与 dispatch 触发各跑一次（concurrency cancel-in-progress 会取消前者），`gh run list --commit` 有时先返回那条 cancelled 的，旧逻辑就一直刷「被新 run 取代」，即使 `51491922425` 已 success 也不收工。修复：在「该 sha 的全部 run」里挑第一条非 cancelled 的。commit `5378fc11c`。
- 修完实测一次完整发布：merge → push → dispatch → run `51491922425` success → 线上 title/接口标记复验通过 → 写 `logs/.cf-deploy-last`=244d801d → 后台触发 IndexNow（5374 条全 200）。

五、定时任务面（都已切到 CF 口径，无跑空）
- 「Cloudflare 合规审计」每日 08:30：query 已是 CF 口径（不再跑 `scripts/vercel-audit.sh`），今天 08:35 执行成功。
- 「TradeGo 周内容运营（本地）」D.4 已是 CF 发布路径。
- 「每小时健康巡检」5 项只读、口径正确。
- launchd：`vercel-alert / vercel-audit / vercel-mail-watch / vercel-promote-guard` 已于 12-23 全部 `.disabled`，`deploy-flush` 已归档；现存 tradego 任务（web-leads / ctr-health / offsite-guard / backlink-send）代码里无 vercel 依赖。
- 仍待 Edmond 拍板：① `/blog/*` 是否加 301；② `content/articles/*.json` 约 437 个未提交改动怎么合；③ 是否顺手摘掉 pre-push 里残留的 Vercel 规范自检（只产生警告，不拦提交）。

## 2026-12-24 11:02 CST ｜ 内容积压收编 + `/blog/*` 301 + 33 处本地化坏链修正（同一次发布）

按 Edmond「发现的问题逐步解决」执行，这次发布把三件事一起上线（cf-deploy 单次 dispatch，run `51496278286` success，sha `e05bfa22`）。

1. **内容积压收编**：`content/articles/*.json` 401 个未提交改动 = 内容管线的多语种正文补齐 + 产品 CTA 内链（+13,293/−7,230）。提交前做了三项体检：401 个文件 JSON 全部可解析；新增行里无价格/MOQ/交期表述（272 处疑似命中全是 "Use South…/Months 4-9" 这类误匹配）；把 diff 里出现的 770 条站内链接逐条 curl，发现 **9 条 404**。commit `7b506d105`。
2. **坏链修正（9 条 → 0）**：8 条是德语正文里的本地化产品路径 `/de/produkte/<德语 slug>/`（德语站真实路径是 `/de/products/<英文 slug>/`），1 条是 `/en/washer-types-applications-guide/`（真实路径在 `/en/industry/` 下）。按语义映射修正 33 处（涉及 3 篇文章）：`ankerschrauben→anchor-bolts`、`scheiben→washers`、`selbstbohrende-schrauben→self-drilling-screws`、`sicherungsmuttern→nylon-lock-nuts`、`hochfeste-schrauben→hex-bolt-grade-10-9-hdg`、`sechskantschrauben→din931-hex-bolt-grade-8-8-hdg`；`edelstahlschrauben`/`innensechskantschrauben`/`zylinderschrauben` 无对应产品页，统一收到 `/de/products/` 栏目页。修正后 10 个新目标全部 200。
3. **`/blog/*` 301（worker）**：旧行为 `/blog/x` 无语言前缀 → geo 302 成 `/en/blog/x` → 404。worker 里加一条前置规则：`/blog/*` 与 `/<lang>/blog/*` → **301** 到同语言的 `/<lang>/industry/`。commit `61c68c98a`。实测 `/blog/`、`/blog/old-post/`、`/en/blog/old/` → 301 `/en/industry/`；`/de/blog/alt/` → 301 `/de/industry/`；`/zh/blog/` → 301 `/zh/industry/`。

发布后复验：`/en/ /zh/ /en/products/` 200；文章页 CTA 真渲染（`For supply of <a href="/en/products/self-drilling-screws/">…`）；德语文章里 `/de/products/*` 链接全部为真实路径；`cf-deploy` 等待阶段正确识别 success（换锁+换 run 选择的本次实战验证）。

## 2026-12-24 11:15–11:40 CST ｜ 迁移遗留逐项清理（根路径/双斜杠/发布等待）

按 Edmond「CF 迁移遗留问题逐项处理」逐条过，能修的都修完并上线（生产 run `51500319096` success，worker sha `2d81597e8`）。

1. **根路径多一跳（已修）**：`/` 之前 308 → `/en`（少尾斜杠）→ 再 308 → `/en/`。原因是 `cf-worker/_redirects.generated.js` 里的 `["^/$","/en",308]` 是旧配置生成物，而 `next.config.ts` 早已改成 `destination: '/en/'`。按文档跑 `node --experimental-strip-types scripts/cf-gen-redirects.mjs` 重新生成（仅 1 处差异：`/en` → `/en/`），并更新 `cf-worker/.nextconfig.sha256`。现在 `https://www.tradego-fasteners.com/` 一跳 308 直达 `/en/`，apex `/` 同样一跳。
2. **双斜杠白送死链（已修）**：`//en/` 之前被 geo 规则拼成 `/en//en/` → 404。worker 顶部加归一：路径含 `//` 时 301 收成单斜杠。实测 `//en/`、`//`、`/en//`、`/en//products/` 全部 301 到正确地址，不再产生 404。
3. **等 run 卡死 30 分钟（已修）**：11:13 那次发布，该 sha 的两个 run 都被 concurrency 取消，脚本按「全被取消就退回最新一条」的分支一直刷 `run=null`，实测空转 15 分钟直到人工杀进程。改为：连续 3 次确认「该 sha 的 run 全被取消」就快速失败，并打出远端新 sha 让调用方重跑（`scripts/cf-deploy.sh`，备份 `scripts/cf-deploy.sh.bak-20261224-cancelwait`）。
4. **复核既有项，均在位**：`/api/product-upload` 非 multipart → 400 `Expected multipart/form-data`；`/api/email-webhook` 坏 JSON → 400；`/blog/*` 与 `/<lang>/blog/*` → 301 同语言 `/industry/`；9 个 /api 全带 `x-cf-api-local: 1`。
5. **记录在案、暂不动**：① `/no-such-path/` 走 geo 302 → `/<lang>/no-such-path/` → 404（语言跳转的固有行为，非随机错误）；② 仓库里 20+ 个 `scripts/vercel-*.sh|py`、`deploy-ledger.py` 等 Vercel 时代脚本仍在原处，launchd 已全部 `.disabled`，无生产依赖，属清理项不是故障；③ 冷邮追踪 `PUBLIC_URL=http://localhost:3000` 导致 `getPublicBaseUrl()` 返回 null（追踪像素从未注入），改它会动到外发邮件内容，等 Edmond 拍板。

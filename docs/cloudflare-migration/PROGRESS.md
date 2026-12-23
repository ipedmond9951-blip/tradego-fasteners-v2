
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

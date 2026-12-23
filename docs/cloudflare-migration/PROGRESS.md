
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

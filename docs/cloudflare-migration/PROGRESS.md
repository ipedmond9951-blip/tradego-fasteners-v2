# TradeGo Fasteners → Cloudflare 迁移进度

截止时间：**2026-12-24 16:00（北京）/ 08:00 UTC**，Vercel 扣费点。
CF 侧：Workers Paid $5/月（用户已付）。Vercel 侧：只读，不动订阅（除非全部验证通过）。

## 现状（滚动更新）

### 2026-12-23 07:30 LA / 23:30 CST
- GitHub Actions 流水线跑通：`cf-preview.yml` 构建 + 上传 **8,164 文件 / ~959MB**，
  预览站 **https://preview.tradego-preview.pages.dev** 已可访问。
- 关键 URL 校验：`/` 302→`/en/`、`/en/` 200、`/zh/` 200、`/en/products/` 200、
  `/en/steel-prices/` 200、`/sitemap.xml` 200（1.03MB）、`/robots.txt` 200。
- **30 URL 逐页对比**（对 www.tradego-fasteners.com）：28 条 200 且 title 完全一致；
  另 2 条（/en/blog/、/en/quality/）两侧同为 404（是我猜的路径，不存在）→ 实际 28/28 一致。
- 新增 `cf-worker/_worker.js`（Pages 高级模式）：承接 middleware 的
  根路径 geo→语言跳转（98 国映射与原 `src/proxy.ts` 一致）、`/go?k=` 破例入口、
  静态资源长缓存头、以及 `/api/*` 过渡期回源 `https://tradego-fasteners.vercel.app`。
  `scripts/cf-prepare.sh` 已把 worker 拷进 `out/_worker.js`。

## 未完成（阻断切站）
1. **9 个 API 路由仍在 Vercel**（chat / email-webhook / inquiry / product-upload / quote /
   seo-stats / steel-prices / unsubscribe / whatsapp-notify / whatsapp-optin）。
   其中 inquiry、quote 依赖 `node:fs` 落盘队列 + Telegram/Resend/CRM sink，需改写成
   KV/D1 版 Worker，否则不能在关 Vercel 前完成。**当前用 worker 反向代理顶住，属于过渡态。**
2. **DNS 尚未切**：NS 仍为 `ns1/ns2.vercel-dns.com`。切 CF 必须先建 zone、原样复制
   MX(`15 smtp.google.com`)、SPF(`v=spf1 include:_spf.google.com include:amazonses.com ~all`)、
   两条 google-site-verification TXT、CAA，并把 TTL 降到 300，再改 Name.com 的 NS。
3. **29 条 next.config redirects + 33 个下线供货目录 slug** 仍需并入 `_redirects`/worker（现只有 `/ /en/ 302`）。
4. 其他两个 Vercel 项目 `yoke-voltage-regulator`、`chinatianmai` 的归属未定 —— 团队级降 Hobby 会连带影响。

## 决策口径
- 不通过「全部验证」就不关 Vercel 自动续费；宁可多付一周期，也不接受站点或邮箱中断。
- 所有改动可回滚：worker 在 git，DNS 变更前先导出记录快照。

### 2026-12-23 08:15 LA / 00:15 CST（+1）
- worker 上线并验证：`/` 按国家 302（US→/en/、DE→/de/、CN→/zh/）、`/go?k=` 302 并种 cookie、
  `/_next/static/*` 带 `cache-control: public, max-age=31536000, immutable`、`/api/*` 走 Vercel 回源（响应头 x-cf-api-proxy=1）。
- **220 条 redirects 全部生效**（next.config 的旧 slug 别名、软 404 修复、%20 修复）：
  实测 `/en/quote/`→308 `/en/contact/`、`/en/products/ibr-roofing-nails/`→308 `/en/products/ibr-nails/`、
  `/en/industry/algeria-fastener-market-complete-guide/`→308 新 slug、`/fr/industry/nigeria-port-upgrades-raise-fastener-procurement-risks/`→308 合并页。
- **CF zone 已建**：`tradego-fasteners.com`（Free，NS = nora/wells.ns.cloudflare.com），
  自动导入的记录经 CF 权威 NS 核对齐全：MX `1 smtp.google.com`、SPF、`_dmarc`、
  `google._domainkey`（DKIM）、两条 google-site-verification、CAA 4 条。
- Pages 自定义域名 `tradego-fasteners.com` / `www.tradego-fasteners.com` 已挂上，状态 **pending**（等 NS 生效）。

## 卡点（需要老板本人）
**Name.com 登录态已失效**：只留用户名/密码表单，Google SSO 提示「该 Google 账号未绑定 name.com」。
→ NS 从 `ns1/ns2.vercel-dns.com` 改到 `nora/wells.ns.cloudflare.com` 这一步做不了。
在 NS 切换前不能关 Vercel：域名 DNS 还在 Vercel，关掉等于站点+邮箱一起断。

# 切换手册：Vercel → Cloudflare（2026-12-23 夜）

## 已完成（按时间）

| 时间 (PST/CST) | 动作 | 结果 |
|---|---|---|
| 12-23 08:30 / 00:30 | DNS 记录瘦身 | 200 → 18 条，删掉 182 条 Vercel 自动铺的子域 A |
| 12-23 08:45 / 00:45 | apex/www 改为 CNAME → `tradego-preview.pages.dev` | 16 条记录，apex 走 flatten |
| 12-23 08:52 / 00:52 | 补 Pages **生产** 部署（此前 canonical 为空） | `tradego-preview.pages.dev` 200 |
| 12-23 09:00 / 01:00 | **Vercel 面板改 NS** → `nora/wells.ns.cloudflare.com` | 面板显示 External DNS，注册局待生效 |
| 12-23 09:05 / 01:05 | 30 URL 逐页对比（Vercel 现网 vs Pages） | **30/30 一致**，另含 3 条 404 也对齐 |

## 关键事实

- 域名是 **Vercel 代注册**（`serviceType: zeit.world`，Registrar: Vercel，$11.90/年，2027-04-21 到期，自动续费开）。
  **没有 Name.com 账号**，NS 只能在 Vercel 面板改，改名后有 `Restore Original Nameservers` 一键回滚。
- 9+1 个 `/api/*` 仍由 Pages 的 worker 反代到 `tradego-fasteners.vercel.app`（响应头 `x-cf-api-proxy: 1`）。
  实测 `/api/steel-prices/` 200，JSON 正常 → **只要 Vercel 项目还在，表单/报价/退订都不断**。

## 切完 DNS 之后的验收清单

1. `dig NS tradego-fasteners.com @a.gtld-servers.net` 出现 `nora/wells.ns.cloudflare.com`
2. CF zone 状态 `initializing` → `active`
3. Pages 两个自定义域名 `pending` → `active`，证书 `certificate_authority: google`
4. `curl -I https://www.tradego-fasteners.com/en/` → `server: cloudflare`，无 `x-vercel-id`
5. `curl -I https://tradego-fasteners.com/en/` 同上（apex flatten 生效）
6. 重跑 `python3 scripts/cf-compare-urls.py --a https://tradego-fasteners.vercel.app --b https://www.tradego-fasteners.com`
7. 抽查 `/api/steel-prices/` 200、`/go?k=...` 302、`/products/hex-nuts/` 302→`/en/products/hex-nuts/`
8. 发信自检：MX 仍 `smtp.google.com`，SPF/DKIM/DMARC 未变（`dig @nora` 核对）

## 关 Vercel 订阅（只在这些都过了之后）

- 入口：Vercel → Team Settings → Billing → 取消 Pro（团队级）。
- **风险**：团队降 Hobby 会连带 `yoke-voltage-regulator`（kk-electric.com）、`chinatianmai`、`workspace`。
  Hobby 仍可部署与跑 Functions，但按 ToS 不允许商业用途；kk 站如继续商用需另行迁走或保留 Pro。
- 回滚：DNS 层在 Vercel 域名页点 `Restore Original Nameservers`；记录层用
  `docs/cloudflare-migration/dns-backup-2026-12-23/` 的 BIND 文件 Import。

## 已知待办（不阻塞今晚）

- `/api/*` 迁 Pages Functions（去重队列换 KV），完成后才能删 Vercel 项目。
- `_domainconnect` CNAME 仍指向 vercel-dns，切完可删。
- kk-electric.com 与 chinatianmai 的去向（Hobby 或迁 CF）。

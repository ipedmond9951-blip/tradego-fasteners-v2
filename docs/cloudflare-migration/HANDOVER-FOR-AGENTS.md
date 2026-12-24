# TradeGo 站点交接说明（Cloudflare 版）— 给后续接手的 Agent

- 生效日期：2026-12-24（迁移完成并验收通过）
- 适用对象：任何接手 www.tradego-fasteners.com 运维、内容发布、SEO、巡检的 Agent
- 一句话现状：**静态站 + 全部 9 个 /api 都在 Cloudflare Pages 上跑，Vercel 只剩域名注册商角色，已无部署能力。**

---

## 1. 拓扑（现在长什么样）

| 层 | 事实 |
|---|---|
| DNS | Cloudflare 托管，zone `405456b543a97d29bf0cada5b7b776bf`，NS = `nora.ns.cloudflare.com` / `wells.ns.cloudflare.com` |
| 记录 | apex 与 www 均 `CNAME → tradego-preview.pages.dev`（proxied）；公网 A 为 CF 边缘 `104.21.96.42` / `172.67.172.253` |
| 托管 | Cloudflare Pages 项目 `tradego-preview`，**生产分支 main**；两个自定义域均 active |
| 应用 | Next.js 静态导出（`out/`）+ `cf-worker/_worker.js`（Pages Functions 风格单文件 worker） |
| 接口 | 9 个 `/api/*` 全部自托管：`steel-prices` `chat` `quote` `inquiry` `whatsapp-optin` `seo-stats` `email-webhook` `product-upload` `unsubscribe` |
| 接口标记 | 自托管响应统一带 `x-cf-api-local: 1`；未知 `/api/*` 直接 404（**不再回源 Vercel**，旧标记 `x-cf-api-upstream: legacy-vercel` 应永远不出现） |
| 邮件 | Resend（key 名「TradeGo CF Worker」，Sending access，限 tradego-fasteners.com）；询盘 = Telegram + 销售邮件 + 客户回执；退订转发 `unsubscribe@tradego-fasteners.com` |
| 去重 | KV `tradego-inquiries`（`62f6baf46b564837a06e78761643ee69`），Pages 绑定名 `INQUIRY_KV`，TTL 15 分钟 |
| 证书 | CF 自动签发，四主机（tradego/-www、oulibang/-www）握手正常 |
| Vercel | 团队 `team_zpNihQv4m6nG8EPZqu079v8k` 仍 hobby，因 fair-use 超额暂停至 2027-01-22，`*.vercel.app` 402；**只保留域名注册商身份** |

oulibang.com 也在 Cloudflare（Pages 项目 `oulibang`，注册商阿里云，zone active）；chinatianmai.com 是第三方 CDN 故障、不在我方账号内，都不用处理。

---

## 2. 发布（唯一路径，别发明第二条）

```bash
cd ~/workspace/tradego-fasteners-v2
# 1) 内容/代码改动提交到 cf-pages-preview 分支（生产用它的 worker + main 的内容）
git switch cf-pages-preview && git add -A && git commit -m "..." && git push origin cf-pages-preview
# 2) 触发生产部署（branch=main 表示内容取 main，worker 取本次 ref）
gh workflow run cf-preview.yml --ref cf-pages-preview -f branch=main
# 3) 等 run success，再回读线上验收
gh run list --workflow cf-preview.yml --limit 3
curl -s https://www.tradego-fasteners.com/en/ | grep -o "<title>[^<]*"
```

- **Cloudflare Pages 没有每日部署次数上限**。Vercel 时代的「每天最多 1 次构建 / 额度每月 24 日刷新 / deploy-freeze.py / deploy-flush.sh」全部作废，`scripts/vercel-audit.sh` 也不再跑。
- **禁止**：本机 `npx wrangler pages deploy` 直发、手工上传、直接改线上部署（会绕过 Actions，审计判违规）。
- 回滚：Pages 控制台把上一次成功的生产部署 Retry/Rollback；worker 回滚等价于切 `cf-pages-preview` 到旧 commit 后重新 dispatch。

---

## 3. 凭据与变量（名称公开、值不外泄）

- GitHub Secrets（仓库 `ipedmond9951-blip/tradego-fasteners-v2`）：`CLOUDFLARE_API_TOKEN`（token 名 `ci-pages-deploy-2026-12`，Pages Write + Account Settings Read，account scoped）、`CLOUDFLARE_ACCOUNT_ID`。
- Pages 环境变量（production + preview）：`RESEND_API_KEY`、`UNSUB_SECRET`、`UNSUB_FORWARD_TO`、`INQUIRY_EMAIL`、`TELEGRAM_BOT_TOKEN`、`TELEGRAM_CHAT_ID`。
- Vercel：团队 API token 用 `python3 scripts/vercel-token.py` 取（只在需要查 billing/域名时用）；账号已开 TOTP 2FA，密钥在 Edmond 的 1Password，本机只留 `~/.secrets/vercel-2fa/recovery-codes.txt`（600，仅恢复码）。
- 任何情况下不把 token / cookie / 恢复码写进文档、日志、聊天或定时任务 query。

---

## 4. 交接后必跑的验收清单（只读）

```bash
B=https://www.tradego-fasteners.com
# DNS（必须 Status=0；本机 dig/curl 有 fake-ip 劫持，不能当判据）
curl -s -H 'accept: application/dns-json' 'https://cloudflare-dns.com/dns-query?name=www.tradego-fasteners.com&type=A'
# 页面
for u in /en/ /zh/ /en/products/ /en/steel-prices/; do curl -s -o /dev/null -w "%{http_code} $u\n" $B$u; done
# 跳转哨兵
curl -sI $B/products/hex-nuts/ | head -3          # 期望 308 → /en/products/
# 接口归属
curl -sI $B/api/steel-prices/ | grep -i x-cf-api   # 期望 x-cf-api-local: 1
curl -s -o /dev/null -w "%{http_code}\n" $B/api/does-not-exist   # 期望 404
curl -s -o /dev/null -w "%{http_code}\n" "$B/api/unsubscribe?t=deadbeef"  # 期望 400
# 证书
openssl s_client -connect www.tradego-fasteners.com:443 -servername www.tradego-fasteners.com </dev/null 2>/dev/null | openssl x509 -noout -subject
```

2026-12-24 实测基线：上述全绿；sitemap 5,374 条随机抽 20 条全 200；`/en/`、`/zh/` HTML 内 `vercel` 字样为 0。

2026-12-24 二次复核（只读）：DoH apex/www 均落 CF 边缘 `104.21.96.42`/`172.67.172.253`；`/en/ /zh/ /en/products/ /en/steel-prices/ /en/contact/ /en/about/ /en/faq/` 全 200；sitemap 抽 19 条（9 语种）全 200；9 个 `/api/*` 响应均带 `x-cf-api-local: 1`、无 legacy 回源标记；未知 `/api` 404、坏 unsubscribe token 400；四主机（tradego/-www、oulibang/-www）证书均 CF 签发、到期 2027-02-21；邮件 DNS 齐全（MX `smtp.google.com`、SPF google+amazonses、DMARC p=none、`resend._domainkey` 公钥在）；`_next` CSS/JS 200；apex 308 → `/en/` 200；HTML/响应头无 vercel 残留（`server: cloudflare`）。唯一修复项见 §5.2。

---

## 5. 已知遗留（不影响可用，接手别误当故障）

1. `/blog/*` 是历史幽灵路径：302 → `/en/blog/*` → 404；sitemap 与内链都无引用。要治理就加一条 `_redirects` 301 到 `/en/industry/`，需一次生产发布。
2. ~~`/api/product-upload` 收到非 multipart 体时返回 500~~ **已修复（2026-12-24，commit `2bcea380b`）**：非 `multipart/form-data` 或表单解析失败均返回 400（`Expected multipart/form-data` / `Invalid multipart form`），不再误报 500；正常 multipart 上传链路不变。
3. Vercel 后台对 `tradego-fasteners.com` 的 www 显示「Invalid Configuration」——DNS 已迁 CF，纯显示，无影响。
4. `/products/hex-nuts/` 走 308、其余 legacy 前缀走 302 到 `/en/*`，是 worker 里的固定映射，别当随机行为改。
5. 工作区 `content/articles/*.json` 有流水线未提交改动（约 437 个文件），发布前需先决定是否合并，不要直接 `git add -A` 混进别的提交。
6. ~~`cf-deploy.sh` 并跑会互踢 push；等 run 时对 cancelled run 空转 30 分钟误报失败~~ **已修复（2026-12-24，commit `12f3dd874` / `5378fc11c`）**：脚本开头有 mkdir 单实例锁（陈旧锁按 pid 自动接管），push 被拒会按最新远端重算重试一次；等待阶段改为在该 sha 的全部 run 里挑第一条非 `cancelled` 的。并发/重复派单不再是故障来源。
7. `/api/email-webhook` 非法 JSON 已由 500 改为 400（commit `2b9aa49ca`）；Resend 正常事件路径不变。

8. **根路径与双斜杠（2026-12-24 已修）**：`/` 一跳 308 直达 `/en/`（旧表 `/en` 少尾斜杠导致两跳）；路径含 `//` 时 worker 先 301 归一，`//en/` 不再落 404。改 redirects 表后须重跑 `node --experimental-strip-types scripts/cf-gen-redirects.mjs` 并更新 `cf-worker/.nextconfig.sha256`。
9. **发布等待遇到「全 cancelled」**：若某 sha 的全部 run 都被 concurrency 取消（说明之后又有新提交），脚本 3 次确认后快速失败并报出远端新 sha，重跑 `cf-deploy.sh` 即可，不会再空转 30 分钟。
10. **Vercel 时代脚本仍在 `scripts/`**（`vercel-*.sh|py`、`deploy-ledger.py`、`_vercel-deploy-error.sh` 等 20+ 个）：launchd 任务已全部 `.disabled`，cf-deploy/巡检均不引用，生产零依赖；如需清理按清单整体归档，别单独删 `_prev-prod-sha.py` 的依赖。
11. **冷邮追踪未启用**：`PUBLIC_URL=http://localhost:3000` → `getPublicBaseUrl()` 返回 null，`/api/marketing/track/*` 从未被注入过邮件，404 不影响在发邮件；要开追踪需改 `tradebrain-v2/server/.env` 的 `PUBLIC_URL`，属外发邮件内容变更，需 Edmond 批准。

---

## 6. 明确不做 / 不做主的事

- **域名不转出**：tradego-fasteners.com（2027-04-21，$11.90/年）、kk-electric.com（2027-05-08）、aiming.company（2027-12-23）继续留在 Vercel 作注册商，自动续费保持开启。
- **chinatianmai.com 不处置**（第三方 CDN 层 403，非我方账号）。
- **kk-electric.com 主站保持不动**。
- oulibang 站新闻配图疑似 AI 生成（展会横幅出现他牌 SINO CHEM GLOBAL），对外宣传前需 Edmond 确认，未经确认不要新发。
- 素材里出现蓝白「FASTENERS & BOLT WORLD」箱子属客户信息，一律不外发；发布前先抹标识。

---

## 7. 相关文档

- `docs/cloudflare-migration/PROGRESS.md` — 迁移全过程与每次变更证据（按时间倒序读最新节）
- `docs/cloudflare-migration/vercel-2fa.md` — 2FA 现状与凭据位置
- `docs/cloudflare-migration/dns-backup-oulibang/records-before.json` — oulibang 迁前 DNS 备份（回滚依据）
- `logs/vercel-usage-watch.md` — 巡检台账（gitignored，只在本机）
- 定时任务口径：每小时巡检（只读 5 项）、每日 Cloudflare 合规审计（查是否绕过 Actions）、周内容运营（D.4 已改为 CF 发布路径且无次数上限）

## 2026-12-24 变更：SSL/TLS 模式 full → full (strict)

- 变更前值：`full`（实际是「Automatic SSL/TLS」自动模式，最近扫描结果 Full，下次扫描 2027-01-15）；现已显式钉成 `full (strict)`。
- 变更方式：Dashboard → SSL/TLS → Configure encryption mode → Full (Strict) → Save（账号 56922fda…，zone 405456b54…）。
- 验证：`curl https://api.cloudflare.com/...` 无法用 wrangler OAuth token（已过期/无写权限），改在后台页内 API 读回，`settings/ssl` = `strict`；线上 `/en/ /zh/ /de/ /en/contact/ /api/steel-prices/ /api/seo-stats/ /sitemap.xml /llms.txt` 全 200，`POST /api/chat/` 200 有答复，无 526。
- 回滚：Dashboard 同路径选回 `Full`（或选回「Automatic SSL/TLS」）→ Save，约 1 分钟内全网生效。
- 未做：HSTS（`security_header.strict_transport_security.enabled` 仍为 false）。如需启用，按 `max-age=86400` 起，不带 `preload`、不带 `includeSubDomains`。
- 另注：`always_use_https` 显示 off，但 `http://` 仍 301 到 https（由 Pages/Worker 侧完成）；`min_tls_version` 仍是 1.0，可另行评估升到 1.2。

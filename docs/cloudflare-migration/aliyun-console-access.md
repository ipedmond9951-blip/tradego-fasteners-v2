# 阿里云控制台访问与「免登录」说明（oulibang.com / 域名注册商操作）

最后核对：2026-12-24 09:0x（本机 Mac mini，ego lite）

## 一、登录态到底存在哪

- ego lite 用的是**持久化 profile**：`~/Library/Application Support/Citro Labs/ego lite/Profile 1`
  - Cookie 库：`Profile 1/Cookies`（当前 9026 条；`.aliyun.com` 18 条）
  - `~/.ego-browser/state/` 只存任务空间与页面标签，不存 cookie。
- 所以：**只要 ego lite 进程不退出，重新打开 `dc.console.aliyun.com` 就是登录态**，不需要再扫码。

### 但阿里云真正的登录票据是会话级 cookie

| cookie | 作用 | 是否持久 |
|---|---|---|
| `login_aliyunid` / `_pk` / `_pks` / `_ticket` / `_csrf`（`.aliyun.com`） | 当前登录身份与 CSRF | **否，会话级**（浏览器彻底退出即失效） |
| `tfstk`（`.aliyun.com`，到期 2027-06-22） | 阿里统一登录 SSO 票 | 是 |
| `login_current_pk`（到期 2027-12-24）、`cna`、`isg`、`_uab_collina` | 设备指纹 / 风控标识 | 是 |
| `passport.aliyun.com` 的 `JSESSIONID` / `siv20` 等 | 登录流程内部状态 | **否** |

结论：
1. **几小时内再次操作 = 免登录**（浏览器没退出就行）。
2. **浏览器完全重启后 = 大概率要重新扫码**：真正的身份票 `login_aliyunid*` 是会话级，只有 `tfstk` 这类 SSO 票能尝试静默续登，成功率取决于风控。
3. **高危操作（改 DNS、过户、备案）即便登录态在，也会再要短信验证码** —— 2026-12-24 改 NS 时就是短信验证到 `136*****666`。这一步只能人工。

## 二、不建议做的事

不要把 cookie 导出成文件「保存登录态」：
- 等于把账号凭据明文落盘（阿里云 cookie 等价于登录权）；
- 会话级 cookie 导出后同样会失效；
- 异地/异常指纹复用易触发风控，可能把账号锁了。

## 三、要做到真正「免人工」，走 RAM + OpenAPI

已在 OpenAPI 文档确认存在修改 DNS 服务器的接口，无需登录控制台：

- API：`SaveBatchTaskForModifyingDomainDns`（Domain，版本 `2018-01-29`）
- 关键参数：`AliyunDns=false`、`DomainName=["oulibang.com"]`、`DomainNameServer=["nora.ns.cloudflare.com","wells.ns.cloudflare.com"]`
- 权限点：`domain:DnsModification`（update，资源 `acs:domain:*:{accountId}:domain/{DomainName}`）
- 查询结果：`QueryTaskDetailList`
- CLI：`aliyun domain SaveBatchTaskForModifyingDomainDns --AliyunDns false --DomainName.1 oulibang.com --DomainNameServer.1 nora.ns.cloudflare.com --DomainNameServer.2 wells.ns.cloudflare.com`

落地前提（一次性，需本人操作）：
1. 阿里云 RAM 建子账号，只授 `AliyunDomainFullAccess`（或更小的 `domain:DnsModification` 自定义策略）；
2. 给它建 AccessKey，存本机私密文件（mode 600，禁止外发/展示）；
3. 之后 agent 就能用 CLI/API 改 NS，全程不需要扫码。

注意：即便走 API，阿里云对注册商级操作仍可能触发人工审核或短信确认（本次是控制台短信验证）；API 路径是否能完全免验证需实际跑一次确认。

## 四、当前操作路径备忘（已登录态下最省步数）

- 域名列表：`https://dc.console.aliyun.com/next/index#/domain-list/all`
- oulibang.com DNS 修改：`https://dc.console.aliyun.com/#/domain/details/dns-modify?saleId=S2026400SF569491&domain=oulibang.com`
- 云解析控制台：`https://dnsnext.console.aliyun.com/authoritative/domains`
- ego 任务空间：`fix oulibang apex tls`（空间 id 102）

## 五、回滚

改回 `ns1.vercel-dns.com` / `ns2.vercel-dns.com` 即恢复 Vercel DNS（记录备份见 `dns-backup-oulibang/records-before.json`）。

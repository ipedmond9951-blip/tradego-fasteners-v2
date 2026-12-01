# 站外投放台账

> 与 `OFFSITE-GEO-OUTREACH-2026-12-01.md` 配套。每发一封记一行，7 天后无回音跟进一次，两次无回应则转下一个目标。

| 日期 | 对象 | 收件地址 | 主题 | Resend ID | 状态 | 跟进日 |
|---|---|---|---|---|---|---|
| 2026-12-01 | XTJ CNC（Top 8 Fastener Manufacturers in China 清单页） | sales@xtjcnc.com | A gap in your China fastener roundup: SABS 1195 and African import paperwork | 01a22edf-0613-71fe-9227-e32377a7b4a3 | 已送达（250 受理） | 2026-12-08 |
| 2026-12-01 | HAIZOL（Top 11 Industrial Fasteners Manufacturers + 采购平台） | info@haizol.com | Supplier submission: SABS 1195 fasteners for African construction projects | 01a22ee8-620e-70f8-9724-d7960772ca7b | 已送达（250 受理） | 2026-12-08 |
| 2026-12-01 | Yijin Hardware（Top Bolt, Nut & Screw Manufacturers in China 2026） | info@yijinsolution.com | Suggestion for your China bolts & nuts manufacturers list: the Africa compliance gap | 01a22f73-b6af-762b-a011-fbe600d20fb2 | 已送达（250 受理） | 2026-12-08 |

## 发送技术备注

- 通道：Resend HTTP API，发件身份 `Edmond | TradeGo Fasteners <sales@tradego-fasteners.com>`，Reply-To 同址，回复会经 ImprovMX 转发到 Gmail。
- 坑 1：直接 `urllib` POST 被 Cloudflare 拦成 403 `error code: 1010`（缺浏览器指纹/UA）。**加 `User-Agent` 头即通**，后续脚本沿用。
- 坑 2：Resend 免费档日配额 100 封，冷邮件管线会把额度吃满，`429 daily_quota_exceeded`。配额在 UTC 00:00 重置（= PST 16:00），跨点发送要等重置，不要重试轰炸。

## 待办

- 2026-12-08 跟进两封（无回音则发一封 60 字内的追问，只问"是否需要资料"）。
- 四个免费目录（Europages / Kompass / go4worldbusiness / TradeBoss）注册未做：表单需要公司注册地址、固定电话、营业执照信息，需业务确认后再填，避免公开错误信息。

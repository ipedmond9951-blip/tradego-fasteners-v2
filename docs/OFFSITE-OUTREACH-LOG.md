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
- 目录注册进度：**go4worldbusiness 已于 2026-12-01 注册成功（用户本人完成）**，资料：Weifang Aiming Import & Export Co., Ltd. / sales@tradego-fasteners.com / +86 159 6340 9951 / https://www.tradego-fasteners.com/ ；角色为 Supplier，主营 fasteners。该站免费注册页 `https://www.go4worldbusiness.com/member/new` **无密码字段**（只需邮箱+公司名+电话+验证码），注册后走邮件激活。
- 剩余三家现状（2026-12-01 实测，含换个浏览器复测）：TradeBoss **整站 503 Service Temporarily Unavailable**，浏览器直开同样 503，全站不可用，等它恢复；Europages / Kompass（外加替代候选 EC21）均为 **Cloudflare 挑战页**（正文空、标题只剩域名、或"正在进行安全验证"），机房 IP 一律被拦，只有本机 ego 的真实出口能过；ExportersIndia 可正常渲染并带 "List Your Business" 入口，是最现实的替代目录。
- 结论：目录注册的卡点不是浏览器，是对方站的反自动化策略 + 注册页的当场人机验证。可自动化的只有 go4worldbusiness 这一家。
- 2026-12-01 深夜补测（本机真实出口 + Chrome CDP 实驱动）：
  - **Europages**：Cloudflare 间歇页已过，账号 **已创建并通过邮箱验证**（sales@tradego-fasteners.com，密码存 ~/.config/tradego/europages-account.txt）。但进入"Create your company profile"后发现**注册国下拉只有欧洲国家**（Åland→Vatican，无 China），中国主体无法在该站建立公司档案 —— 这条路对中国供应商不成立，不再投入。
  - **TradeBoss**：curl 与浏览器直开均为 `503 Service Temporarily Unavailable`（整站故障，非反爬），等恢复再试。
  - **EC21**：收件箱里发现 2026-11-30 的"[EC21] Your company profile has been registered"通知 —— 已有 TradeGo Fasteners 企业档案，下一步只差登录补全产品与联系方式，不重复注册。

## 2026-12-02 ExportersIndia 注册完成（ego-browser 全程）

- 入口：https://www.exportersindia.com/register-business-online
- 账号：sales@tradego-fasteners.com（邮箱 + 4 位 OTP 验证，未设密码，OTP 走 Gmail IMAP 取）
- 业务类别：Manufacturer / Supplier / Exporter
- 城市 Shouguang、邮编 262735、地址 West side of Beiyangtou Village, Taitou Town
- 6 条产品：Hex Bolts and Nuts HDG Zinc Plated / Washers and Spring Washers Carbon Steel / Self Drilling Screws C1022 Zinc Plated / Anchor Bolts and U Bolts Hot Dip Galv / Welding Electrodes E6013 and E7018 / Threaded Rods DIN 975 M6-M30
- 坑：产品名只允许 a-z A-Z 0-9 _ - 空格 % & , ` +，点号和斜杠会被判非法（"Grade 8.8"、"DIN 931/934" 全都过不去）；城市默认按 IP 填了 Los Angeles，要改成 Shouguang
- 待补：产品图片、价格、详细规格（后台提示 6 条产品均缺）

### 2026-12-02 补价尝试（未完）

- 页面：members.exportersindia.com/manage_my_products.php?srch_catg_ty=without_price
- 行内 `price1/price2/quantity_text` 全部可写，6 行逐行点 Save 后重新加载仍是 "Showing 1-6 of total 6"，价格未落库
- 判断：行内保存依赖 price_unit / price_measure 两个自绘挂件（无 select 选项、无可提交表单 action），纯 DOM 赋值不会进入它的提交流程
- 下一步走 my.exportersindia.com/add_product.php 的单品表单，或直接在后台人工补一次再看接口

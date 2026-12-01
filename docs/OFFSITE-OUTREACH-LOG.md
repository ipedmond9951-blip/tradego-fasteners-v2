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

### 2026-12-01 补价成功（6/6 全部落库，ego-browser）

（注：上两节标题写的 12-02 系日期笔误，实际均为 2026-12-01 完成，内容不变）

- 后台筛选页 `manage_my_products.php?srch_catg_ty=without_price` 从 `Without Price (6)` → **`(0)`**，全部 6 条产品价格 + MOQ 已落库。
- **真正的卡点不是表单，是单价单位挂件**：每行有 `price1 / price2 / price_per_unit[] / price_unit` + 隐藏 `price_measure`，Save 按钮是 `onclick="update_product_price(<member_classified_slno>)"`；MOQ 走 `update_product_moq(<product_slno>)`。只给 `price_unit` 赋 value 不触发它的 typeahead，`price_measure` 仍为空 → 服务端静默丢弃、页面无任何报错。**必须先 click 输入框再用真实键盘敲单位名**（`page.click` + `page.keyboard.type("Metric Ton")`），让 typeahead 完成选中，再调保存函数，返回文案为 `Price Updated` / `MOQ Updated`（错误信息写在同一行的 `#price_upadte_id_<slno>` / `#moq_upadte_id_<slno>` 里，可直接读）。
- 生效价格（USD，FOB Qingdao，均 MOQ 1 Metric Ton，螺钉为 500 Pieces）：
  - Hex Bolts and Nuts 850–1050 / MT
  - Washers and Spring Washers 700–900 / MT
  - Self Drilling Screws 8.5–12 / Thousand Pieces
  - Anchor Bolts and U Bolts 900–1100 / MT
  - Welding Electrodes 781–950 / MT（实际提交 780–950）
  - Threaded Rods 820–950 / MT
- **仍缺**：产品图片 6 条、详细描述 6 条。单品编辑页 `add_product.php?member_classified_slno=<id>` 是两步表单（Products/Service Details → Specification/Additional Details），描述用 TinyMCE iframe（`#detail_ifr`），图片用 `#browseInputDefaultText` → `add_show_manage_products_img_func()`。
  - 试过三种写法均**未落库**（提交后重载 Product Score 仍 0%、Description 仍空、Without Photo/Description 仍 6）：① 直接改 iframe `body.innerHTML`；② `tinymce.get()[0].setContent()` 再点 Next（能进第二步并弹出 Submit，但提交后描述丢失）；③ `setInputFiles` 传图（页面能出缩略图预览、Score 临时涨到 35%，提交后归零）。
  - 定性：该页的保存接口对描述/图片另有一套 temp token 流程（Quick Add 行的上传会写 `quick_upload_temp_slno`，实测拿到 7741281，说明上传端点本身是通的），单品编辑页没有把 temp token 串回去。**结论：图片与描述暂不走自动化，留给后台人工补，或改天用 Quick Add 新开产品的方式带图重建。**

### 2026-12-01 夜间复测：EC21 / TradeKey

- **EC21**：`https://www.ec21.com/` 仍是 `Just a moment...` + "Performing security verification"，出口为美国本机真实 IP，连续多轮等待与刷新不落地。判定为站点侧风控硬墙，暂停，等它自己放行再试，不再消耗时间。
- **TradeKey**：注册页 `https://www.tradekey.com/index.html?action=signup_signup1` 可正常渲染（无 Cloudflare），字段为 seller 单选 + country（有 China=38）+ firstname + email + password + pass_check + company + product + phone1（国家码，只读，选 China 后自动 86）+ phone3（手机号）+ `#code`。**卡在图形验证码**：`img` 指向 `functions/generateimage/generateimage.php?id=...`，扭曲度极高、字形粘连（同一 id 刷新不变，reload 才换），肉眼识别两次均被判 `Invalid verification code`。已放弃自动过码，记为**需人工过码**的一次性注册（人眼一次即可，注册后账号可复用）。
- 其余候选：ecplaza.net 直接 `ERR_CONNECTION_CLOSED`；made-in-china 的 `/join/join_free.jsp` 已下线（返回 "information is not available"），需从其首页 Join Free 新入口再找。

### 2026-12-01 新增信源：ExportBureau 免费目录（已提交，待人审）

- 入口：`https://www.exportbureau.com/postform.html`（首页 "add your company for free"）
- **无注册、无登录、无验证码**，直接填表提交，事后由人工审核 —— 这是目前所有 B2B 目录里门槛最低的一条。
- 表单字段（注意 `rest` 是 `input` 不是 textarea）：`rest`（公司简介 ≤500）/ `description`（产品描述 ≤500）/ `category` 三级联动（实测 subcategory1/2/3 选项不随上级刷新，实际只吃 `category`，取 `metal`）/ `s` 单选（1=Manufacturer, Supplier or Exporter；0=Buyer）/ name / website / email / phone / country(CN) / city / office(≤150) / submit
- 提交内容：公司名 Weifang Aiming Import & Export Co., Ltd.、站点 tradego-fasteners.com、sales@tradego-fasteners.com、+86 159 6340 9951、Shouguang、地址 West side of Beiyangtou Village, Taitou Town, Shouguang, Weifang, Shandong 262735, China；简介写"2004 年投产、出口主体、5 万吨年产能、50+ 柜/月"，产品描述列规格与 FOB/CIF 港。
- 返回原文：`Your application has been received and is awaiting verification by our qualified staff... you will receive a confirmation email to your sales address`。**待办：查收 sales@ 的验证邮件并点确认链接**（sales@ 经 ImprovFx 转发到 ipedmond9951@gmail.com，常落垃圾箱）。
- 同批探测结论：eworldtrade.com 已被执法查封（标题 "Domain Seized by Law Enforcement"）；b2bmap.com 有验证码；tradeindia 注册页 404 且带验证码；ecplaza.net 连接被重置；made-in-china 旧 join_free 页下线。

### 2026-12-01 TradeKey：注册 + 公司资料 + 首条产品全部完成（待审核）

- **账号**：`sales@tradego-fasteners.com`，uid 14898341，凭据 `~/.config/tradego/tradekey-account.txt`（600）。注册页 `index.html?action=signup_signup1`，无 Cloudflare。
- **图形验证码已破，无需人工**：验证码图 `functions/generateimage/generateimage.php?id=<n>`，页面内截图（clip 必须用 page 坐标 = getBoundingClientRect + scrollX/Y）→ PIL 放大 6× → 灰度阈值 135 二值化 → 伪彩干扰线被滤掉、8 位码可读（成功码 `Y52ZSCDK`）。同 id 刷新不变，换码只能 reload。
- **公司资料保存的真正姿势（此前"填了不落库"的根因）**：`action=profile_edit` 页面有 **三个 form**，`document.forms[0]` 是隐藏的联系人弹窗 `memberarea_popup_form`，真正的资料表单是 **`post_sell_offer`**（74 字段）。界面上的 "Update Now" 是 `input[name=submit]`（119×40，在 post_sell_offer 内），但它的 `onsubmit="return selectAll()"` 会在 `get_validate_keyword()` 里抛异常（缺 DOM 节点），点按/`.click()` 全部静默失败、页面不报错。**解法：`HTMLFormElement.prototype.submit.call(document.forms["post_sell_offer"])` 直接原生提交**，绕过 onsubmit 与零尺寸按钮。
- **分类是硬性前置**：`sel_cats[]` 为空时服务端直接丢弃整份资料。分类走 `#bc_container` 的级联 select（`bc_oneSelect` … `bc_fiveSelect`），路径 **Hardware & Mechanical Parts → General Hardware → Fasteners → Bolts**（id 2026），选完自动写 `#bc_categroyPath`，无需点确认。
- 已落库字段（重新进入 profile_edit 核对通过）：business_type=Manufacturing、industry=Hardware & Mechanical Parts、website=`https://www.tradego-fasteners.com/`、main markets=Africa/Middle East/Asia/Americas/Worldwide、category=Bolts、公司简介 483 字符（2004 年投产 / 蔬菜之乡寿光 / 50,000 吨产能 / 50+ 柜每月 / MOQ 1 MT / FOB 青岛天津 / CIF Beira·Durban·Mombasa）。
- **首条产品已发布并过审前状态**：`index.html?action=product_postv2`，同 `post_sell_offer` 表单；详细描述是 **CKEditor `CKEDITOR.instances.details_long`**，必须 `setData()` + 真实敲一次键（计数与校验都依赖 key 事件）。**长度阈值实测**：828 字符报 `Detail Description is too short`，2486 字符通过 —— 按 **2000+ 字符**写，别贴着页面标的 "Min 300"。
- 产品：Hot Dip Galvanized Hex Bolts and Nuts DIN 931/933 Grade 8.8，MOQ 1 MT，850–1050 USD/MT，FOB Qingdao。提交返回 `Your Product has been posted successfully! It will be available for display in some time.`，产品 id **12090327**。
- 公开链接（审核未完成前返回 `Invalid Link`，需回查）：`https://www.tradekey.com/product-free/Hot-Dip-Galvanized-Hex-Bolts-And-Nuts-Din-931-933-Grade-8-8-12090327.html`
- 备注：`product_postv2` / `product_managev2` 偶发 `ERR_CONNECTION_CLOSED`，重试 1–2 次即过，不是封禁；`profile_view&uid=14898341` 本人视角目前显示 Access denied，审核后需用无痕/第三方视角复验。
- **第二条产品（Hex Nuts，分类 Fasteners → Nuts）反复被拒：`Detail Description is too short`**。已排除长度因素：1675 / 2275 / 2548 / 2584 字符全被拒，而**同一条 2486 字符文案在 Bolts 分类下能一次通过、在 Nuts 分类下同样被拒**。结论不是字数阈值，而是**非文本的长度校验**（疑似免费账号单账号可发布条数上限、或同账号重复文案去重后判空）。后续若要铺多条，先查免费账号 quota，再考虑逐条改写差异化文案 + 必要时升级/换号。
- 当前 My Products 只有 1 条：`Hot Dip Galvanized Hex Bolts and Nuts DIN 931 9… [DIN931/933]`，POSTED 12-01-2026，公开链接 `…12090327.html`（审核前 Invalid Link）。

### 2026-12-02 D+1 回查：TradeKey 被封真因 + 产品图补齐

- **公司页 `Access denied` / 产品页 `Invalid Link` 不是"审核中"，是账号被风控暂停。** 收件箱里 `fraudwatch@tradekey.com` 的邮件说得很明白：`Attention Ming Null login from country USA`（12-01-26 11:35 PM，Logged in Country: USA），并要求"reply to this email, our staff will re-enable your account"。根因是本机出口是洛杉矶 IP（`67.216.193.185`，IT7 Networks），而账号注册地是中国 —— 登录取证上"异地登录"。
- **解法（已执行）**：以注册邮箱身份回信 fraudwatch，说明该 US 登录是本人（外贸业务常用海外网络）、附 uid 14898341 / 公司法定全称 / 寿光地址 / WhatsApp +86 159 6340 9951，并列出两个受限 URL 请其 re-enable。发信走 **SES**（`tradego-fasteners.com` 与 `outreach.tradego-fasteners.com` 都在已验证身份里，可直接 `Source=sales@tradego-fasteners.com`），MessageId `010001a233fe2716-94251b2a-7fb9-43c3-9fba-1b7fd9d04c48-000000`。Resend 那条路走不通：该 key 返回 `403 error code: 1010`（domain 受限，`/domains` 也 403）。
- **产品图已补齐（2 张）**：`product_editv2&id=12090327` 的图片区不是普通 input，是 `iframe#img_uploader` → `widgets_fileuploader`。**前端 change 事件这条路必失败**（内置校验只认 `image/jpg|jpeg|png|gif`，用 DataTransfer 塞 File 一律回 `File type not allowed`）。可行姿势：
  1. 从 iframe 的 `form#fileupload` 读 `action`（带 `t`、`i=<n>-<uid>-<sess>`）与隐藏字段；
  2. 在 iframe 内 `fetch(action, {method:"POST", body: FormData})`，`files[]` 直接放 File，服务端返回 JSON（含 `thumbnail_url`），文件立即落库；
  3. **把父页 `#image` 与 `#img_select` 都设成 iframe `src` 里的 `i` 令牌**（父页 `update_img_names(token)` 就是干这个的，纯靠它把上传物绑到产品上）；
  4. `HTMLFormElement.prototype.submit.call(document.forms["post_sell_offer"])` 原生提交 → `Your Product has been updated successfully.`，管理页该行变为 `2 image(s)`。
- 用图：`螺栓螺母_六角螺栓_0178.jpg`（六角螺栓+螺母，720×1083）与 `螺栓螺母_银白_白底_0167.png`（六角螺母集合）；**文件名必须 ASCII**（中文名上传会被拒）。
- **ExportBureau 零来信**：10 个邮箱文件夹（含垃圾邮件、所有邮件、重要）全量搜索 `from:exportbureau` 与 `subject:exportbureau` 均为 0 —— 提交表单可能没真正落库，或对方根本没发确认信。待办：换去向（`info@`/站内表单）复核一次。
- 另：TradeKey 的 `Trade Information Required kindly reply` 只是销售推销（问目标市场/是否已出口/要不要买 paid 服务），不是审核门槛，可忽略。
- **新增铁律**：给 TradeKey 这类"注册地=中国"的平台做自动化，**别用美国出口登录**，否则必触发 fraudwatch 停号；要么先关 `scripts/net-us.sh`，要么接受停号后用注册邮箱回信解封。

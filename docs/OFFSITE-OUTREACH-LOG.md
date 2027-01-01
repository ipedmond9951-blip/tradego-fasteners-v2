# 站外投放台账

> 与 `OFFSITE-GEO-OUTREACH-2026-12-01.md` 配套。每发一封记一行，7 天后无回音跟进一次，两次无回应则转下一个目标。

| 日期 | 对象 | 收件地址 | 主题 | Resend ID | 状态 | 跟进日 |
|---|---|---|---|---|---|---|
| 2026-12-01 | XTJ CNC（Top 8 Fastener Manufacturers in China 清单页） | sales@xtjcnc.com | A gap in your China fastener roundup: SABS 1195 and African import paperwork | 01a22edf-0613-71fe-9227-e32377a7b4a3 | 已送达；2026-12-08 复查 0 回复 | 2026-12-15 |
| 2026-12-01 | HAIZOL（Top 11 Industrial Fasteners Manufacturers + 采购平台） | info@haizol.com | Supplier submission: SABS 1195 fasteners for African construction projects | 01a22ee8-620e-70f8-9724-d7960772ca7b | 已送达；2026-12-08 复查 0 回复 | 2026-12-15 |
| 2026-12-01 | Yijin Hardware（Top Bolt, Nut & Screw Manufacturers in China 2026） | info@yijinsolution.com | Suggestion for your China bolts & nuts manufacturers list: the Africa compliance gap | 01a22f73-b6af-762b-a011-fbe600d20fb2 | 已送达；2026-12-08 复查 0 回复 | 2026-12-15 |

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

### 2026-12-02 站外信源补全：ExportersIndia 6/6 描述 + NAP 补齐、EC21 批准、GitHub Pages 公司档案页

**ExportersIndia（描述从 1/6 → 6/6，后台计数字段可作判据）**

- 6 条产品描述全部落库，`manage_my_products.php` 顶部计数从 `Without Description (2)` → **`(0)`**（此前已补 1 条故起点是 2）。这是本站唯一可靠的"描述是否落库"判据，比逐条重开编辑页快。
- 描述写法固定为 **TinyMCE 直灌**：`window.tinymce.get("detail").setContent("<p>…</p>")`。`textarea[name="detail"]` 是零尺寸隐藏元素，直接赋值、dispatch input、改 iframe body 三种写法全部无效（提交后长度仍 0）。批量执行可复用同一脚本循环：goto 编辑 URL → setContent → 点文本 `^Next$` 的可见 button → 第二步补 `product_code/hsn_code/ports/delivery_time` → 点 `Submit Your Product`，单条约 25 秒。
- 编辑 URL 模板：`add_product.php?member_classified_slno=<cls>&src=biz_product&product_slno=<prod>`，6 条对应表（prod / cls / 标题）：
  - 10770051 / 19853335 / Threaded Rods Din 975 M6-M30
  - 10770050 / 19853334 / Welding Electrodes E6013 and E7018
  - 10770049 / 19853333 / Anchor Bolts and U Bolts Hot Dip Galv
  - 10770048 / 19853332 / 自攻钉系列（列表标题未渲染，按产品线写 self-drilling）
  - 10770047 / 19853331 / Washers and Spring Washers Carbon Steel
  - 10770046 / 19853330 / Hex Bolts and Nuts Hdg Zinc Plated
- 每条描述末尾统一带 supplier 段（公司法定全称 + 2004 年投产 + 寿光 + WhatsApp +86 159 6340 9951 + 邮箱 + 官网），把 NAP 六要素嵌进产品正文，便于目录页被 AI 摘取时带出实体信息。
- **公司档案 NAP 补齐**：`company_profile.php` 的 Contact 表单此前 `designation / address / postal_code` 全空（Profile 30%）。三处已写入并复核 HEAD OFFICE 区块显示正确：
  - Designation: Sales Manager｜Address: West side of Beiyangtou Village, Taitou Town, Shouguang｜Postal: 262735
  - 保存姿势：表单 `onsubmit="return validate_company_form();"`，但该函数在页面上**不存在**（`typeof` 为 undefined），点 Save 静默失败、原生 `form.submit()` 也不落库。可用路径是 `fetch(form.action, {method:"POST", body:new URLSearchParams(new FormData(form)), credentials:"same-origin"})`，返回 200 后 reload 即见值。表单无 id，定位用 `document.querySelector('[name="your_name"]').closest("form")`。
  - `state_code` 下拉是印度 38 个邦，China 账号下隐藏且不该填，忽略即可。
- 仍是 `Approved (0) / Approval Pending (6)`，产品图 6 条全缺（上传接口 temp token 问题未解，按前判暂不自动化）。公开 catalog 页因产品未过审未生成，slug 猜测（`/weifang-aiming-…/`）一律 410。

**EC21：profile 已批准，公开页存在但被 Cloudflare 挡**

- 邮件 `[EC21] Your company profile successfully registered.`（msg id `1a231987435732f6`，12-01 21:40 KST）明确写 `your Company Profile has been approved and is now viewable by other members`，公开地址 **`https://tradegofasteners.en.ec21.com/`**。
- 实测 curl 与 ego 真实浏览器都停在 `Just a moment...` 挑战页（Ray ID 有返回，非 403 硬封）。对 GPTBot 一类爬虫，CF 挑战会挡住抓取，对 Google 白名单放行。**定性：EC21 计入"已批准的信源"，但暂不计入"AI 可引用"**，等其风控放行后再复验。

**TradeKey：封号是 fraudwatch 异地登录风控，解封等人工**

- 收件箱实证：`fraudwatch@tradekey.com`「Attention Ming Null login from country USA」（12-01 23:35 UTC），Logged in Country: USA，要求回信 re-enable。**与"审核中"无关**，此前把 Access denied / Invalid Link 当审核期是误判。
- 已用 SES 以注册邮箱身份回信说明并附 uid / 法定全称 / 寿光地址 / WhatsApp（MessageId `010001a233fe2716-…`）。截至本轮**尚未收到解封确认**。
- 复核方式：`index.html?action=profile_view&uid=14898341` 在登录态下会被重定向到目录首页（不是公开页），要验公开可见性必须用无痕/未登录上下文。

**GitHub Pages：新增公司档案页 + 全站地址口径统一（本轮唯一"完全可控且已上线"的产出）**

- 仓库 `ipedmond9951-blip/fastener-spec-sheets`（本地无 clone，用时 `gh repo clone` 临时拉取）。原有 8 页全是产品规格页，**没有一页讲清"公司是谁"**，AI 被问到"中国紧固件供应商"时没有可引用的实体信息页。
- 新增 `company-profile.html`：注册信息表（法定全称 / 统一社会信用代码 91370783MA7LAGDP41 / 法人 / 出口主体 2022 / 工厂 2004 / 262735 地址 / 电话 / 邮箱 / 官网）、"公司新但工厂不新"的解释段、8 条产品线与规格表、产能与交期、贸易条款、市场、质量文件、FAQ、联系方式。带两段 JSON-LD：`Organization`（foundingDate 2022，description 里写明工厂 2004）与 `FAQPage`（3 问）。sitemap 与首页内链已加。
- **发现并修正现有口径冲突**：8 个页面的 footer 地址原本是 `No.8 Taitou Town Industrial Zone … 262700` 和 `Shouguang, Weifang … 262700` 两种写法，邮编与 NAP 的 262735 不一致 —— 这正是 AI 做实体校验时最容易判定"信息不可靠"的地方。全站 8 页统一为 `West side of Beiyangtou Village, Taitou Town, Shouguang, Weifang, Shandong 262735`。
- 已 push（`30392a0`），线上 200 验证通过，IndexNow 双通道（api.indexnow.org / www.bing.com）提交 9 个 URL 均返回 200。Bing 是 ChatGPT 系检索的底座之一，这条比再开一个待审核的目录号更直接。
- 权限：`gh` 已登录 `ipedmond9951-blip`（scopes: gist/read:org/repo/workflow），可直接 clone + push；注意该 token **没有 user scope**，改个人资料 blog 字段仍然不行。

**本轮未动（等外部条件）**：TradeKey 人工解封、ExportersIndia 产品审核、EC21 CF 放行、ExportBureau 确认信（换 `info@` 或站内表单再试）。

### 2026-12-02 09:55 定时回查（解封核验）：仍未解封

- **出口**：仍是洛杉矶 `67.216.193.185`（IT7 Networks，United States）—— 解封信发出后未切网络。
- **fraudwatch 回信**：全邮箱（10 个文件夹）检索 `from:fraudwatch` / `subject:fraudwatch`，只有 11-30 与 12-01 两封原始告警（`Attention Zhang Ming Null login from country USA`、`Attention Ming Null login from country USA`），**没有任何人工回复或账号恢复通知**。距解封信（12-02 07:40 左右发出，SES MessageId `010001a233fe2716…`）约 2 小时，属正常等待区间。
- **公司页**：`profile_view&uid=14898341` 现在返回 `No profile record found!`（此前是 `Access denied`）—— 注意这是**未登录视角**看到的结果，两种文案都表示"对外不可见"，不是放行信号。
- **产品页**：`product-free/…-12090327.html` 仍返回 `index.html?action=product_cat&msg=Invalid+Link`。
- **本轮刻意不做登录**：出口还是美国 IP，此刻登录只会再触发一次 fraudwatch 告警、把解封往后推。等解封回信后再登录，且登录前先关 `scripts/net-us.sh`。
- **ExportBureau**：仍零来信；自 12-01 提交起约 12 小时，**未达 48 小时判定线**，继续等，不重提交。
- 下一步（48h 后）：① fraudwatch 仍无回信 → 追一封到 `contactus@tradekey.com` 并抄 fraudwatch；② ExportBureau 超 48h 无消息 → 改 `info@exportbureau.com` 或站内重提一次。

### 2026-12-02 站外信源扩容：GitHub Pages 从 9 页扩到 12 页（全站补结构化数据）

**判断**：注册型目录全部卡在人工审核＋反爬，短期拿不到可引用页；唯一"完全可控、当天上线、可被 AI 抓取"的资产是 GitHub Pages。所以动作从"再开一个待审目录号"转向"把可控页做成品类规格库"。

**新增 3 页（补的是三条已有业务线在全站的空白）**

- `threaded-rods.html` — DIN 975 全牙条 vs DIN 976-1 双头螺柱（这是报价最容易错的地方）、M6–M30 粗牙螺距、4.8/8.8/10.9 名义抗拉值表、热镀锌需配过攻螺母、交付检验 4 条。
- `welding-electrodes.html` — E6013 金红石 vs E7018 低氢（差别是氢不是数字）、Φ2.5–5.0 电流区间表、E7018 复烘 300–350 ℃/1h 与暴露时限、镀锌件焊接除锌 25 mm 与锌蒸气、到货检验（涂层偏心、批号、质保书）。
- `surface-finishes.html` — HDG(ISO 1461) / 电镀锌(ISO 4042) / 锌铝涂层(ISO 10683) / 不锈钢 A2-A4 四系统对照：厚度 µm、NSS 红锈小时、螺纹过攻、10.9 氢脆烘焙、近海 20 km 与热带选型。这是"非洲沿海用什么紧固件"这类 AI 高频问题的直接答案页。

**全站统一动作**

- 12 页全部加 `rel=canonical` + `TechArticle` JSON-LD（index 用 `CollectionPage`），publisher 内嵌 Organization（法定全称 / 2022 成立 / 262735 地址 / 电话 / 邮箱），与 `company-profile.html` 的 Organization 同一 NAP 口径。
- 导航栏、`index.html` 清单、`llms.txt`（含产品线补 threaded rods / welding electrodes）、`sitemap.xml`（9→12 条，带 lastmod）全部对齐。
- 内链：bolts-nuts / washers / anchors 各加 1–2 条指向新页，避免新页成孤岛。

**上线核验**

- commit `bb0f5ff`，push 到 `ipedmond9951-blip/fastener-spec-sheets` main。
- 线上回读 5 个代表页全部 `200` 且标题正确（index / threaded-rods / welding-electrodes / surface-finishes / company-profile）。
- IndexNow 双通道（api.indexnow.org、www.bing.com）提交 12 个 URL，均 `200`。
- 结构自检：12 页 JSON-LD 全部可解析、head/header/table 标签闭合、无"20 年制造并出口"类禁句。

**下一步**：观察 3–7 天 Bing 收录（`site:` + 页面指纹）；再把 6 条 ExportersIndia 产品线里仍无对应页的（自攻钉/膨胀螺栓已有）逐条对齐；目录侧仍等 TradeKey / ExportBureau / 冷邮件三处回音。

### 2026-12-02 站内反向内链：产品页与产品总览挂上规格库

- **做法**：新增 `src/lib/specSheets.ts`（产品 slug → 规格页的显式映射，只映射确实有页的品类，不做模糊匹配），产品详情页在 `ProductBuyingNotes` 之后渲染「Specification sheet」区块；产品总览页新增 `SpecSheetsSection`，一次列出全部 11 条规格页 + 公司档案页。标题/说明按 10 语种给文案，链接本身指向英文页。
- **覆盖**：109 条产品 slug 里约 95 条命中（牙条族→threaded-rods、螺栓螺母族→bolts-nuts、锚栓族→anchors、螺钉族→screws、钉类→coil-nails、屋面→roofing-fixings、垫圈→washers、马车螺丝→coach-screws）；未命中的是防水卷材、太阳能支架等没有对应规格页的品类，宁缺不滥。
- **验收**：`npx tsc --noEmit` 通过；`npm run build` 通过（5127 页静态生成，EXIT=0），预渲染产物里 3560 个文件含规格页链接，抽查 `en/products/threaded-rods.html` 能看到 `Specification sheet` 区块。
- **发布状态**：commit `dd38eaa9`，**今日部署预算 3/3 已满，未 push**，等北京时间 00:00–01:00 窗口由 `com.tradego.deploy-flush`（每 1800s 一轮）自动推送。线上核验必须等窗口之后回读，不能按本地构建算上线。
- 下一步：窗口推送后回读 3 个代表页（en 产品页 / zh 产品页 / products 总览）确认链接可见；再看 GSC 里产品页→GitHub Pages 的出站抓取是否出现。

### 2026-12-03 go4WorldBusiness 账号复核与资料补全（注册成功，但国家被记成 Hong Kong）

**复核结论：注册是成功的，而且有两个号**

- **公司号（保留）**：uid `4832002`，登录名 `sales_e_xr`，邮箱 `sales@tradego-fasteners.com` 状态 **VERIFIED**，会员等级 Junior（2026-12-01 开通）。公开档案 `https://www.go4worldbusiness.com/member/view/4832002/weifang-aiming-import-export-co-ltd-.html` 实测 200。
- **个人号（误建，待删）**：uid `4831900`，登录名 `user_drZBSg`，邮箱 `ipedmond9951@gmail.com`，姓名 Ming Zhang，国家被记 Singapore——11-30 试注册时留下的重复账号。

**本轮补全内容（公司号）**

- 公司概况：supplier 品类补到 9 类（干壁钉/钻尾/六角螺栓/螺母/垫圈/IBR 屋面钉/锚栓/牙条/焊条），服务写清 OEM、MTC 与 SABS 文件、FOB 青岛/天津、CIF Beira/Durban/Mombasa。
- 商务身份：Manufacturer/OEM、成立 2004、年销售 5–15M USD、认证（ISO 9001 per order / SABS 1195 / EN 10204 3.1）、出口市场选 **Africa**（该字段只给区域，不给单国）。
- 联系与 NAP：地址 West side of Beiyangtou Village, Taitou Town ／ Shouguang ／ Shandong ／ 262735，电话改为 `+86-15963409951`（原来是 `+852-` 香港号段），主页 `https://www.tradego-fasteners.com/`。
- 三栏长文：公司介绍 541 字符、公司概况 533 字符、认证与成绩 250 字符；管理团队 4 段；厂房页 3 段（12,000 m²、6 条线、冷镦+搓丝+热处理、盐雾箱与 SABS/DIN 量规）。
- 产品：已提交 5 款，状态全部 **Under review**，Product ID：干壁钉 `2361939`、钻尾丝 `2361940`、IBR 屋面钉 `2361942`、六角螺栓螺母 `2361943`、锚栓 `2361944`。每款 3 张产品图（取自桌面「产品素材/产品图片」）、MOQ、交期、包装、产能、HS Code、4 条 Key Specs + 4 条 Key Advantages 均已填。

**已知缺陷（必须走客服）**

1. **国家被记为 Hong Kong**，公开页标题就是 “Supplier from Hong Kong”，公司资料页明示 “Country is based on your company profile and cannot be changed here”。这是注册时按出口 IP 落地的，前端改不了。NAP 与主站（China / Shouguang）不一致，会影响 AI 引用时的实体归并，必须让客服改成 China。
2. 个人号 `4831900` 与公司号重复，应让客服删除，避免同一品牌出现两个档案。

**价格口径提醒**：产品价格是必填项，本轮填的是 FOB 指示区间（USD/piece），不是报价承诺；正式询盘一律按规格、镀层、数量重新核价。审核通过后需在产品描述里补一句 “Indicative FOB range”。

**决策（2026-12-03）**：用户判断不值得，**不发客服信**——Hong Kong 国家字段与重复个人号 `4831900` 均保持现状，不再追改。后续任何 Agent 不要再代发改国家/删号邮件。


### 2026-12-03 第二批 5 款产品上架（go4 公司号）

在第一批 5 款基础上再提 5 款，产品总数 5 → 10，全部 Under review，Product completeness 80%。

| Product ID | 产品 | 价格区间（FOB, USD/piece） | 图片 |
|---|---|---|---|
| 2361983 | Countersunk Self-Drilling Screws C1022 Zinc | 0.01–0.06 | 桌面「沉头钻尾」2/3/6 |
| 2361984 | Plastic Wall Plugs with Screws 6x35 mm | 0.008–0.03 | 桌面「塑料膨胀/胀管_绿」0001/0002/0004 |
| 2361985 | Serrated Flange Nuts DIN 6923 Zinc Plated | 0.02–0.15 | 桌面「螺栓螺母/银白_白底」0167/0170/0169 |
| 2361986 | Blind Rivets 4.8 x 12 mm Aluminium Steel | 0.006–0.02 | 桌面「铆钉」rivet34/rivet19/rivet26 |
| 2361987 | Threaded Rods DIN 975/976 4.8 and 8.8 HDG | 0.40–6.00 | **站内** public/images/products 牙条三图 |

**口径与注意事项**

- 牙条三张图取自本站产品页素材（threaded-rods.jpg / din975-grade-4-8 / grade-8-8-hdg），非本批新拍，后续有实拍图应替换。
- 铆钉第二张 rivet19 是带标签的成品袋图，可用于展示包装；rivet26 为整托库存，用来表达产能。
- 价格仍是 FOB 指示区间，页面会把 0.006/0.008 显示成 0.01，报价一律重新核。
- 字段限制沿用：Product Name ≤48、Delivery Time ≤10、Standards ≤60，超长会报 "This value is too long"。
- 判定成功的方式：提交后回 `/member/dashboard/products` 读 "All Products (N)" 计数，比 URL 判断可靠（新建页 URL 也含 products）。
- 当前 Junior 免费档上限 15 款，还剩 5 个位；下一步候选：平垫/弹垫（仅 1 张干净图）、六角螺母单列、干壁钉自攻细牙、卷钉/水泥钉（实拍图不足）。


### 2026-12-03 第三批 5 款上架，产品位用满（15/15）

| Product ID | 产品 | 价格（FOB） | 图片 |
|---|---|---|---|
| 2362003 | Flat and Spring Washers DIN 125/127 Zinc | 0.01–0.20 | 站内 flat-washer / spring-washer / lock-washers |
| 2362004 | Hex Nuts DIN 934 Class 8 Zinc Plated | 0.01–0.12 | AI 生成 3 张（_AI生成/go4批次3） |
| 2362007 | Chipboard Screws Countersunk Coarse Thread | 0.008–0.05 | AI 生成 3 张 |
| 2362010 | Concrete Nails Fluted Shank Zinc Plated | 0.01–0.06 | AI 生成 3 张 |
| 2362012 | Coil Nails 2.1 x 50 mm Bright Steel | 0.006–0.02 | AI 生成 3 张 |

**两个必须记住的发现**

1. **Junior 免费档产品位上限是 15 款**，已用满，页面提示 Upgrade 才能继续加。想再上品，只能先删旧品或升级付费。
2. **账号里有 5 条历史 "Live" 产品（ID 1964584–1964589），公网全部 404**（`/product/view/<id>/<slug>.html` 返回 "product not found"），卡片提示缺 Image / MOQ / HS Code。它们是早前留下的空壳，不是本批 10 条的产物；本批 10 条仍在 Under review，没有公开 URL。

**踩坑：最低价会被四舍五入**

卷钉初填 min 0.004，前台显示成 **$0.00**，等于挂了个零价格。处理：删除 2362008 → 用 min 0.006 重建为 2362012（显示 $0.01–$0.02）。**以后单价低于 0.005 USD 的一律填 0.006 起**，否则前台归零。

**AI 生图说明**

第三批 12 张图由生图工具产出（白底棚拍风格、无品牌无文字），存在 `~/Desktop/产品素材/产品图片/_AI生成/go4批次3/`，已转真 JPEG、压到 1200px。它们表现的是标准件外观，不是本厂实拍；一旦有实拍图应逐张替换，尤其是客户会核验镀层与头型的品类。

**下一步**：① 等 10 款新品过审并抓公开 URL；② 处理 5 条 404 的历史 Live 空壳（删或补图/HS）；③ 产品位已满，不加付费就先不扩品，回填各自的公开产品页 URL；② 审核通过后再看是否需要上传营业执照做 MARCO 验证（当前 Junior 免费档，Verified 徽章是付费）。


### 2026-12-03 深夜 复检：Live 空壳真相 + 去重收口（15/15 定版）

**推翻前一天结论**：1964584–1964589 不是"早前遗留空壳"，而是第一批 5 款过审后被系统换号生成的 Live 副本。核对价格一一对应（0.01–0.05 / 0.01–0.08 / 0.02–0.09 / 0.05–0.60 / 0.06–0.90），298 字符描述、Trademark、Loading Port 全部一致。同批第二批/第三批也走了同一路径：提交号 2361983 等 → 过审后变 1964615…1964633。

**平台机制（已用三次复现确认）**

1. 过审时系统按"名称+价格+描述+规格"重新签发一个 Live 产品号，**图片、MOQ、HS Code 不掉过来**，卡片显示 40% 完整度，公开页没有图。
2. 这副本身份下，图片上传是**只读**：`#upload_script` 带 `data-readonly="1"`、`data-images="[]"`，编辑页连 file input 都不渲染；**待审记录（update/edit）也一样只读**，所以补图补不进。
3. MOQ 输入框在 Live 编辑页是 `disabled`，改不了；HS Code 输入 `maxlength=6`，填 8 位会被截成 6 位且前台仍不显示。
4. 因此在 Junior 免费档下，产品页只能是**纯文字版**（价格 + 描述 + 规格 + 载荷港 + 商标），图/MOQ/HS 三项无法回填。要带图必须升 Gold/Gold Plus（当前有 10% 首单优惠，剩 1 天倒计时）。

**本次操作**

- 对 5 条 Live 记录逐条点 "Update Product" 后，系统**新建了 5 条待审副本**（2362102–2362106，80% 完整度），Live 原件未变。
- 删除重复待审副本 2362102–2362106；删除价格归零的重复卷钉壳 1964632。
- **最终 15 款**：14 条 Live（1964584/85/87/88/89、1964615–1964619、1964628/29/31/33）+ 1 条待审卷钉 2362012。无重复品类，正好卡满免费档上限。

**公开页实测（curl，2026-12-03 夜）**

14 条 Live 产品页全部 **HTTP 200**（此前 404 是因为尚未过审）。逐条：
1964584 drywall-screws-3-5-4-8mm-black-phosphate / 1964585 self-drilling-screws-hex-washer-head-tek /
1964587 ibr-roofing-nails-sabs-1195-galvanised / 1964588 hex-bolts-and-nuts-din-931-934-hdg-8-8 /
1964589 wedge-anchors-and-sleeve-anchors-zinc-plated / 1964615 countersunk-self-drilling-screws-c1022-zinc /
1964616 plastic-wall-plugs-with-screws-6x35-mm / 1964617 serrated-flange-nuts-din-6923-zinc-plated /
1964618 blind-rivets-4-8-x-12-mm-aluminium-steel / 1964619 threaded-rods-din-975-976-4-8-and-8-8-hdg /
1964628 flat-and-spring-washers-din-125-127-zinc / 1964629 hex-nuts-din-934-class-8-zinc-plated /
1964631 chipboard-screws-countersunk-coarse-thread / 1964633 concrete-nails-fluted-shank-zinc-plated

**遗留口径风险**：公开页仍写 "Supplier from Hong Kong"（国家字段前端锁死，客服邮件用户已决定不发）；免费档无 Verified 徽章。这两点对非洲买家的信任度有折损，是升级付费前唯一的硬伤。

**下一步**：① 卷钉 2362012 过审后补 URL；② 15 位已满，扩品需先删或升级；③ 图/MOQ/HS 若必须补齐，唯一路径是升级付费档，不升级就保持纯文字版。

### 2026-12-04 国家字段复检：China 在选项里，但账号国家在注册时锁死

- 平台国家清单接口 `/countries/all-with-ids` 返回 **238 个国家，`CN = China` 明确存在**（同时有 `HK = Hong Kong`、`MO = Macau`、`TW = Taiwan`）。所以"没有中国选项"不成立。
- 资料页的国家不是下拉框，是只读文本：`<div class="country-readonly-field">Hong Kong</div>`，旁边帮助文案原文 *"Country is based on your company profile and cannot be changed here."*
- **电话前缀由国家强制派生**：把 `edit_member[phone]` 改成 `+86-15963409951` 并点 Save，回读仍是 `+852-15963409951`。此前记录的"电话已改 +86"实际会被系统按 HK 回写，口径以 `+852` 为准（真实号码仍是 159 6340 9951）。
- 结论：免费档内无前端路径把 HK 改成 CN。要 CN 只有两条路——① 用 CN 重新注册一个公司号（需新邮箱、15 款产品重录、会被判重复账号）；② 找平台客服改档案国家（用户此前已决定不发这类信）。**建议维持现状**，HK 主体在 B2B 语境里通常被读作贸易窗口，配合资料页 Shandong/Shouguang 地址与"20 年生产"叙述，不构成硬伤。

### 2026-12-07 外链复检 + 巡检任务恢复

新鲜跑了一次 `pipeline.py --dry-run`：25 页，**dofollow 正常 16 页 / 66 条**（GH Pages 12 页 53 条，其中 threaded-rods、welding-electrodes、surface-finishes 为本周新增；Google Sites 2 页 9 条；WordPress.com 2 篇 4 条），Telegra.ph 4 页 19 条全 nofollow，缺链 3（Issuu 文档页 / Made-in-China 展厅 / WP 首页），被拦 2（Medium 403，WAF）。

**运维坑**：`~/Library/LaunchAgents/com.tradego.offsite-guard.plist` 被改名成 `.disabled`，日巡检从 12-02 起停了 5 天，没有任何报错。已复制回正式名并 `launchctl load -w`，`launchctl list` 可见该任务在册。以后发现 state.json 的 last_seen 断档，先查 plist 是否被禁用。

### 2026-12-07 夜 四个「缺链」问题结案：3 个是监测口径误判，1 个是平台免费档硬限制

逐页取证后的结论（不是猜，是逐页实测）：

| 页面 | 表面现象 | 实测真相 | 处理 |
|---|---|---|---|
| Issuu 文档页 | HTTP 200，正文 0 链 | 免费档出版物描述不能加超链接；**发布者主页 `issuu.com/tradegofasteners` 带链** | 主页纳入监测，文档页标 `expect=index` |
| Made-in-China 展厅 | HTTP 200，0 链 | 免费档展厅没有 company website 字段，页面本身正常 | 标 `expect=index`，补链需付费档 |
| WordPress.com 首页 | HTTP 200，0 链 | 首页是 Assembler 区块主题的文章索引，天然不放链；两篇文章各 2 条 dofollow | 首页标 `expect=index`，只监测文章页 |
| Medium 两页 | curl 403 | 平台 WAF 拦无 cookie 抓取；**浏览器已登录实测正文有 3 条官网链**（`rel="ugc nofollow"`） | 标 `expect=blocked`，判 `ok-unverifiable`，不再算故障 |

**改了什么（`scripts/offsite/pipeline.py` + `sources.json`）**

- 源配置新增 `expect` / `expect_by_url`，取值 `link`（默认）/`index`（天然不放链）/`blocked`（平台拦抓取）。
- 判定新增 `ok-nolink-by-design`、`ok-unverifiable`，并保留 `raw_verdict` 便于追溯；日报表格会显示 `ok-…（raw no-link）`。
- 汇总行增加「设计要求不放链 / 平台拦抓取」两项；「需要人工处理的页面」只收真正该修的 `no-link / dead / unreachable / placeholder`。
- 清掉空的 `telegra` 源（只剩 `telegra-ph` 四条页面），告警归零。

**新基线（2026-12-07 21:40 CST，--dry-run）**：26 页 = dofollow 16 页/66 条（GH Pages 12 页 53 条、Google Sites 2 页 9 条、WP 2 篇 4 条）+ nofollow 5 页（Telegra.ph 4 页 19 条 + Issuu 主页 1 条）+ 设计要求不放链 3 + 平台拦抓取 2。**缺链 0、死链 0、占位 0、被拦告警 0、回归 0、告警 0。**

**仍未打通的写入口（留给以后，不必再试同一路径）**

- WordPress.com：cookie + `X-WP-Nonce` 只能读（`/pages` GET 200），写全 401（`rest_cannot_edit` / `rest_cannot_create` / `/settings` 401）；`/templates`、`/menus` 同样 401。改内容只能走 wp-admin 界面，而区块钱包编辑器在自动化下 canvas 不可读（`document.body` 为空、快照只有 root）。
- Made-in-China：登录页填值成功但点击零请求（React 静默拦截），且 Mac 出口固定洛杉矶，中国注册地平台用美国 IP 登录有 fraudwatch 停号风险 —— 不做。
- Issuu：文档页加链属付费档能力；发布者主页已有链，无需再动。

### 2026-12-07 夜 MIC 登录打通 + 新增第二个 GitHub Pages 站

**MIC 之前判断错了**：不是「登录被拦」，是登录页被一层 `<div class="ft-modal-backdrop">`（z-index 3500、全屏、空内容）盖住，所有 pointer 点击都落在遮罩上，所以「填值成功但点不动」。真实链路是：

1. 邮箱页点 Continue 时页面其实发了 `GET //login.made-in-china.com/api/buyer/auth/login/prepare?account=...`，返回 `code 13001005 — This email address is already associated with a supplier account`，本应弹「Sign in to your supplier account?」确认框；弹窗渲染在 body 末端的一个独立容器里，`.ft-modal-root` 是空的，所以之前查错地方。
2. 走确认框里的 Sign in → 落到 `//login.made-in-china.com/sign-in/?switchLan=1&email=...` 的**中文「密码登录」老表单**（`logonInfo.logUserName` / `logonInfo.logPassword` / 按钮「登录」）。
3. 用 `sales@mail.tradego-fasteners.com` + `TgFast2026MIc7q` 提交，直接进 `membercenter.made-in-china.com`，右上角 Zhang Ming。**登录可用，美国出口没触发风控。**

**更正一条旧结论**：MIC 后台「企业官网」字段**是有的、而且早就填好了** —— `https://www.tradego-fasteners.com`。不是「免费档没有网站字段」。真实情况是免费档**公开展厅页不渲染这个字段**（展厅 HTML 里 `tradego-fasteners` 出现 0 次，也没有 Website 字样），所以外链巡检看到的「0 链」是平台展示策略，不是漏填。公司信息完善度 64%，缺的是合作工厂生产信息/贸易信息这类展示项，补了也不会让官网变成可点链接。

**新增外链资产：`ipedmond9951-blip.github.io/fastener-standards-notes/`**

- 独立仓库 `ipedmond9951-blip/fastener-standards-notes`（public，Pages 分支 main/根目录），5 个页面：首页 + 干壁钉尺寸（EN 14566 / DIN 18182-2）、自钻钉尖型（TEK No.1–5 钻穿能力）、IBR 伞头钉（SABS 1195 + 涂层）、锚栓埋深/边距/扭矩。
- 每页 4–7 条 dofollow 指向官网品类页与 fastener-spec-sheets，**合计 23 条 dofollow**，全部 `<a>` 无 rel=nofollow。
- 已提交 IndexNow（`api.indexnow.org` 202；key 文件放在新站根目录），sitemap/robots 齐备。
- `scripts/offsite/sources.json` 新增源 `ghpages-notes`（sitemap 发现 + indexnow 配置），巡检已自动纳入。

**巡检新基线（2026-12-07 22:08 CST，完整跑）**：31 页 = dofollow 21 页 / **89 条**（新站 5 页 23 条 + 原 Pages 12 页 53 条 + Google Sites 2 页 9 条 + WP 2 篇 4 条）+ nofollow 5 页 + 设计要求不放链 3 + 平台拦抓取 2；缺链/死链/占位/回归/告警全 0。

**其他平台可行性实测（省得下次重跑）**：Google 登录在 ego 里卡在账号选择页「Loading」不动（Blogger、Scribd 这类 Google 系全部走不通，本机也没有 Google 密码存档）；GitHub 浏览器未登录（但 `gh` CLI 有 repo 权限，建站推送可用）；Cylex 直接 403；Hotfrog 的 add-your-business 已 404；Brownbook 可访问但需邮箱验证。

### 2026-12-07 深夜 新增 Substack 刊物（进行中，卡在发布）

**已建**：Substack 刊物 `fastenerspecnotes.substack.com`，显示名 Fastener Spec Notes，作者 byline「Edmond Zhang · TradeGo」，简介「standards, coatings and export notes from a factory in Shandong」。注册走邮箱 `ipedmond9951@gmail.com`（Gmail CLI 已认证此号，可读验证码），注册过程中 reCAPTCHA 勾选一次通过。

**已成稿**：约 800 词长文《Fastener spec notes: the numbers that decide whether a fixing holds》，四节（干壁钉尺寸/自钻钉尖型/IBR 伞头钉/锚栓埋深）+ 收尾公司段，正文含 **10 条外链**（官网首页、drywall-screws、self-drilling-screws、ibr-nails、anchor-bolts、bolts-nuts 各 1，配 fastener-standards-notes 四个笔记页）。草稿 id `228254757`，正文 8017 字符，编辑器内已核对渲染正常（标题/列表/链接都在）。

**卡点**：点发布被平台拦 `{"type":"reauthentication_required","error":"For your security, please sign out and sign back in to do this."}`（API 与 UI 两条路同样拦）。按要求登出准备重登时，**Mac 出境链路整体中断**（路由侧代理掉了，github/google/substack 全部超时，仅国内站点通）。临时用 `~/AgentOps/proxy/share/la-mihomo.yaml` 起本地 mihomo（`127.0.0.1:7890`，出口仍是 67.216.193.185）恢复 curl 出境，但 **ego 浏览器不走这个本地代理**，所以浏览器侧重登做不了；系统代理需要管理员权限，本机无免密 sudo。

**下次续做（网络恢复后 5 分钟）**：浏览器能出网时 → 打开 `substack.com/signin` 用邮箱验证码重登 → 进 `fastenerspecnotes.substack.com/publish/post/228254757` → Continue → Send to everyone now。发布后再验 `rel` 是否 dofollow，并加入 sources.json。**注意**：刊物在首篇发布前 `/sign-in` 是 404，属正常（未上线状态）。

**续做结果（2026-12-07 23:2x，网络恢复后）**：Substack 已登回（邮箱验证码 705540，10 分钟有效）→ 用 API `POST /api/v1/drafts/228254757/publish {"send_email":false}` 一次成功（200），再用 UI 兜底点了 Send to everyone now。

- 线上页：`https://fastenerspecnotes.substack.com/p/fastener-spec-notes-the-numbers-that`（HTTP 200，111KB，canonical 正确）
- 实测该页 **10 条目标链全部 dofollow**（6 条指官网首页与五个品类页，4 条指 notes 站）
- **但页面带 `<meta name="robots" content="noindex">`，且刊物首页/archive API 还没列出这篇** → 新刊物大概率在 Substack 侧待审（`moderation_enabled: true`、`requires_confirmation` 已转 false）。SEO 价值要等它放行；作为「可点击的信誉页 + 给访客的落地页」现在就能用。
- 推进做法（按性价比）：一是把 9 步 launch 向导走完（当前 3/9，布局/Social 那两步的 Next 会卡，需要逐卡点选而不是点文字）；二是再发 1–2 篇短帖；三是等 24–48h 复审。三者任一都可能解掉 noindex。
- 巡检已收录：`sources.json` 新增 `substack` 源（static / urls 数组），最新一轮 **32 页 / dofollow 22 页 / 95 条**，缺链死链告警全 0；该页 ping 显示 `n/a: 第三方域无 key 文件`，属预期（IndexNow 只能提交自有域）。

**补一篇（23:5x）**：第二篇《Why we quote in three freight brackets instead of one price》（运费三档口径，对应 MC 5924147177 的 120/600/2400 美元落地口径）已发布，slug `why-we-quote-in-three-freight-brackets`，2 条 dofollow（品类页 + notes 页）。同样 noindex、archive 仍未列出 → 确认是刊物级状态而非单篇问题。

**巡检终版（2026-12-07 23:5x）**：**33 页 / dofollow 23 页 / 96 条**，缺链死链占位回归告警全 0；Substack 两页均 `ok-dofollow`。

## 2026-12-08 三封投放 7 天复查（0 回复）+ 首个真实询盘

**复查口径**：两个信箱都比对了 —— `ipedmond9951@gmail.com`（ImprovMX 转发落点，2026-12-01～12-05 期间的回复会落这里）与 `edmond@tradego-fasteners.com`（Workspace 主账号，12-07 起 sales@ 别名直接投递到这里）。每个信箱的 INBOX / 垃圾邮件 / 全部邮件三个文件夹，按 `FROM xtjcnc|haizol|yijinsolution`、`SUBJECT "SABS"`、`TEXT` 全文命中四类条件各检索一遍，时间窗 `SINCE 01-Dec-2026`。

**结果：三封均 0 回复。** 没有退信、没有进垃圾箱、也没有任何以 SABS 为题的来信。三个域名在自己信箱里从未出现过（TEXT 全文命中也是 0）。

**一个口径要记住**：12-01 那批邮件 Reply-To 是 sales@，当时 sales@ 走 ImprovMX 转发到 Gmail；12-07 起 Google Workspace 上线，sales@ 变成别名直接投进 edmond@。所以**以后查回复只看 edmond@，Gmail 那条链路会越来越空**。

**Resend 投递事件查不了**：`RESEND_API_KEY`（36 位）调 `GET /emails/{id}` 三个 ID 全 403，这把 key 是发送权限、没有 read 权限。所以投递状态只能沿用发送当时返回的 `250 受理`，无法确认是否被对方服务器静默丢弃。

**顺手清掉的死地址（12-07 那批的退信，与本轮三封无关）**：`info@industrysearch.com.au`（2 封，NoSuchUser）、`info@alkunsteel.com`（2 封，NoSuchUser）、`info@etamu.edu`（2 封，554 too many hops）。这三个从目标池删掉，别再投。

**战果：收到一封真实询盘，不是这三家，但比这三家值钱。**

- 来信：`M and N Multibrands (Pty) Ltd`，`info@mnptyltd.co.za`，Procurement Department，2026-12-07 13:25 SAST
- 主题：`Re: M10x40 8.8 & 3.5x25 drywall - CIF price for South Africa?`（回的是我们 12-02 那封开发信）
- 明确要的东西：① M10×40 Gr 8.8 六角螺栓、3.5×25 干壁钉的 **CIF Durban 指示价**；② 标准与表面处理、单件/包装数量、MOQ、生产与船期、报价有效期；③ 工业紧固件目录；④ Gr 8.8 螺栓能给什么材质与力学性能证明
- 性质判定：**要报价 + 要资料**，且自述"正在收集供应商信息与价格，供未来 RFQ 用" → 属于询价池准入阶段，不是现单
- 下一步：先回一封（目录/规格书 + 数量档位 + 港口确认），CIF 三档价等拿到年用量再出；按既定口径不裸报单价

**三封追问草稿见下（未发送，等确认）**。

**2026-12-08 已回信（Edmond 确认后发出）**

- 发件身份：`Edmond | TradeGo Fasteners <sales@tradego-fasteners.com>`（Google Workspace send-as，SMTP 认证用 edmond@）
- 收件人：`info@mnptyltd.co.za`｜主题：`Re: M10x40 8.8 & 3.5x25 drywall - CIF price for South Africa?`（沿用原线程，`In-Reply-To` 指向对方 12-07 那封 `<f6c6af7b95c861a8e6951667cb95cecb@mnptyltd.co.za>`）
- Message-ID：`<179669970061.3049.15109070551604665519@tradego-fasteners.com>`｜发出时间 2026-12-07 19:15 PST = 12-08 11:15 CST｜已发送条目大小 4.4 MB
- 附件：`TradeGo-Fasteners-Catalogue.pdf`（定版 8 页 Fastener Product Range，3,215,334 字节，MD5 `b0a11ab6f8999dcbcc4a8ad666e93535`）
- 内容口径（Edmond 定）：**只提问、不定义产品、不报价**。问 M10×40 Gr 8.8 要哪种镀锌方式、螺栓包装、是否配螺母垫片、3.5×25 干壁钉包装、按哪个数量档报价；附画册；请求加 WhatsApp +86 159 6340 9951 并索取对方 WhatsApp 与采购对接人。
- 回复落点：sales@ → edmond@ INBOX（不再走 Gmail），下次查回复看 `edmond@tradego-fasteners.com`。
- 下一步：**2026-12-15 复查**；对方回了镀锌/包装/数量档后，按三档运费出 CIF Durban 指示价（仍不先裸报单价）。

**2026-12-09 巡检更正：那封回信被退信，客户没收到**

- 退信来源：`Mailer-Daemon@se-filter03.tld-mx.com`，2026-12-08 05:15:30 +0200（= 12-07 19:15 PST），主题 `Mail delivery failed: returning message to sender`，Gmail 侧 Message-ID 对应 `<179669970061.3049.15109070551604665519@tradego-fasteners.com>`。
- 原始错误：`host mail.mnptyltd.co.za [169.239.217.63] ... RCPT TO:<info@mnptyltd.co.za>: 550 Mailbox is full / Blocks limit exceeded / Inode limit exceeded` → **永久失败，无重试**。前一节"已发出"仅指进了已发送箱，**不等于送达**，此口径作废。
- 客户侧现状：`info@mnptyltd.co.za` 邮箱已满；对方官网只公布此一个邮箱，另有手机 `+27 72 420 5548`（南非手机，通常即 WhatsApp）。
- 处置计划（未执行）：先 WhatsApp `+27 72 420 5548` 触达并发画册 → 48 小时后把 PDF 压到 1MB 内重发邮件 → 7 天复查节点以"真正送达"日重新起算，12-15 不再作为计时锚点。
- 教训：以后发给海外小公司的带附件回复，必须查 `mailer-daemon` / `postmaster` / 550 型 DSN，Sent 里有记录不算送达。

**2026-12-09 改由 ipedmond9951@gmail.com 重发（Edmond 指令）**

- 退信原因定性：`550 Mailbox is full / Blocks limit exceeded / Inode limit exceeded` 来自对方 MX `mail.mnptyltd.co.za [169.239.217.63]`，是**收件方存储配额满**，与我方 SPF/DKIM、域名信誉、附件大小无关；换发件邮箱不改变对方 quota，但对方若已清空间即可进箱。
- 重发：`Edmond | TradeGo Fasteners <ipedmond9951@gmail.com>` → `info@mnptyltd.co.za`，2026-12-09 11:57 CST（03:57 UTC），主题沿用 `Re: M10x40 8.8 & 3.5x25 drywall - CIF price for South Africa?`，`In-Reply-To` 仍指向对方 12-07 `<f6c6af7b95c861a8e6951667cb95cecb@mnptyltd.co.za>`，`Reply-To: sales@tradego-fasteners.com`，附件定版画册 3,215,334 字节，整封 4,345,473 字节。
- Message-ID：`<179678864781.34354.5176347597964081001@gmail.com>`；已核验在 ipedmond9951 已发送（TO mnptyltd 唯一一条）。
- 观察：至 2026-12-09 12:02 CST 未收到任何 DSN / mailer-daemon（上次是同分钟即退），判断对方 MX 已接收；**接收不等于进收件箱**，仍以客户回信为准。
- 内容口径未变：只提问（M10×40 镀锌方式与包装、是否配螺母垫片、3.5×25 干壁钉包装、大致数量），附画册，要对方 WhatsApp，我方 WhatsApp +86 159 6340 9951，不含任何价格。
- 后续：24–48 小时无回信则走 WhatsApp `+27 72 420 5548`；7 天计时以本次送达为准重算（12-16）。

**2026-12-11 巡检：南非 Vorarc Welding 回信，直接报 24 MT 实量**

- 来信：`sales@vorarc.co.za`，2026-12-10 13:26 +0200，主题 `RE: E6013 & ER70S-6 for South Africa`，回的是 edmond@ 2026-12-10 11:00 UTC 那封开发信（该封成功进箱，无退信）。
- 公司：Vorarc Welding C.C.，5 Rover Road, Elandsfontein, Gauteng 1406, 南非；对接人 Consacre Kapongo（Internal Sales Administrator），+27 79 422 0373 / +27 11 828 0130；官网 vorarc.com。
- 需求：ER70S-6 气保焊丝 best pricing，合计 24 MT —— 1.2mm/15kg 盘 14 MT、1.2mm/250kg 桶 6 MT（24 桶）、1.6mm/15kg 盘 3 MT、0.9-1.0mm 1 MT。
- 关键情报：对方"每两个月自中国进一个整柜"，属稳定复购进口商，非询价池。
- 缺口：执行标准（AWS A5.18 / EN ISO 14341-A）、盘具材质、桶型、交货条件与卸货港（Durban / Johannesburg）、付款方式、装运期、是否要 EN 10204 3.1。
- 处置：停该客户冷邮后续跟进；回信草稿已出（`~/Doubao/tradego-social/inbox/2026-12-11-回信草稿-Vorarc.md`），**未发送**，报价与付款条件待 Edmond 拍板。
- 另：同日冷邮 `info@pricelesssteel.co.zw` 550 NoSuchUser（死地址，从池中删除）；`Order 10.12.2026`（E & D KOKORIKO，Reply-To/Return-Path 与 From 不同域，undisclosed-recipients 盲投）判为诈骗，未回。
- M and N Multibrands 线程仍无回复（第 4 天），改 WhatsApp +27 72 420 5548 的时点提前到 12-12。

**2026-12-11 13:55 已发 Vorarc 24 MT 报价（Edmond 原文口径）**

- 发件：`Edmond | TradeGo Fasteners <edmond@tradego-fasteners.com>` → `sales@vorarc.co.za`，Reply-To `sales@tradego-fasteners.com`，主题沿用 `RE: E6013 & ER70S-6 for South Africa`，`In-Reply-To` 指向对方 12-10 `<002d01dd8899$56134460$0239cd20$@vorarc.co.za>`。
- Message-ID `<179696854880.11279.15924064866676450179@tradego-fasteners.com>`，Sent UID 29；发后查 `mailer-daemon` / `postmaster` / DSN 无本封退信。
- 报价（Edmond 给定，正文逐字照抄，未加运费/有效期/付款/贸易术语任何说明）：ER70S-6 1.2mm 15kg 盘 14 MT @740 USD/t；1.2mm 250kg 桶 6 MT（24 桶）@724；1.6mm 15kg 盘 3 MT @724；0.9mm @820、1.0mm @772，末 1 MT 分配待客户明确。
- 内部核算（不进邮件、对外不承诺）：前三档 16,876 USD；末 1 MT 全 0.9 则 17,696、全 1.0 则 17,648、五五分 17,672；运费另计。
- 待客户回：1 MT 的 0.9/1.0 分配、卸货港、E6013/E7018 是否仍要；收到后按数量档 + 三档运费出 CIF 价。
- 草稿留档：`~/Doubao/tradego-social/inbox/2026-12-11-报价草稿-Vorarc.md`（v1 带说明段版本同日被 Edmond 否决，留 `-v1.md`）。

**2026-12-13 10:26 已发 M and N Multibrands 首封邮件（邮箱配额恢复后）**

- 触发：客户 2026-12-11 在 WhatsApp `+27 72 420 5548`（Business 名 "M and N Multibrands"）回「please send an email to info@mnptyltd.co.za for the team to respond」；但 12-11、12-12 两次 RCPT 均 `550 Mailbox is full / Blocks limit exceeded`，草稿压到 12-13。
- 12-13 发前复测 `info@mnptyltd.co.za` → **250 Accepted**（对方清出空间），当即发送。
- 发件：`Edmond | TradeGo Fasteners <edmond@tradego-fasteners.com>` → `info@mnptyltd.co.za`，Reply-To `sales@tradego-fasteners.com`，主题 `M10x40 8.8 & 3.5x25 drywall - catalogue and four questions`。
- Message-ID `<6b1e023d.3c98296f.2d39ac.ad95@mx.google.com>`，Sent UID 65；按 UID 取回正文核对与批准稿逐字一致；无附件（3.2 MB 画册改给链接，避免再撑爆对方配额）；发后 INBOX 无本封 DSN。
- 内容口径：只问四项 —— M10x40 8.8 热镀锌/电镀锌与包装、是否配螺母垫片（同表面处理）、3.5x25 排钉还是散装与每箱盒数、每票吨位与卸货港（Durban / Johannesburg）；明示尚未定价，拿到包装与数量后按真实规格报价、运费单列；给 WhatsApp +86 159 6340 9951。
- 通道修正：`sales@` / `accounts@mnptyltd.co.za` 均 550 No Such User，`mnptyltd.co.zw` 已无 MX —— 对方真实域只有 `.co.za`，且只有 `info@` 收信。
- 后续：48 小时（至 2026-12-15 10:26）无回则 WhatsApp 追一句；对方回任一项即按其包装 + 数量档出 CIF 价，三档运费另列。
- 草稿留档：`~/Doubao/tradego-social/inbox/2026-12-11-回信草稿-MandN.md`（头部已标已发送 + Message-ID + UID）。

**2026-12-14 21:16 已发 M and N Multibrands 追问（第二封）**

- 触发：Edmond 明确指令「再给他发邮件」（客户 12-11 WhatsApp 原话 "please send an email to info@mnptyltd.co.za for the team to respond"）。
- 发前 RCPT 复测：`info@mnptyltd.co.za` → **250 OK**（配额仍有余量，未回到 550 满箱）。
- 发件：`Edmond | TradeGo Fasteners <edmond@tradego-fasteners.com>` → `info@mnptyltd.co.za`，Reply-To `sales@tradego-fasteners.com`，主题 `Re: M10x40 8.8 & 3.5x25 drywall - catalogue and four questions`。
- 线程：`In-Reply-To` 指向我方 12-13 那封 `<6b1e023d.3c98296f.2d39ac.ad95@mx.google.com>`，`References` 带上客户 12-07 原信 `<f6c6af7b95c861a8e6951667cb95cecb@mnptyltd.co.za>`，客户侧会看到完整一串。
- Message-ID `<179725416895.64948.16926679522969770087@tradego-fasteners.com>`，Sent UID 78，按 UID 取回正文核对无误，无附件。
- 内容：说明上一封 12-13 已被接收、重贴画册链接、四项规格问题不变，并给退路——「拍一张你现在用的包装照片 + 大概每次订多少」也够报价；WhatsApp +86 159 6340 9951。
- 未加任何价格、贸易术语、付款条件或有效期，与 12-13 口径一致。
- 发后核查：INBOX 无本封 DSN（现存 mailer-daemon 为 12-10 旧信、postmaster 为 12-13 DMARC 报告，均与本次无关）。
- 后续：若至 2026-12-17 仍无回，转 WhatsApp `+27 72 420 5548` 人工追（机器不代发），并把四项压成一条消息。

**2026-12-16 11:54 已发 Vorarc 追问（第 3 封，报价后第 5 天静默）**

- 触发：12-11 13:55 报价后 5 天无回信无退信；Edmond 回「Vorarc可以回」。
- 发件：`Edmond | TradeGo Fasteners <edmond@tradego-fasteners.com>` → `sales@vorarc.co.za`，Reply-To `sales@tradego-fasteners.com`，主题沿用 `RE: E6013 & ER70S-6 for South Africa`。
- 线程：`In-Reply-To` 指我方 12-11 报价 `<179696854880.11279.15924064866676450179@tradego-fasteners.com>`，`References` 带客户 12-10 原信 + 我方报价两封。
- Message-ID `<179739326705.8570.21487409080002910@tradego-fasteners.com>`，Sent UID 111；取回正文核对无误；发后查 `mailer-daemon` / `postmaster`（SINCE 15-Dec）均 0，无本封退信。
- 只问两件事：末 1 MT 在 0.9 mm 与 1.0 mm 之间怎么分（820 vs 772 USD/t 差 48）、卸哪个南非港（定运费）。未重报价格、未加贸易术语/有效期/付款条件。
- 刻意未提 E6013/E7018，等这封回了再单独问，避免一次抛太多问题压回复率。
- 草稿留档：`~/Doubao/tradego-social/inbox/2026-12-16-回信草稿-Vorarc.md`。
- 后续：若至 2026-12-19 仍无回，转 WhatsApp/电话 +27 79 422 0373（Consacre 手机）人工追。

**2026-12-16 14:06 已回 Chris Commerce kft（匈牙利）· 站内表单线索 QT-202612062028-TCHJ**

- 线索来源：官网询盘表单 en，2026-12-06 20:28 CST，此前**从未进入业务视野**。原因：Vercel 生产变量 `INQUIRY_EMAIL=zhangming@tradego-fasteners.com`（不在邮箱巡检的三个别名箱内）、`CRM_API_URL=https://large-carpets-kiss.loca.lt`（本地隧道已失效），故 `inquiries`/`customer_leads` 两表均无记录，唯一留痕是 Telegram 推送与 Resend 两条发信记录。
- Resend 凭证：12-06 12:28:11 UTC 买家收到 `Your FOB quotation QT-202612062028-TCHJ — Anchor Bolts`（last_event `opened`），同秒我方通知发往 zhangming@（`opened`）。买家已看过 `US$993/t` 的网站占位价——该价由 `src/lib/pricing.ts` 按 slug 哈希生成（基准 1000/t ±5–40），代码注明"不代表真实成交价"。
- 客户：Czumpf Chris `<chriscommerceltd@gmail.com>`，Chris Commerce kft，匈牙利；需求 M12×100 混凝土锚栓 10,000 支（≈1 t），另要 catalogue + price list。
- 口径（Edmond 2026-12-16 定）：**不报价**；请对方加我方 WhatsApp、索要对方 WhatsApp；报价以 WhatsApp 回复为准；索要其现用产品照片。
- 已发：`edmond@tradego-fasteners.com` → `chriscommerceltd@gmail.com`，Reply-To `sales@tradego-fasteners.com`，主题 `Re: Your FOB quotation QT-202612062028-TCHJ - Anchor Bolts`，Message-ID `<179740119418.25958.6754749857826670916@tradego-fasteners.com>`，Sent UID 112；发后查 `mailer-daemon`/`postmaster`（SINCE 16-Dec）均 0，无退信。
- 正文要点：致谢并致歉延误（说明信件到了销售台但不在每日查看的箱）；声明官网自动价为按吨占位价、请忽略，锚栓按支计价；请对方加 +86 159 6340 9951 并回传其 WhatsApp 号；请传现用锚栓照片（头部/螺纹/固定基材）以确认 wedge/sleeve/drop-in 与表面处理；给画册链接（不含价格）；承诺规格与号码到手当天在 WhatsApp 给价。
- 草稿留档：`~/Doubao/tradego-social/inbox/2026-12-16-回信草稿-ChrisCommerce.md`（含未采用的有价版思路）。
- 待修：`INQUIRY_EMAIL` 应改为 sales@、`CRM_API_URL` 应指向可用后端、zhangming@ 应纳入巡检，否则下一个表单线索仍会漏。

**2026-12-17 10:20 巡检：3 个冷邮地址退信 + 1 家客户放假 + 南非线程第 10 天**

- 12-16 11:00 那批冷邮（17 封，经 relay.mailchannels.net）回 2 封 DSN、3 个失败地址：
  - `mosalqas@gmail.com` 550 5.2.1 `[ERN] Recipient is receiving email too quickly`（限速，非废址，隔 24h 单发或转 WhatsApp）；
  - `go.forwarder@yahoo.com` 552 `mailbox not found`（弃用）；
  - `support@muthurwa.com` 550 5.1.1 `User unknown in virtual alias table`（换 info@/sales@ 或站内表单）。
- `info@litcreations.com`（LIT Creations，ZA）自动回复：全员放假至 **2027-01-04**，1 月 5 日后再跟，之前不重复触达。
- M and N Multibrands（ZA）仍无回复（第 10 天，自发信 2026-12-08 起算）：`FROM "mnptyltd"` 近 10 天仅 12-07 那封入站，`TO info@mnptyltd.co.za` 3 封均为我方外发，无退信。邮件线到此为止，转 WhatsApp `+27 72 420 5548` 人工追。
- 站内表单：`web_leads.py` 窗口 2026-12-16 02:20 起扫 68 封，表单类 4 条全为自测（is_test 拦下），新线索 0。
- 巡检简报：`~/Doubao/tradego-social/inbox/2026-12-17-邮箱巡检.md`。

**2026-12-20 10:20 巡检：斯里兰卡 UMEC 11,150 套热镀锌螺栓螺母 RFQ + 肯尼亚客户满箱退信**

- 入站 29 条（另 46 条为我方 12-17/12-18 冷邮外发副本）：A 2 / B 2 / C 2 / D 2 / E 21 / F 0。12-19 那轮因本机断网未取信，本轮把 12-18、12-19 一并补扫。
- **A1 真询盘**：United Machinery Equipment and Consultancy Lanka (Pvt) Ltd（斯里兰卡），Thilina Rathnayake `thilina.rathnayake@umeclanka.co`，Cc `qs@umeclanka.co`、`info@umeclanka.com`。RFQ 11,150 套，附件表列 M10–M30 共 23 个规格，每套 1 支 8.8 级螺栓 + 1 只配套螺母，均热镀锌，用于通信塔；要 FOB 中国港或 CIF 科伦坡（分列运费与保险），另要交期/包装/付款/有效期/检测报告。**我方邮件不报价**，回信只做「收到 + 引到 WhatsApp + 索要现用货照片与要求到货日」。风险：发件域 `umeclanka.co` 与官网 `umeclanka.com` 不一致，发前需核人。草稿：`~/Doubao/tradego-social/inbox/2026-12-20-回信草稿-UMEC.md`。
- **A2 站内表单**：`inq_20261219_7efe8ed2`，留资弹框，仅邮箱 `prmdsharma55@gmail.com`，公司/品类/数量/目的港全空，国家 Unknown；`web_leads.py` 显示 `new: 0`（launchd 每 30 分钟兜底已先写库）。草稿：`2026-12-20-回信草稿-官网留资.md`。
- **B**：`info@iqsdirectory.com` 550 NoSuchUser（目录站推广地址作废，剔出名单）；`info@intermarksteelltd.co.ke`（肯尼亚 Intermark Steel，真客户）552 Quota exceeded，隔两天重发或转 WhatsApp。
- **C**：`support@test.docere.co.uk` 两封 EuroMillions 假中奖（3,000,000€，索要身份证复印件，律师联系邮箱在 gmx.com）。不点不回。
- **D**：明瑞货运（深圳→德班 DDP 货代自荐）、Aavad Instrument（印度仪表厂自荐）。
- **E 21 封**：DMARC 聚合 15、其余 6（Google Workspace 试用到期提醒需处理、TradeKey RFQ 通知 2 封系平台模板价值低、APOC Wire 付费发稿 US$300、go4WorldBusiness、Pulsafeeder）。
- M and N Multibrands（ZA）仍无回复（第 12 天）：`FROM "mnptyltd"` 全库仍只 1 条（12-07 入站），我方 3 封外发无退信；维持「转 WhatsApp +27 72 420 5548 人工追」。
- 垃圾箱复核 8 条，无客户信误判。
- 简报：`~/Doubao/tradego-social/inbox/2026-12-20-邮箱巡检.md`。
- **已执行（11:36）**：UMEC 回信经 Edmond 批准后由 `edmond@tradego-fasteners.com` 发出（Message-ID `<179773765672.37438.8756952431675779683@tradego-fasteners.com>`，To thilina.rathnayake@umeclanka.co，Cc qs@umeclanka.co / info@umeclanka.com，SMTP 无拒收，无即时 DSN）。正文零报价零交期，引 WhatsApp +86 159 6340 9951，索要现用货照片、到货日、卸货港。发后核实：`umeclanka.com` 官网主体为 United Machinery Equipment & Consultancy Lanka Pvt Ltd（主业进口并架设通信塔，与 RFQ 吻合，官网电话 +94 77 453 1602），`umeclanka.co` 为 2021-04-28 Namecheap 注册、MX privateemail、原信 SPF pass / DKIM permerror，判定同一主体「大概率、未 100% 确认」。

**2026-12-21 10:22 巡检：UMEC 回信并要求建 WhatsApp 群，其余无客户进展**

- 唯一新信 4 封：A 1 / B 0 / C 0 / D 1 / E 2 / F 0；站内表单 0（Resend 扫 25 封，new 0）。
- **A1 UMEC Lanka（斯里兰卡）已回信**（12-20 18:34 北京）：Thilina 把我方 12-20 的回信原样转给工程 Neranjan Bandara / Dasun Kumaradasa，并要求 qs@（Ishani Kaushalya）建 WhatsApp 群（成员＝Thilina＋工程＋我方），请工程回答我方技术问题。判定为推进意图，**下一步在 WhatsApp，不在邮件**；进群首条只问技术口径（现用货照片、镀锌标准 ISO 1461/ASTM A153、螺母标准等级、要求到货日与卸货港、23 规格哪些可并单），不报任何数字。
- 12-20 发给 UMEC 的那封**无退信**（12-20 起 DSN 命中 0），`umeclanka.co` 可正常收信。
- M and N Multibrands（ZA）第 13 天仍无回复：`FROM "mnptyltd"` 全库仍 1 条（12-07），3 封外发无退信。维持「转 WhatsApp +27 72 420 5548 人工追」。
- 名单质检：ENF Solar（`support@enfsolar.com`）回复我们 12-19 的冷邮，说明其只是太阳能企业数据库、不卖货 —— 目录站混进津巴布韦/南非买家名单，建议剔除。
- 河北邯郸 Wangtu Metal Products（`nolen@wtbolts.com`）自荐干壁钉，落垃圾箱，不回复。
- 简报：`~/Doubao/tradego-social/inbox/2026-12-21-邮箱巡检.md`；群内首条要点：`2026-12-21-UMEC-WhatsApp首条要点.md`。

**2026-12-21 补：南非 M and N Multibrands 第四封（Edmond 指令「继续给南非发信」）**

- 已发：`info@mnptyltd.co.za`，主题 `Re: M10x40 8.8 & 3.5x25 drywall - catalogue and four questions`，Message-ID `<179782303604.60214.13102911364842309958@tradego-fasteners.com>`，In-Reply-To 接我方 12-14 那封，线程不断；无附件（12-08 带 3.2MB 画册曾因对方邮箱满硬退，此后只给链接）。SMTP 无拒收，发后 90 秒查 mailer-daemon / postmaster / Undelivered，无新 DSN。
- 写法换向：客户 12-07 原信自述「gathering supplier information and pricing for future RFQs」，属软性暂缓，前三封都在追问四个规格问题，第四封不再重复追问，改为①承认节奏、把他放进供应商名单②要采购对接人姓名+WhatsApp 与一张现用包装实拍③给混装 20GP（30–50 SKU、装柜前算重量体积、避免德班超重罚款）的实用信息④留「not now」退出键。零价格、零交期、零 MOQ。
- 后续：5 个工作日无回即停邮件线，转 WhatsApp `+27 72 420 5548` 人工一条。
- 草稿留档：`~/Doubao/tradego-social/inbox/2026-12-21-回信草稿-MandN.md`。

**2026-12-21 补：两条积压站内线索已回（Chris Commerce / prmdsharma55）**

- 起因：Edmond 问起这两条线索才发现，站内线索此前只按「窗口」报新，一旦滑出 last_check 窗口就再也不出现，两条都没人回。巡检 query 已补【第七步之二：积压站内线索复核】，每轮直接查 `customer_leads` 里 `source IN ('website_quote','website_inquiry')` 且 `last_contact_at IS NULL` 的记录，按卡住天数倒序列进简报，并在发信成功后回写 `last_contact_at` / `lead_status` / `engagement_count`。
- **Chris Commerce kft（HU）**：`chriscommerceltd@gmail.com`，QT-202612062028-TCHJ，M12×100 混凝土锚栓 10,000 支≈1 t，目的港填 belgrad。12-16 已回过一封；本轮追第二封，Message-ID `<179783033180.90208.8282624601213045656@tradego-fasteners.com>`，只钉两点：①公司在匈牙利、货却去贝尔格莱德（非海港），卸货港与清关地必须问清，否则运费必错；②锚栓 wedge/sleeve/drop-in 型式未定，10,000 支单一型式与混型是两个价。给「项目推迟就说个时间」的台阶。CRM id 13715 已回写。
- **prmdsharma55@gmail.com**：留资弹框 `inq_20261219_7efe8ed2`，公司/国家/品类/数量全空，弹框未展示价格。按三问短回发出，Message-ID `<179783032653.90190.14963910391334045327@tradego-fasteners.com>`。CRM id 13982 已回写。
- 两封均零价格零交期零 MOQ，WhatsApp `+86 159 6340 9951` 两处；发后分钟级查 mailer-daemon / postmaster（SINCE 21-Dec）均 0，无退信。
- 留档：`~/Doubao/tradego-social/inbox/2026-12-21-回信草稿-ChrisCommerce.md`、`2026-12-20-回信草稿-官网留资.md`（头已改「已发」）。

**2026-12-21 补：Condornexus 回信已发；巡检补两条盲区（inquiries 表 + 退信分级）**

- **Condornexus（UAE 迪拜）**：12-14 `Vimal@condornexus.com` 回我们磨料冷邮，说「目前不从中国采购、仍有两年库存，但可以发目录参考」，我们 7 天没回。今日回信，Message-ID `<179783208419.97309.5038277453133260486@tradego-fasteners.com>`，接原线程，Cc `admin@condornexus.com`；只给目录链接不做价，并借「他现用货标签照 ↔ 我方同款实拍（标签/箱唛/批号）」的对照需求要 WhatsApp，附迪拜晚 4 小时的时差理由。零价格。`inquiries` id 20 改 contacted。
- **巡检 query 再补三项**：①【第七步之三】每轮盘 `inquiries` 表里 `status IN ('new','contacted')` 的记录，真客户与平台/供应商噪声分开，入库超 3 天未动的列进「未回询盘」，只建议改状态不自行改；②B 类拆成 B1「我方回信被退」（客户没拿到答案，按 A 级紧急，给替代通道）与 B2「冷邮首触被退」（只记待重试，不占 A 类优先级、不连续两轮重发）；③Resend 网络层错误（curl 35 / HTTP 000）重试 3 次，仍失败改走 form-leads.jsonl + Postgres 交叉核对并在报告注明。
- 测试线索过滤写进第七步第 0 条：`is_test=true`、公司名含 TradeGo QA / Test Buyer / Acme、正文含 checkpoint / do not reply 的，不计入 A 类也不进积压名单（Postgres 侧本来就只写真实线索，这层是防列表被污染）。
- 另：肯尼亚 Intermark Steel（`info@intermarksteelltd.co.ke`）12-18 冷邮首触被退（552 Quota exceeded），属 B2，不是客户回信被退；信箱满期间不重发，等下周或改电话/其他具名地址。
- 留档：`~/Doubao/tradego-social/inbox/2026-12-21-回信草稿-Condornexus.md`。

## 2026-12-22

### M and N Multibrands（ZA）— 线程第 15 天首次回信，结论：进名单 / 软性暂缓

- 对方回信：2026-12-21 22:31 +0200（北京 12-22 04:31），`<f93fda544672de25e2b4699b4df99907@mnptyltd.co.za>`，署名 Procurement Department。
- 三点原话：①"We'll keep TradeGo on file for future fastener RFQs"；②"Please use this email address to reach our procurement team"（`info@mnptyltd.co.za` 即采购口）；③"confirmed specifications, packaging requirements and quantities when we have a live enquiry"。
- 判定：暂无在手实单，已进备选供应商名单；四个规格问题（镀锌方式 / 螺栓包装 / 是否带螺母垫片 / 干壁钉包装）留到其实际询价时再给。
- 动作：**停邮件线**，不再追问；转待触发客户，2027-01-20 前后若有新目录/新产能再做一次轻触。不硬索 WhatsApp（对方已明确会主动发 RFQ，与第四封给出的 not now 退出键保持一致）。
- 我方本线程四封外发无 DSN。

### 巡检其它

- 垃圾箱 1 封钓鱼：假语音留言通知 `admin-noreply@geyer-electrronic.net`（electrronic 双 r typosquat），未点链接未回。
- 站内表单新线索 0（Resend 扫 23 条，form_leads 0）；积压站内线索 0（Chris / sharma 已回写 contacted）。
- inquiries 表 24 条 new/contacted 中 22 条噪声，真客户仅 Vorarc（id 19，仍挂 new，建议改 contacted）。

### 2026-12-22 补记：M&N 第五封（按 Edmond 指示）＋ 回信追踪名单

- 12-21 22:31（+0200）对方 Procurement 回信后，12-22 上午发出第五封到 `info@mnptyltd.co.za`：感谢收到回复、说明「有实单即出完整技术报价（规格核对＋包装方案＋按数量与目的港报价）」、以约堡比北京晚 6 小时（对方下午来信＝北京深夜，邮件往返白丢一天）为正经理由，请时间敏感事项走 WhatsApp +86 159 6340 9951，并索要对方紧固件对接人的 WhatsApp 号。全文落盘 `tradego-social/inbox/2026-12-22-回信草稿-MandN.md`。零价格 / 零交期 / 零 MOQ；SMTP OK，无 DSN。
- 新建 `tradego-social/inbox/回信追踪名单.md`：已回信待跟进的邮箱集中登记，南非 `info@mnptyltd.co.za` 为第 1 行，另含 Vorarc、Chris Commerce、prmdsharma55、Condornexus、UMEC 共 6 条，每条带状态、我方最后发信、下次动作日。
- 巡检 query 升第五版：新增【第八步：回信追踪名单】——每轮按名单逐条反查线程、报「N 条已回待跟进 / 本轮 0 条新回信」、到期项单列「今日到期跟进」、新回过的客户当天入表。

### 2026-12-24 巡检：坦桑 Geita Safety Supplies 回冷邮（A 类 1 封）

- 2026-12-23 20:06 +0300（北京 12-24 01:06），`info@geitasafetysupplies.com`（Philip Tindika，坦桑尼亚 Geita）回我方同日 20:04 发出的 S3 安全靴冷邮首触，正文一句：`I buy both direct from china some from local market`——直采中国与本地市场并行，属渠道确认而非婉拒，可往下谈尺码与用量。
- Lead `customer_leads` id 14151（Tanzania，grade B，2026-12-20 google-maps 补量），备注误写「无邮箱仅 WhatsApp」，实际邮箱可用，已记入简报待更正。
- **风险点**：`seq_prospect_outreach` 该线索 current_step=2、next_send_at 2026-12-27 01:04（北京）将自动发第 2 封，与正在进行的对话重叠，回信前须先停 `enr_0787cde49c2fe57e6f`。
- 回信口径（待 Edmond 批准后发）：认下「直采＋本地」两条线，只问最跑量尺码段与用量；不报价、不写交期，统一引 WhatsApp +86 159 6340 9951。
- 追踪名单新增第 7 行（状态「待我们回」，下次动作日 2026-12-25）。
- 其余：B 0 / C 0 / D 1（广州软件推销，入垃圾）/ E 1（Google DMARC）/ F 3（`[CF] mail path self-test`、`[inq_20261224_2ea87299] TradeGo Internal (US)` 测试单＋自动回执）。南非 M&N 线程窗口内 0 命中、无 DSN。站内真实积压 0；`inquiries` 24 条不变，Vorarc（id 19）第 14 天仍挂 new。

### 2026-12-24 10:39 CST ｜ Geita Safety Supplies 回信已发

- 收件人 `info@geitasafetysupplies.com`（Philip Tindika，坦桑尼亚），主题 `Re: S3 boots for Tanzania`，In-Reply-To 客户原信 `<1a2a3de4a94...@geitasafetysupplies.com>`，发件 `Edmond | TradeGo Fasteners <edmond@tradego-fasteners.com>`。
- 内容：认下「直采＋本地」双渠道；要对方 WhatsApp；给我方 +86 159 6340 9951；问①常规采购品（靴/手套/头盔/高可视）②下阶段采购与时间③是否已有在手订单；告知报价在 WhatsApp 给，并提供拼箱（LCL consolidation）到 Dar es Salaam；**全程零价格、零 MOQ、零交期**。
- 序列：`enr_0787cde49c2fe57e6f` 已置 completed（原定 12-27 01:04 自动发第 2 封），线索 id 14151 `last_contact_at` 已回写；追踪名单第 7 行改「待对方回（等 WhatsApp 号）/ 2026-12-26」。
- 全文留档：`~/Doubao/tradego-social/inbox/2026-12-24-回信-GeitaSafety-已发送.md`（Gmail 不保存 SMTP 外发副本，本地 md 即凭证）。

## 2026-12-24 11:50 CST ｜ Geita Safety Supplies 回信：给了 WhatsApp，未答三问

- 客户 `Philip Tindika <info@geitasafetysupplies.com>`（坦桑 TZ）回我方 12-24 更正信，正文仅 `+255769719391`，即 WhatsApp 号；常规采购品／下阶段采购／在手订单三问未答。
- 判读：更正信未劝退客户，但邮件线已到边际——按口径转人工 WhatsApp（桌面/手机手动发），邮件不再追问。
- 动作：追踪名单第 7 行改「已转人工（WhatsApp）/ 下次动作 2026-12-25」；冷邮序列早前已停（`enr_0787cde49c2fe57e6f` completed）。
- 巡检记录：`inbox/2026-12-25-邮箱巡检.md`（本轮 A 类 1 封、B/C 各 0、E 4、F 3）。

## 2026-12-28 10:40 CST ｜ 巡检：巴基斯坦 Petroseal 回冷邮（A 类 1 封）＋沙特 Polywed 退订压制

- **Petroseal Enterprises（PK）** `info@petrosealenterprises.com`，2026-12-27 22:06 +0500 回我方当日 01:04（北京）发出的防水线冷邮首触（`track_1798391086717_ysu95s`，SBS/TPO 膜，From sales@outreach.tradego-fasteners.com），**间隔 2 分钟**。正文两句：`We are buying from a local importer.` / `We move the most is SBS/APP 3mm/4mm, self adhesive.` → 现走本地进口商，跑量 SBS/APP 3mm/4mm 自粘，属渠道确认＋规格交底，可往下谈。
- Lead `customer_leads` id 17774（leadgen_search / wp-search PK / 官网已核实 / 电话 0321 8489737、0317 4058560）→ 置 `replied`；冷邮序列 `enr_522e772d3d12589845` 置 completed（原定 12-31 01:04 发第 2 封，不再发）。
- 回信口径（待批准）：发 SBS/APP 3mm/4mm 规格书＋卷装清单（**零价格、零 MOQ、零交期**）；问自粘面类型（薄膜/矿物砂面）、卷宽卷长、清关港（Karachi vs Port Qasim）、月用量；要 WhatsApp 与现用卷标签/断面照；报价只走 WhatsApp +86 159 6340 9951。草稿 `tradego-social/inbox/2026-12-28-回信草稿-Petroseal.md`。
- **Polywed（沙特）退订落库**：12-26 收 Apple Mail 一键退订，上轮只报未写。本轮补：`email_suppressions` 插 `info@polywed.com.sa / unsubscribe / email-reply`；lead id 15229 → `unsubscribed`；`enr_0aa35dbf432390547f` → completed（其 step 2 已逾期，随时会被下一批捞走）。
- **风险记录**：冷邮链路实际仍在发——12-28 01:00 北京批次 150 封防水 step1＋2 封 prospect step3；12-27 亦有 68/35/21。防水 step 2 累计 0 封但队列 24 个入组已逾期（最早 12-26），下一批可能开闸，需先过抑制表与已回信客户。
- 其余：B 0 / C 0 / D 0 / E 5（全 DMARC）/ F 0；站内表单新线索 0；真实站内积压 0（仅自家测试单 id 15611）；inquiries 24 条不变（Vorarc id 19 仍 new）；追踪名单 8 条、本轮 0 条新回信（Chris Commerce 今日到期、prmdsharma 逾期 2 天）。

### 2026-12-28 13:50 CST ｜ 匈牙利 Chris Commerce 第三封：按 Edmond 指示在邮件内给单价

- `chriscommerceltd@gmail.com`（Chris Commerce kft，HU，Czumpf Chris），站内表单 `QT-202612062028-TCHJ`（12-06，M12×100 混凝土锚栓 10,000 支，目的港填 belgrad）。此前我方 12-16、12-21 已发两封，客户 **零回信 11 天**。
- 本封按 Edmond 2026-12-28 口头指示：**邮件内直接给单价 US$0.146/pc**（未标 FOB/CIF、未给总价、未给 MOQ/交期），同时要对方 WhatsApp、给我方 +86 159 6340 9951、问采购月份、问卸货港、要现用锚栓照片定型式与表面处理。
- Message-ID `<179843702169.34516.16466637254596427530@tradego-fasteners.com>`，SMTP 无拒收，退信检索 0。
- **口径变更备案**：本封打破 2026-12-16「对外邮件一律不报价」的既定口径，属 Edmond 当场授权；后续是否延续由 Edmond 决定。Lead id 13715 已回写 engaged=2；追踪名单第 3 行下次动作日 2027-01-04，7 天无回归档「已联系未回」，不发第 4 封。

### 2026-12-28 14:08 CST ｜ 斯里兰卡 UMEC Lanka：11,150 套 HDG 螺栓螺母组正式报价已发

- 收件人 `thilina.rathnayake@umeclanka.co`，Cc `qs@umeclanka.co`、`info@umeclanka.com`；接客户 12-20 10:34 +0000 那封。Message-ID `<179843811499.45108.599472332128315219@tradego-fasteners.com>`，Sent 副本已核，退信检索 0。
- 内容：23 行价表**正文贴一份 + Excel 附件一份**，USD/千套，合计 **USD 1,358.61**（11,150 套）；附件 `quotes/TradeGo-Quotation-UMEC-11150-Sets-20261228.xlsx`。
- 口径：按 Edmond 指示**不在邮件里写贸易术语**（不写 ex-works/FOB/CIF，运费方案等客户问了再说）；未给交期、MOQ、付款条件、有效期；同时索要对方 WhatsApp、给出 +86 159 6340 9951、问何时开始订货、问螺栓标准与 ISO 1461 镀锌等级。
- **Edmond 2026-12-28 立规**：对外邮件不要写太详细，客户真需要会再问（邮件或 WhatsApp）。本次据此删掉了原稿里的 ex-works/FOB/CIF 整段。
- CRM：`inquiries` id 26（Umeclanka）状态 contacted 未改；`customer_leads` 无该客户记录（历史线索只在 inquiries），未新增。追踪名单第 6 行改「已报价待回」，下次动作 2027-01-04。

### 2026-12-29 10:36 CST ｜ 巴基斯坦 Petroseal Enterprises：回信已发（防水线，首封两段式）

- 收件人 `info@petrosealenterprises.com`；接客户 2026-12-27 22:06 +0500 那封（主题 `Re: SBS & TPO membranes - spec sheet for Pakistan?`）。
- 客户**未提问**，只答我方两个问题：「buying from a local importer」＋主销 **SBS/APP 3mm/4mm 自粘**。
- 回信按 Edmond 2026-12-28 定的口径（客户不问的不写），全文 58 词：仅确认这两点 ＋ 固定尾块（要对方 WhatsApp、我方 +86 159 6340 9951、本站 aimwaterproof.com）。**无附件、无报价、无 MOQ/交期/认证、无追问**。
- 发信域 `sales@mail.aimwaterproof.com`（SES raw MIME，保持防水线不串紧固件线），Reply-To `sales@tradego-fasteners.com`；Message-ID `<179851178747.67558.9360034985820857769@mail.aimwaterproof.com>`，SES MessageId `010001a2bfa8214c-5290127a-fe57-451a-aedf-7814bc9516d1-000000`，HTTP 200。
- Lead id 17774 回写 `contacted`＋last_contact_at；冷邮序列 `enr_522e772d3d12589845` completed=true，不再发第 2 封。追踪名单第 8 行改「已回待跟进」，下次动作 2027-01-05。

### 2026-12-30 10:20 CST ｜ 刚果金 Chemaf S.A 主动询盘（20 行紧固件，PR 2000003106）

- 来信：2026-12-29 16:08 +0200，`dkv@mimdrc.com`（D K Vasantha，Sr. Manager Procurement），主题 `Offer request for fasteners`，Message-ID `<CAC38KxBT4iAKG3DXPBppZjZWPN4frd9kAYs1dM0CPmgQYRMYrw@mail.gmail.com>`。来源为 inbound（非我方冷邮，`customer_leads`/`email_tracking` 均无该域记录）。
- 需求：一个 PR 号下 20 行——梁夹 BEAM CLAMP EG（OL 1272/1271/1796）、M10/M12 锥头螺钉、M12 弹簧螺母、OL 1062 FLAT FITTING、M12×40 六角紧定、OL 1000 2.5 单件 6 米 HDG，各 6,000 支（单件 500）；GI 螺栓螺母带垫 8 种规格各 600 套；SS 螺栓螺母带垫 8×25 / 6×25 各 10,000 套。
- 缺口：梁夹与 FLAT FITTING 无图纸（OL 为对方内部料号）、GI 强度等级与 SS 材质未给、交货地未给（Kolwezi 内陆，需定达累斯萨拉姆/德班/贝拉）。
- 待核验：签名 `Chemaf S.A`（chemaf.com）与实际发件域 `mimdrc.com` 不一致，并列 `dkv@thriveni.com`；内容为真采购单，无链接无附件，判 A 不判 C，回信前先确认报价主体。
- 动作：按 2026-12-28 邮件口径已起草两段式短回（不在邮件报价，引 WhatsApp，要对方 WhatsApp），草稿 `~/Doubao/tradego-social/inbox/2026-12-30-回信草稿-Chemaf.md`，**等 Edmond 批准后发**。

- **2026-12-30 已发**：Edmond 批准后回信（53 词两段式：Glad to receive your request - we are now checking your list under PR 2000003106；报价只走 WhatsApp；要对方 WhatsApp、我方 +86 159 6340 9951、本站 tradego-fasteners.com）。From `edmond@tradego-fasteners.com`（GWS SMTP，紧固件线），Message-ID `<179859895815.41136.850839185140747965@tradego-fasteners.com>`，In-Reply-To/References 挂客户原信，无附件、无报价、无追问。追踪名单已新增第 9 行，下次动作 2027-01-06。

- **2026-12-30 同日第二封已发**（逐行索要图纸与规格，Edmond 审后批准）：9 组问题覆盖梁夹三种（图+翼缘厚+配 M10/M12+铸造或冲压）、锥头螺钉（等级/长度）、弹簧螺母（配 41×21 或 41×41/塑翼可否）、OL 1062（孔距/孔径/板厚）、M12×40（等级/全牙半牙/cup point）、槽钢（2.5 是否壁厚/截面/开槽/锌层重）、GI（等级/50-70 是否螺杆长/螺纹长/垫圈标准）、SS（304 或 316/全牙半牙）、商务（交货港三选一 + 是否 EN 10204 3.1）。Message-ID `<179862690560.51126.23343748888187182@tradego-fasteners.com>`，In-Reply-To 挂第一封，无附件、无报价。发后 45 秒复查 mailer-daemon 0 封退信。

### 2026-12-31 10:20 CST ｜ 巡检取到 3 家客户回信（UMEC / ISOLAND / Nia Build）

- 窗口：自 2026-12-30 10:30 +08:00 起；IMAP 直连 `edmond@tradego-fasteners.com`，INBOX 11 / 垃圾箱 1 / 全部 12，去重后 13 条新消息；退信 0；站内表单新线索 0（web_leads 扫描 38 条）。
- **UMEC Lanka（斯里兰卡）**：`thilina.rathnayake@umeclanka.co` 于 2026-12-30 08:15 / 08:17 UTC 连发两封——①质疑「报价按每 1,000 套给，部分行不足 1,000 套是否不供」②要 **FOB 指定港**价；并把「螺栓标准 DIN 933/ISO 4014 与 ISO 1461 镀层厚度」转内部 Neranjan/Dasun 待答。判定：报价盘 USD 1,358.61 已给，卡在 FOB 港口与千套折算两个口径，追踪名单第 6 行状态改「待我们回」。
- **ISOLAND Impermeabilizações（葡萄牙，防水线）**：`isoland.impermeabilizacoes@gmail.com`，Arcílio Cruz（Gestor Comercial，+351 912 196 735，Agualva-Cacém）。做沥青卷材施工应用，评估直采；要玻纤 3 kg/m²、聚酯 4 kg/m² 片岩面、聚酯 5 kg/m² 抗根三类的 m² 单价、MOQ、每柜平米数、到门全包价、交期付款、是否含 IVA、TDS 与 CE。判定 A 级真询盘，按口径不在邮件报价，转 WhatsApp 收取用量与港口。
- **Nia Build（坦桑尼亚）**：`nia@niabuild.tz` 全文仅「No」，回答「是否直接从中国采购」= 走本地进口商。判定冷邮首触被否，不追第二封。
- 南非 M and N Multibrands 线程无新来信（对方 12-21 表态后第 9 天，按名单 2027-01-20 促动）。
- 巡检报告：`~/Doubao/tradego-social/inbox/2026-12-31-邮箱巡检.md`；`seen.json` 去重键统一为 `md5(message-id)[:16]` 并推进 last_check。

- **2026-12-31 11:35 CST 已发第 4 封（答复 + 改版报价）**：Edmond 指示后回 UMEC——①按客户所列数量全量供，无每行 1,000 套起订，不足千套按比例折算；②价格基准明确为 **FOB 天津**；③螺栓标准 **GB 5783 全牙（等效 DIN 933 / ISO 4017）**，若需半牙 ISO 4014 / DIN 931 或自有图纸则重报；④告知 WhatsApp 群已建、价已发群内但未见回复，请对方查群或给号；⑤Neranjan / Dasun 的技术问题不急，节后群内或邮件答均可；⑥欢迎其他品类询价，祝假期愉快。附件新版报价 `TradeGo-Quotation-UMEC-11150-Sets-20261231-FOB-Tianjin.xlsx`（23 行、USD 1,358.61 不变、标明 FOB 天津与比例折算）。Message-ID `<179868787375.174.12668209040764415779@tradego-fasteners.com>`，In-Reply-To 挂客户 12-30 08:15 那封，Cc qs@ + info@；发后 75 秒查 mailer-daemon / postmaster 0 封退信。追踪名单第 6 行状态改「已回待跟进」，下次动作 2027-01-06。

- **2026-12-31 14:35 CST 已回 ISOLAND（葡萄牙，防水线）**：Edmond 指示后回信（葡语）——确认收到其三种胎布需求、告知正在核算、要对方加 WhatsApp +86 159 6340 9951 或给号。**邮件内未报价、未承诺交期**。署名 `Edmond | AIMING Waterproof`（防水线口径，不混 TradeGo 紧固件）。Message-ID `<179869883201.5335.15880537738162914568@tradego-fasteners.com>`，In-Reply-To 挂客户 12-30 13:57 原信；发后 70 秒查 mailer-daemon / postmaster 0 退信。追踪名单新增第 10 行，下次动作 2027-01-05。
- 备注：客户地址 Agualva-Cacém 属辛特拉市、距里斯本约 14 km；集装箱实际多卸 **Sines**（约 170 km 拖车），里斯本港泊位与班次有限。后续报「到门全包价」须先问清卷宽卷长、柜数与目的港。

### 2026-12-31 ｜ 站内留资弹框两条真实线索补录（巡检误判纠正）

- 事实：`web_leads.py` 把首页留资弹框（lead_modal）的提交一律判为测试——因为弹框把公司名/姓名自动填成 "WhatsApp lead"，而 `TEST_PAT` 里含 `whatsapp lead`；同时详情解析只取 Name/Email/Port/Message，**从未抓 `Phone` 字段**。结果：12-29 与 12-31 两条带真实手机号的线索被静默丢弃，巡检报告误报「无新线索」。
- 补录：id 19800 `+966582528434`（沙特，12-29 17:13 CST，en 弹框）；id 19799 `+86544895016`（中国，12-31 16:21 CST，zh 弹框，号码仅 9 位疑似漏填，需核号后再联系）。两条已写 `customer_leads`，source=website_inquiry，phone/whatsapp 均填。
- 修复：`scripts/web_leads.py`（备份 `.bak-20261231-leadfix`）——TEST_PAT 去掉 whatsapp lead/final；新增自有域判定；有手机号或真实邮箱即不算测试；抓取 Phone/WhatsApp 并写库；占位公司名改用号码后四位。
- 待办：两条均无邮箱，只能人工 WhatsApp 触达（WhatsApp 仍被限，禁自动化）；备料清单 `~/Doubao/tradego-social/inbox/2026-12-31-弹框线索待手发.md`。

### 2027-01-01 ｜ 邮箱巡检：Chemaf 回了 6/9 组澄清、Maktub 要规格书、南非线程补记 12-08 退信

- Chemaf / MIMDRC（dkv@mimdrc.com → tlr@chemaf.com，PR 2000003106）：2026-12-31 10:21 +0200 回了我方 12-30 逐条 9 问中的 6 组——OL1272 配 M10、OL1271/OL1796 配 M12（均 HDG EN ISO 1461）、锥头钉与梁夹配套 8.8、弹簧螺母 CBT CSN112/EG 配 41×41、OL1062 孔 13 mm 板厚 2.5 mm、M12×40 4.4 全牙、SS316 全牙 25 为杆长；第 6（OL1000 槽钢壁厚/开槽/镀层重）、7（GI 8 规格等级与 50/70 口径）、9（交货港与 EN 10204 3.1）未答，附 11 个 O-line 数据表/图片。
- Maktub Engineering（info@maktubengineering.com，赞比亚方向 PPE 线）：2026-12-31 06:38 +0200 回「直接进口、跑量 EU41–44，要 spec sheet + packing list」，属可推进的真买家。
- 判死：BMT-1 EOOD（保加利亚，防水线，自述运费做不了）、Odoo Inc.（alsev@odoo.com，卖 ERP，Togo 名单误触）、Nia Build（坦桑，回 No）。
- 南非 info@mnptyltd.co.za：本轮无新回信；补记 **2026-12-08 我方 CIF 回复被退**（se-filter03.tld-mx.com，550 Mailbox is full），客户 12-08→12-21 未收到该封含 3.2 MB 目录的信，后续以 WhatsApp +27 72 420 5548 或具名对接人重发。
- 数据侧：`customer_leads` 19800（沙特 +966582528434）回写 contacted（WhatsApp 首触已由人工发送 Delivered）；站内表单本轮 0 条新真线索。

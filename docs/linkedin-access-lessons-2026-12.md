# LinkedIn 可达性与建页路径复盘（2026-11-30）

结论先行：在国内网络环境下，LinkedIn 的唯一稳定通道是 **iPhone 上的 LinkedIn App**（经 iPhone 镜像操作）。网页版这条线全部不可行，不要再浪费时间试出口。

## 一、出口矩阵（实测结论）

| 出口 | 结果 |
|---|---|
| 机房 IP `67.216.193.185`（IT7 / LA） | 登录页报「哎呀，出错了」，无法登录 |
| 山东移动热点 `223.104.195.108` / `.67` | 被重写到 `linkedin.com/zh-cn/customer/login`，部分直接跳 `linkedin.cn`，无建页功能 |
| 用户 VPN 出口 `153.254.110.187`（NTT，标 Guangzhou/CN） | 能出全球登录页 `https://www.linkedin.com/login/`，Google 一键登录会弹出独立 `accounts.google.com/gsi/select` 标签；ego/bu 无法接管该弹窗（`switch_tab` 报 `BU_TAB_INDEX out of range`，`list_tabs` 滞后） |
| 手机 Chrome（无 VPN） | `linkedin.com` 被跳 `linkedin.cn`，国际站不通 |
| 手机 LinkedIn App（同一国内网络） | **正常登录可用**，且 iOS 版支持创建公司主页 |

推论：LinkedIn 对国内移动网络做了站点级重写，但对 App 的 API 流量放行；网页路线无解。

## 二、账号与邮箱（建页的真正阻塞点）

- 个人账号：张明 / 中国 北京市，档案近乎空白（无 headline、无行业）。
- 主邮箱 `ipedmond9951@gmail.com` **未验证**，这是建页的硬闸门：App 内点「创建公司主页」直接弹「功能不可用：请验证您职业档案中的邮箱后，再创建公司主页」。
- 验证邮件可由 App 触发重发（2026-11-30 22:07 CST 收到过一封，主题「验证邮箱地址」，发件 `security-noreply@linkedin.com`）。
- **关键坑**：邮件里的确认链接 `linkedin.com/comm/psettings/email/confirm?...` 必须携带已登录的 LinkedIn 会话。用 curl 直接访问 → 403 并 302 到 `/uas/login?session_redirect=...`。所以「在手机上点链接」若落在未登录 webview 里，必然报无法验证。
- 最短解法：**换一个能立刻收信、且不依赖国际网络的邮箱**（QQ / 163）添加并设为主邮箱，验证在同一个 App 内点开即可完成；或在已登录的浏览器会话里点确认链接。

## 三、iOS 建页入口（App，Android 不支持建页）

1. 搜索并打开任意公司主页（例如 Apple）；
2. 右上角「···」→ 底部菜单最后一项「创建公司主页」；
3. 选页面类型 → 填名称 / URL 段 / 行业 / 规模 / 类型 / 成立年 / 地址 / 电话 / 简介 / specialties；
4. 上传 logo（300×300）与封面（1128×191）。

个人资料 → 设置（齿轮）→ 底部，此账号未出现该入口，走上面第 1 条路径即可。

字段与文案以 `docs/linkedin-company-profile.md` 为准；素材在 `docs/backlink-assets/tradego-logo-300.png`、`tradego-cover-1128x191.jpg`（需先隔空投送到手机相册）。

## 四、iPhone 镜像操作要点（general_computer_use）

- 应用标识 `com.apple.ScreenContinuity`，窗口 `window_id 9703`；若显示 "iPhone in Use"，需用户锁屏后点 Connect 重连。
- 坐标是**窗口内容 0–1000 相对值**（截图约 286×617 像素），不要用像素。
- 回主屏：点底部 Home 条 `(500,972)`；`drag` 在 iOS 主屏常被识别成长按进入编辑模式（编辑模式右上角 ✓ 在 `(832,76)`）。
- 滚动列表用 `scroll((500,400),'down',N)`，不要用 drag。
- 输入框内 `type_text` 会丢字/重复：先 `press_key('super+a')` 再输。
- 用户正在操作手机时返回 `USER_CONTROL_ACTIVE` 并可能 `state_reset`，必须停手重新 `get_app`。
- LinkedIn App 藏在「社交」文件夹 / App Library 的「社交」组。

## 五、日后纪律

1. 不再尝试用机房 IP / 热点 / ego 浏览器登录 LinkedIn 网页版；需要 LinkedIn 操作一律走手机镜像。
2. 任何「邮箱验证链接必须登录态」的第三方验证（LinkedIn、Google Business 等），先确认会话可达再让用户点，否则必然 403。
3. 用户明确否决过的路线（网页登录）不再复述、不再尝试。

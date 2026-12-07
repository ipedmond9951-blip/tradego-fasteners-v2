# 站外外链这一轮（2026-12-07）工作脉络与接手说明

面向「下一个接手的 Agent」：读完这份不用翻聊天记录。

## 一、这一轮到底做了什么

### 1) Made-in-China：从「登录死路」翻案到可用

- 之前判定「填值成功但点击零请求 = 平台拦登录」是错的。真因：登录页盖着一层空的 `<div class="ft-modal-backdrop">`（`position:fixed; z-index:3500;` 全屏），所有指针事件落在遮罩上。
- 可用路径（已实测成功）：

```
https://login.made-in-china.com/sign-in/?switchLan=1&email=sales%40mail.tradego-fasteners.com
input[name="logonInfo.logUserName"] / input[name="logonInfo.logPassword"] → 点「登录」→ https://membercenter.made-in-china.com/
```

- 账号：`sales@mail.tradego-fasteners.com` / `TgFast2026MIc7q`（备选 `TgFast#2026mIc7qTgFast2026MIc7q` 未试）。
- **重要更正**：后台「企业官网」字段**早就填了** `https://www.tradego-fasteners.com`。免费档**公开展厅页不渲染这个字段**（展厅 HTML 里 `tradego-fasteners` 出现 0 次），所以巡检看到的 0 链是平台展示策略，不是漏填，改不了。
- 公司信息页必须在**新标签页**打开（`company.do?xcase=viewCompanyGeneralInfo`），`waitUntil:"load"` 会超时但页面其实已经渲染。

### 2) 四个「缺链」问题结案

| 问题 | 结论 | 处理 |
|---|---|---|
| Issuu 文档页无链 | 免费档描述不能加超链接 | `expect_by_url` 标 `index`，改监控发布者主页 `issuu.com/tradegofasteners`（带 2 条） |
| MIC 展厅无链 | 免费档不渲染官网字段 | 标 `index`，从待修清单剔除 |
| WordPress 首页无链 | Assembler 主题首页是文章索引，写接口 401 | 标 `index`，只监测文章页 |
| Medium 403 | WAF 拦无 cookie 抓取，正文实有 3 条官网链 | 标 `blocked`，判 `ok-unverifiable` |

落地代码：`scripts/offsite/pipeline.py` 增加 `expect` / `expect_by_url` 语义，新增判定 `ok-nolink-by-design` / `ok-unverifiable`，并保留 `raw_verdict`；`scripts/offsite/sources.json` 逐源标注。

### 3) 新建两个外链资产 + 一个刊物

**A. GitHub Pages 站②：`fastener-standards-notes`（5 页 / 23 条 dofollow）**

- 本地：`~/workspace/fastener-standards-notes/`（`index.html`、`drywall-screw-dimensions.html`、`self-drilling-screw-points.html`、`ibr-roofing-nail-spec.html`、`anchor-embedment.html`、`style.css`、`sitemap.xml`、`robots.txt`、IndexNow key 文件）
- 线上：`https://ipedmond9951-blip.github.io/fastener-standards-notes/`，仓库 `ipedmond9951-blip/fastener-standards-notes`，Pages = main/根目录
- IndexNow：`api.indexnow.org` 提交返回 202（key `284e7150cc184e80a57a7ccaab698dbe`，key 文件已放到该站根目录）

**B. Substack 刊物：`fastenerspecnotes.substack.com`（Fastener Spec Notes，2 篇 / 12 条 dofollow）**

- 首篇《Fastener spec notes: the numbers that decide whether a fixing holds》：`/p/fastener-spec-notes-the-numbers-that`（10 条 dofollow：官网首页 + 五个品类页 + notes 站四页）
- 次篇《Why we quote in three freight brackets instead of one price》：`/p/why-we-quote-in-three-freight-brackets`（2 条）
- **注意**：两页目前都是 `<meta name="robots" content="noindex">`，刊物首页与 `api/v1/archive` 也没列出 → 新刊待审，属刊物级状态。SEO 价值为零，只能当可点击信誉页，台账不要算成外链成绩。

### 4) 巡检基线（终版）

- 数据：`logs/offsite/latest.md`、`logs/offsite/2026-12-07.json`、`state.json`、`history.csv`（logs 不在 git 跟踪内）
- 数字：**33 页 / dofollow 23 页 / 96 条 dofollow**，nofollow 5、设计要求不放链 3、平台拦抓取 2，缺链/死链/占位/回归/告警全 0
- 源顺序：`substack, ghpages-notes, ghpages, wordpress, medium, googlesites, issuu, mic, telegra-ph`

## 二、可复用命令

```bash
# 跑一轮巡检（含 IndexNow，3–5 分钟）
cd ~/workspace/tradego-fasteners-v2 && python3 scripts/offsite/pipeline.py

# 验收一篇文章：rel + robots
curl -sS "$URL" | grep -o '<a[^>]*href="[^"]*tradego-fasteners[^"]*"[^>]*>'
curl -sS "$URL" | grep -o '<meta name="robots"[^>]*>'

# 出境断了救急（Mac 没有免密 sudo，只能救 curl，救不了 ego 浏览器）
nohup ~/AgentOps/proxy/mihomo -f ~/AgentOps/proxy/share/la-mihomo.yaml -d ~/.config/mihomo &
curl -x http://127.0.0.1:7890 https://ipinfo.io/ip   # 应回 67.216.193.185
```

## 三、坑与纪律（已验证，别重犯）

- Substack 首次发布报 `403 reauthentication_required` 时：登出 → 邮箱验证码重登（Gmail CLI 认证 `ipedmond9951@gmail.com`，码 10 分钟有效）→ `POST /api/v1/drafts/{id}/publish {"send_email":false}` 一次通过。
- `draft_bylines: []` 必须带，缺字段报 `Invalid value`。
- Substack 9 步 launch 向导在自动化下卡在「布局 / 社交链接」的 Next（React 只认卡片级真实点击），卡两次就停手，走 API。
- Google 系（Blogger / Scribd）在 ego 里卡账号选择页 Loading，本机无 Google 密码存档 → 不碰。
- Neocities 注册挂 hCaptcha、Cylex 403、Hotfrog 提交页 404、Jimdo 403 → 已记死路。
- GitHub 网页无会话但 `gh` CLI 有 repo 权限；建 Pages 用 `gh repo create ... --push` + `gh api -X POST repos/.../pages`。

## 四、没做完 / 下一步

1. **Substack noindex 解禁**：按性价比 ①等 24–48h 复审 ②再发 1–2 篇短帖 ③逐项走完 launch 向导。解禁后把两页状态从「noindex」改成正常外链成绩。
2. **MIC 完善度 64%**：补合作工厂生产信息 / 贸易信息能把账号做厚，但**不会**让官网友情链接变成可点，纯信用加分，优先级低。
3. **下一个自有资产**：Pages 站③ 或 Webnode（只剩 AI 建站流程，需人工过 UI），目前 `gh` CLI 通路最稳。

## 五、相关文件

- 台账：`docs/OFFSITE-OUTREACH-LOG.md`（末五节即本轮全程）
- 巡检：`scripts/offsite/pipeline.py`、`scripts/offsite/sources.json`
- 技能：`~/.agents/skills/tradego-offsite-directory/SKILL.md`（末尾三节：三分类、发布型验收、Substack 路径、ego 点击纪律）
- 站点：`~/workspace/fastener-standards-notes/`

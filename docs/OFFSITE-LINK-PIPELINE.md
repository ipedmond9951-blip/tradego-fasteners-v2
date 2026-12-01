# 外链巡检与 IndexNow Ping 流水线

2026-12-01 建立。解决的是「外链上线了，但没人知道它是否还活着、有没有被收录」这个长期盲区。

## 一句话

每天北京时间 09:30 之后自动跑一次：把我们在各平台上的外链页面全部抓一遍，判断链接还在不在、是否 dofollow、页面是否真的对外可见；对我们能验证的域名提交 IndexNow；再用 GSC API 查这些外链指向的官网落地页有没有被 Google 收录。结果落到 `logs/offsite/`。

## 三条腿，各有边界

### 1. 发现（discover）

`scripts/offsite/sources.json` 是唯一配置源。按平台选择发现方式：

| discover | 适用 | 说明 |
|---|---|---|
| `sitemap` | GitHub Pages | 拉 `sitemap.xml` 里的 `<loc>` |
| `rss` | WordPress.com / Medium | RSS 的 `<link>` 与原子 feed 的 `<link href>` 都收 |
| `site-nav` | Google Sites | 从首页抽同前缀的内页链接（Google Sites 没有 sitemap） |
| `static` | Issuu / MIC / telegra.ph | 手工登记的固定 URL |

Telegra.ph 的 4 个真实 slug 是用官方 API `getPageList` 拉回来的（令牌在 `~/.config/tradego/telegraph-account.txt`），不是猜的。

### 2. 验链（verify）

每个页面用 curl 抓一次（不用 urllib——实测 urllib 指纹会被 WordPress.com / Medium 的 WAF 直接 403，会把活页误判成死页），然后判定：

| 判定 | 含义 | 要不要处理 |
|---|---|---|
| `ok-dofollow` | 页面 200，正文有指向官网的 dofollow 链 | 正常 |
| `ok-nofollow` | 页面 200，链在但 rel 带 nofollow | 只算曝光，不算权重 |
| `no-link` | 页面 200，但正文一条指向官网的链接都没有 | **要修** |
| `placeholder` | 页面 200，但只有占位页（Coming Soon 之类） | **要修** |
| `dead` | 404 / 410 | 要修 |
| `blocked` | 403 / 429，多为平台反爬 | 看 `feed-refs` 备注 |
| `unreachable` | 连不上 | 要修 |

`placeholder` 这条判定是这一轮加的：WordPress.com 的 Coming Soon 站点对任何访客都返回 HTTP 200，正文只有一句 "A bright idea, coming soon"。不专门识别的话，巡检会把它读成「页面正常、只是没链接」，掩盖真正的问题。

顺带做了回归检测：昨天还是 `ok-*`、今天变成别的，日报里打 ⚠。

### 3. Ping（IndexNow）

**只有我们自己能放 key 文件的域名才提交。** IndexNow 的协议要求 key 文件可访问于「被提交 URL 所属的那个 host」；key 放在别的域名下会被 403/422 拒绝。所以：

- `www.tradego-fasteners.com` → 已有 `scripts/indexnow-auto.sh`，部署后由 `deploy-flush.sh` 自动调
- `ipedmond9951-blip.github.io` → 本流水线提交，`keyLocation` 指向 `https://ipedmond9951-blip.github.io/fastener-spec-sheets/284e7150cc184e80a57a7ccaab698dbe.txt`
- telegra.ph / wordpress.com / medium.com / issuu.com / sites.google.com / made-in-china.com → **发不了**，日报里标 `n/a: 第三方域无 key 文件`

这不是实现偷懒，是协议层的硬约束。第三方页面只能靠被动抓取，我们能做的是让页面本身更容易被抓（内容可摘、站内有链）。

提交有去重：同一 URL 只在首次被发现时提交（`skip(seen)`），不会天天刷。

### 4. GSC 落地页体检

从外链页面里抽出真正指向官网的 URL（去重），最多 30 条，用 URL Inspection API 查状态。

前置条件（2026-12-01 已配置完成）：

1. service account `tradebrain-ga4@tradebrain-analytics.iam.gserviceaccount.com` 已加为 GSC 属性 `sc-domain:tradego-fasteners.com` 的「完整」用户
2. 项目 `tradebrain-analytics` 已启用 `searchconsole.googleapis.com`

认证走 openssl 签 JWT 换 token（本机没有 `cryptography` 库，不为此引依赖）。查询是并发的，串行时 12 个 URL 要两分多钟，并发后整条流水线 1 分钟内跑完。

## 怎么用

```bash
# 日常手动跑一次（会真的提交 IndexNow、真的查 GSC）
python3 scripts/offsite/pipeline.py

# 只看不写：不提交、不落 state、不查 GSC
python3 scripts/offsite/pipeline.py --dry-run

# 单独查某几个 URL 的索引状态
python3 scripts/offsite/gsc.py https://www.tradego-fasteners.com/en/products/washers/

# 新外链登记进巡检清单
python3 scripts/offsite/pipeline.py --add-url "Platform|https://example.com/page"
```

输出：

- `logs/offsite/latest.md` — 人读日报，每次覆盖
- `logs/offsite/YYYY-MM-DD.json` — 机读明细，含 GSC 结果
- `logs/offsite/history.csv` — 按天累积，可做趋势
- `logs/offsite/state.json` — 每个 URL 的 first_seen / last_seen / 最后判定

## 定时

`~/Library/LaunchAgents/com.tradego.offsite-guard.plist`，`StartInterval=3600`。

为什么每小时而不是每天固定点跑一次：本机时区是 America/Los_Angeles，launchd 按本地时间触发，夏令时切换会把「固定点」整体挪一小时。所以改成每小时叫醒、脚本内部自己判「北京时间是否已过 09:30 且今天没跑过」（marker 文件 `.ran-YYYY-MM-DD`）。跨时区、跨夏令时都不会漂。

日志：`~/Library/Logs/tradego/offsite-guard.log`。

## 2026-12-01 首次实跑的六个硬发现

1. **WordPress.com 站点处于 Coming Soon 状态，已当场修好**。curl 和未登录访客都只看到占位页，正文链对人和爬虫都不可见；台账原记 `live-dofollow`，实际零价值。修复路径：wp-admin 顶部 `Launch site` → `wordpress.com/setup/launch-site` → `Skip purchase` → `start with a free plan`，发布后文章页正文 3453 字符、2 条 dofollow 链正常。以后建 WP 站必须走完 launch 流程，否则写了等于没写。
2. **Telegra.ph 的 4 页已全部 nofollow**。台账原记「19 条 dofollow 内链」，实测每一条都是 `rel="nofollow"`。仍算品牌曝光，但不能按权重资产计。
3. **Issuu 文档页正文 0 条官网链接**。描述里写的链接被平台剥离，资料页的域名命中全在模板里。
4. **Made-in-China 展示厅确实是 200，但正文没有官网外链**。印证了上一轮的判断：`comHomepage` 存了官网地址，展示厅不渲染。
5. **GitHub Pages 8 页 + Google Sites 2 页全部 dofollow 正常**，是本轮唯一确认无误的 dofollow 存量（首页 12 条，内页各 4-5 条）。
6. **GSC 口径**：12 个落地页里 11 个 `PASS / Submitted and indexed`，只有 `/en/products/roofing-top-nails/` 是 `Discovered - currently not indexed`——已发现、未纳入索引，需要单独盯。

## 维护

- 新平台加外链，一定同步 `--add-url` 登记，否则第二天巡检看不到它。
- 想加可控域的 IndexNow，必须在 `sources.json` 里手填 `indexnow` 段（host / key / keyLocation 三件套），key 文件得真的能访问到。
- GSC 每天配额 2000 次/属性，本流水线封顶 30 条，不会撞墙。
- 巡检不写台账，只产出日报。台账 `docs/backlink-ledger-2026-11.csv` 的人工结论仍需按日报更新——本次已回写 3 行（Issuu / telegra.ph / WordPress.com）。

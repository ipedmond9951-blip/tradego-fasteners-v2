# Gemini Agent 审计报告归档（2026-12-22）

> 来源：Gemini 网页任务模式（Agent），账号 ipedmond9951@gmail.com，实抓 5 个代表页 + robots.txt + sitemap.xml。
> 线上：https://www.tradego-fasteners.com ；样本页见文末 Sources。
> 本文件原样归档 Gemini 出的 10 条意见；本地核验备注见 `ANTIGRAVITY-TASK-20261222.md`。

## 结论概览

- 共 10 项：P0（收录/重复/Schema 失真）4 项，P1（排名/点击率/性能）4 项，P2（摘取与打磨）2 项。
- 已核验无问题：robots.txt 放行 19 类 AI 爬虫、仅屏蔽 /api/ 与 /admin/；5 页自引用 canonical 一致、11 条 hreflang（含 x-default）完整；5 页各 1 个 H1 无跳级；无路径误返 404；唯一空 alt 为 aria-hidden 视频装饰背景图；sitemap 5,374 URL 零重复、零 HTTP、零裸域、零缺尾斜杠、零双斜杠。

## P0：先修收录、重复与 Schema 失真

### P0-1 双斜杠 CTA 链接直返 HTTP 200（需代码核验）
- **现象**：`/de/industry/duplex-nails-buying-guide/` 的 CTA 输出 `<a href="/de//products/duplex-nails/">Angebot anfordern</a>`；实测该双斜杠 URL 直接返回 HTTP/2 200，未 308 到 `/de/products/duplex-nails/`，形成重复页面。
- **范围**：该德语样本页 + 共用多语言路径拼接 helper 的文章 CTA（需代码核验其余 9 语种与 435 篇文章）。
- **改法**：路由拼接函数规范化去除连续斜杠；中间件对含 `//` 的路径执行 308 跳转至单斜杠 canonical。
- **复核**：抽查多语种 HTML 确认无双斜杠 href；请求双斜杠 URL 返回 308。

### P0-2 跨篇硬编码且张冠李戴的权威引用（需代码核验）
- **现象**：`threaded-rod-studding-guide` 与 `ibr-roofing-nails-installation-guide` 共用完全相同的 5 条 JSON-LD citation / isBasedOn，含已于 2021 年停更的 World Bank Doing Business Report 2024；IBR 屋面钉错引锚栓标准 ASTM F1554 与螺栓标准 DIN 933；德语双头钉连引 3 个版本螺栓标准 ISO 898-1（2013/2023/2024）。
- **范围**：3 篇代表文章 + industry 文章引用数据源组件（需代码核验默认兜底数组）。
- **改法**：移除硬编码默认引用；按紧固件品类绑定真实对应标准（屋面钉绑 SABS 1195、镀层绑 ISO 1461），删除停更的 Doing Business 链接。
- **复核**：抽检 20 篇跨品类文章，无无关螺栓标准错配，引用 URL 可正常访问。

### P0-3 JSON-LD 日期、MOQ 与主体年限自相矛盾（需代码核验）
- **现象**：`ibr-roofing-nails-installation-guide` 正文顶部日期 2026-05-26，JSON-LD datePublished 为 2026-04-18；`bolts-nuts` 产品页 JSON-LD minimumOrderQuantity 500 pcs，同页 FAQ 写 100-200 pieces per size / 500-1000 pieces total；首页 Organization 同时写 foundingDate 2022 与 "20+ years"。
- **范围**：`/en/`、`/en/products/bolts-nuts/`、`/en/industry/ibr-roofing-nails-installation-guide/` 及共用 Schema 模板。
- **改法**：日期、dateModified、MOQ 改为正文与 JSON-LD 单一数据源；Organization.description 区分工厂制造经验与贸易公司注册年份（准确年份需代码核验）。
- **复核**：对比 5 页 DOM 可见文本与 JSON-LD 提取值，关键字段 100% 一致。

### P0-4 幽灵作者署名与德语页品牌实体缺席
- **现象**：3 篇样本文章 JSON-LD 均署名 author.name "Edmond"，但正文可见文本中 Edmond 出现 0 次；德语样本 `/de/industry/duplex-nails-buying-guide/` 正文 TradeGo 出现 0 次，author.url 指向英文 `/en/about/`。
- **范围**：3 篇代表文章 + 文章详情页作者模块（对照基线：全站另有 26 篇缺品牌实体）。
- **改法**：标题下方或文末渲染可见作者栏（姓名、角色、更新日期），链接至当前 locale 的 `/about/`；非英语文章首段或结语自然补入 1 次 TradeGo Fasteners。
- **复核**：抓取文章可见 DOM 确认作者名可见、author.url 语种一致，正文 ≥1 次品牌提及。

## P1：压缩跳转、补齐本地化与性能

### P1-1 入口重定向最多 4 跳，sitemap 缺关联标记（需代码核验）
- **现象**：`http://tradego-fasteners.com/` 经历 4 跳 308（http→https→www→/en→/en/），根域 `https://www.tradego-fasteners.com/` 也经 2 跳；sitemap.xml（5,374 URL）中 xhtml:link 为 0，仅 2,981 个 URL 有 lastmod（其中 2,219 个同为 2026-11-26）。
- **范围**：边缘层/Next.js 重定向配置 + sitemap.xml 生成器（需代码核验 steel-prices、ports 等仅 en/zh 存在的约 155 个 URL 是否有意单语）。
- **改法**：裸域及 HTTP 入口合并为 1 跳 308 直达 `https://www.tradego-fasteners.com/en/`；sitemap 按真实修改时间补全 lastmod 并输出多语言 xhtml:link。
- **复核**：`curl -sIL` 验证入口 ≤2 跳；校验 sitemap 的 lastmod 与 xhtml:link 覆盖率。

### P1-2 图片缺宽高与首屏 LCP 优先级标记（需代码核验）
- **现象**：首页 93 张 `<img>` 中 85 张缺 width/height；bolts-nuts 产品页 9 张中 7 张缺尺寸（含主图 bolts-nuts-2.webp）；5 页首屏主图均无 fetchpriority="high"；首页 `__next_f` 内联水合数据 122.6 KB（45 chunk）。
- **范围**：首页 `/en/`、`/en/products/bolts-nuts/` 及产品图卡组件（需代码核验 next/image 的 fill 与固定尺寸写法）。
- **改法**：主图与缩略图显式设置 width/height 或固定 aspect-ratio 防 CLS；首屏主图禁用 loading="lazy" 并开启 priority / fetchpriority="high"。
- **复核**：Lighthouse 移动端 LCP <2.5s、CLS <0.1；源码首屏主图可见 fetchpriority="high"。

### P1-3 非英语页 Schema 与 Open Graph 本地化漏洞
- **现象**：德语样本正文完整本地化（无英文兜底），但 FAQPage 缺 `inLanguage: "de"`，author.worksFor.url 为无语种根域，引用标题残留英文 "Fastener Standards"；除首页外其余 4 页均缺 og:locale。
- **范围**：`/de/industry/duplex-nails-buying-guide/`、bolts-nuts 产品页及全部 10 语种文章/产品 metadata。
- **改法**：向 FAQPage、author.url、worksFor.url 透传当前 locale；generateMetadata 补齐对应 og:locale。
- **复核**：抽检 `/de/`、`/es/`、`/fr/`、`/ar/` 各 1 页，inLanguage 与 og:locale 与 `<html lang>` 一致。

### P1-4 产品页规格表外链个人 GitHub Pages（需代码核验）
- **现象**：`/en/products/bolts-nuts/` 的 Specification sheet 外链至 `ipedmond9951-blip.github.io/fastener-spec-sheets/bolts-nuts.html`，分散权重并拉低 B2B 品牌权威感；同页仅 30 条内链（首页 286 条）。
- **范围**：该产品页及可能共用该外链模式的其余产品页（需代码核验全站 114 个产品页）。
- **改法**：规格表迁回主站 `www.tradego-fasteners.com` 子路径托管；产品页固定互链 2–3 篇高相关 industry 技术指南形成双向内链。
- **复核**：全局检索源码确认无 github.io 外链，核心产品页均双向互链 ≥2 篇行业文章。
- **⚠ 本地冲突提示**：该 github.io 是站内刻意铺设的站外可引用资产（见 `src/lib/specSheets.ts` 头注释与 `docs/OFFSITE-LINK-PIPELINE.md`），迁移前必须先核验其在线状态与站内等价内容，不得直接删链，详见执行单备注。

## P2：提升 GEO 摘取率与结构精简

### P2-1 首段定义式改造与产品标题点击率优化
- **现象**：`ibr-roofing-nails-installation-guide` 首段以宏观市场趋势起笔，未直给定义与长度/间距结论；bolts-nuts `<title>` 仅 45 字符且偏短；德语样本 FAQ 仅 3 条，缺施工选型与包装规格问答。
- **范围**：ibr-roofing-nails、de/duplex-nails、bolts-nuts（对照基线：全站 85 篇 FAQ <3 条、40 篇标准锚点 <3 个）。
- **改法**：首段改为"产品定义 + 标准号 + 选型结论"；FAQ 用买家原话，首句先给数字或结论；不新增价格展示前提下微调 `<title>` 强化规格与标准锚点。
- **复核**：跟踪 GSC 目标页 28 天 CTR（基线 0.69% / 均位 18.4）及 AI 搜索摘取表现。

### P2-2 首页 HTML 偏重与双商家实体冗余（需代码核验）
- **现象**：首页 `/en/` 输出 11 块 JSON-LD，Organization 与 LocalBusiness 描述完全重复（地址为山东寿光工厂）；全页 111 个 H3、286 条内链、约 6,846 词，含 3 个仅 8 秒的 VideoObject（PT8S）。
- **范围**：`/en/` 及各语种首页模板（需代码核验 VideoObject 富结果保留必要性）。
- **改法**：合并冗余实体描述，工厂地址归入 Organization.location；按需精简首页非核心产品网格 SSR 数据体积，保留已有 CTA 联系方式不变。
- **复核**：复抓首页确认 HTML 与 `__next_f` 体积下降，Schema 无重复实体描述。

## sitemap 语种分布对照（2026-12-22 实抓，总计 5,374 URL）

| 语种 | URL 数 |
|---|---|
| en | 662 |
| zh | 659 |
| es / fr / pt / ru / ja / de | 各 507 |
| ar | 506 |
| hi | 505 |

en/zh 多出约 155 个页面，需在本地路由表确认是否有意单语发布。

## Sources

1. https://www.tradego-fasteners.com/en/
2. https://www.tradego-fasteners.com/en/products/bolts-nuts/
3. https://www.tradego-fasteners.com/en/industry/threaded-rod-studding-guide/
4. https://www.tradego-fasteners.com/en/industry/ibr-roofing-nails-installation-guide/
5. https://www.tradego-fasteners.com/de/industry/duplex-nails-buying-guide/
6. https://www.tradego-fasteners.com/robots.txt 、 https://www.tradego-fasteners.com/sitemap.xml

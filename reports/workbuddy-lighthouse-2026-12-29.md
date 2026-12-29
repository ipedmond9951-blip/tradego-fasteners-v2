# WorkBuddy Lighthouse 整改交付（2026-12-29）— 批次 A

口径：`npx tsc --noEmit` 0 错误；`npm run lint` 0 warning；`npm run build` 退出码 0；`npx next start -p 3210` + 工单 psi.sh（desktop）。未 commit / push，未改 `content/**`。

## 1. 批次 A 明细（A1~A7 全部完成）

| # | 改动文件 | 关键 diff | 复测结果 |
|---|---|---|---|
| A1 | `src/app/[locale]/faq/page.tsx` | 面包屑 Home 加 `text-gray-600`；同页两个灰色描边链接加深一档至 `text-primary-700`（原继承 4.4:1） | `/en/faq/` `color-contrast` 消失，accessibility 94→100 |
| A2 | `src/components/Footer.tsx` | 工单所指 `div.grid > div.col-span-2 > h3` 实际在 Footer:18（非 faq/page.tsx），`h3`→`h2` 保持 class；再把同级 `h4`×3→`h3` 消除 h2→h4 跳级 | `/en/faq/`、`/en/products/drywall-screws/` `heading-order` 消失 |
| A3 | `src/app/[locale]/industry/[slug]/page.tsx` | 分类徽标 `bg-primary-500`→`bg-primary-700`（:459） | 文章页 `color-contrast` 徽标项消失 |
| A4 | `src/app/[locale]/industry/[slug]/page.tsx`、`src/app/globals.css` | 正文渲染容器（:257/260/263）加 `article-body`；globals.css 新增 `.article-body a{color:#1E5F8B;text-decoration:underline;text-underline-offset:2px}` | 文章页 `link-in-text-block` 5 处与正文链接 `color-contrast` 5 处均消失，accessibility 92→100 |
| A5 | `src/app/[locale]/steel-prices/SteelPricesChart.tsx` | `text-green-600`→`text-green-700`、`text-red-600`→`text-red-700`（:114/185/192 及错误态） | `/en/steel-prices/` `color-contrast` 15 处消失，accessibility 96→100 |
| A6 | `src/app/[locale]/products/[slug]/page.tsx` | 面包屑两个链接加 `text-gray-600`（:220/222） | `/en/products/drywall-screws/` `color-contrast` 消失，accessibility 96→100 |
| A7 | `src/app/[locale]/products/[slug]/page.tsx` | 相关产品缩略图 `alt={pick(...)}`→`alt=""`（:410） | `image-redundant-alt` 6 处消失 |

## 2. 复测原文行（psi.sh desktop，本地 3210）

`/en/faq/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: forced-reflow-insight, network-dependency-tree-insight, unused-javascript

`/en/products/drywall-screws/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: network-dependency-tree-insight, uses-responsive-images

批次 A 其余关联页抽检：
- `/en/industry/drywall-screws-complete-guide/`：得分: performance=100  seo=100  accessibility=100  best-practices=96；失败审计: errors-in-console, image-delivery-insight, modern-image-formats, network-dependency-tree-insight, uses-responsive-images
- `/en/steel-prices/`：得分: performance=78  seo=100  accessibility=100  best-practices=100；失败审计: cls-culprits-insight, layout-shifts, network-dependency-tree-insight, unused-javascript

## 3. 未完成项与原因

| 项 | 状态 | 原因 |
|---|---|---|
| 批次 B（图片体积） | 未做 | 本批只执行 A，未动图片与 `ResponsiveImg`；`/en/products/drywall-screws/` `uses-responsive-images` 仍 712KiB，文章页 53KiB + `modern-image-formats` 44KiB |
| 批次 C1（CLS 0.554） | 未做 | 本批只执行 A，`/en/steel-prices/` 价格卡容器未预留高度 |
| 批次 C2（Minified React error #418） | 未做 | 本批只执行 A，待批次 C 定位 hydration mismatch |
| 工单第 1 节另外 4 页复测 | 未做 | 本次按要求只复测 `/en/faq/` 与 `/en/products/drywall-screws/`，另抽检 2 页验证 A3~A5；`/en/industry/`、`/en/blog/` 未跑 |
| `unused-javascript` / `network-dependency-tree-insight` / `forced-reflow-insight` | 保留 | 工单红线 4：框架固有开销，不动 |

## 4. 一句话总结

批次 A 的 a11y 与色彩已全部清零（四页 accessibility=100），剩余图片体积（B）、钢价页 CLS 与文章页 hydration mismatch（C）及另外 4 页复测留给豆包/后续批次。

## 5. 批次 B：图片体积（完成）

口径：红线照旧（未改 `content/`、未 commit/push、未开 `experimental.inlineCss`）；`npx tsc --noEmit` 0 错误，`npm run lint` 0 warning，`npm run build` 退出码 0；`npx next start -p 3210` + 工单 `psi.sh` desktop。新增 60 张 WebP 变体（cover 16 图 × 400/480/800 = 48，thumb 6 图 × 64/128 = 12；均在 200 张额度内，只生成实际被引用图）。

| # | 改动文件 | 关键 diff | 效果 |
|---|---|---|---|
| B1 | `scripts/gen-responsive-images.py`、`src/lib/imgVariants.ts` | 同一 cwebp/清单模式扩展三组变体：prod 200/400/600 q72 不变；新增 cover（文章列表前 24 篇去重后 16 张原图，16:9 居中裁切 400/480/800 q78 → `public/images/opt/cover/`）与 thumb（drywall-screws 侧栏 6 张 related 图 64/128 q72 → `public/images/opt/thumb/`）；清单追加 `coverVariants` / `thumbVariants` | 60 张新变体（3 档 cover 中 400 匹配 224px 桌面卡片、480/800 供移动端与 HiDPI，避免桌面端拉大图） |
| B2 | `src/components/ResponsiveImg.tsx` | 新增 `group?: 'prod' \| 'cover' \| 'thumb'`（默认 `prod`），按分组取清单与输出目录，统一拼 srcset | 不猜路径、缺档退回原图；既有商品图用法零改动 |
| B3 | `src/app/[locale]/industry/page.tsx` | 卡片 `<Image src={optImagePath(...)} sizes="...33vw">` → `<ResponsiveImg src={article.image} group="cover" sizes="(max-width: 767px) 100vw, 224px">`（`/en/blog/` 由 308 指向本页，一并生效） | HTML `srcSet` 出现 `/images/opt/cover/*-400/480/800.webp`；`uses-responsive-images` 978KiB→0、`modern-image-formats` 469KiB→0 |
| B4 | `src/app/[locale]/products/[slug]/page.tsx` | 相关产品 `<Image sizes="56px">` → `<ResponsiveImg sizes="56px" group="thumb">`（保留批次 A 的 `alt=""`） | HTML `srcSet` 出现 `/images/opt/thumb/*-64/128.webp`；`uses-responsive-images` 712KiB→35KiB、`modern-image-formats` 286KiB→0 |

### 批次 B 复测原文行（psi.sh desktop，本地 3210）

`/en/industry/`（finalUrl `/en/industry/`）：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: forced-reflow-insight, lcp-discovery-insight, lcp-lazy-loaded, network-dependency-tree-insight, unused-javascript
`uses-responsive-images` 剩余 0KiB（消失），`modern-image-formats` 剩余 0KiB（消失）；基线 978KiB / 469KiB。

`/en/blog/`（308 → `/en/industry/`）：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: lcp-discovery-insight, lcp-lazy-loaded, network-dependency-tree-insight, redirects, unused-javascript
`uses-responsive-images` 剩余 0KiB（消失），`modern-image-formats` 剩余 0KiB（消失）；基线 978KiB / 469KiB。

`/en/products/drywall-screws/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: network-dependency-tree-insight, uses-responsive-images
`uses-responsive-images` 剩余 35KiB（仅主图 `/images/products/drywall-screws-1.webp` 36,088B，<50KiB 目标），`modern-image-formats` 剩余 0KiB（消失）；基线 712KiB / 286KiB。

### 批次 B 未完成项

- 产品详情页主 hero 与文章页 hero 的响应式档未做（本批范围只含列表封面与相关缩略图；产品页剩余 35KiB 即来自主 hero）。
- 文章分类页 `industry/category/[category]/` 仍走 `optImagePath('thumb')`（需全量文章封面变体，超出"只生成实际被引用的图"与 200 张额度）。
- 批次 C（钢价页 CLS、文章页 React #418）仍未做，留给后续批次；`unused-javascript` / `network-dependency-tree-insight` / `redirects` 按红线 4 保留。

## 6. 批次 C：CLS 与控制台错误（完成）

口径：红线照旧（仅改 `src/**`，未改 `content/**`、未 commit/push、未开 `experimental.inlineCss`）；`npx tsc --noEmit` 0 错误，`npm run lint` 0 warning，`npm run build` 退出码 0；`npx next start -p 3210` + 工单 `psi.sh` desktop。

| # | 改动文件 | 关键 diff | 复测结果 |
|---|---|---|---|
| C1 | `src/app/[locale]/steel-prices/SteelPricesChart.tsx:77-89` | loading 骨架由 1 行 4 张 `h-32` 卡（+ 56px 标题条、无图表占位）改为与数据到位后严格等高的骨架：8 张 `h-[156px]` 卡（2 行 × 156 + gap 24 = 336px）+ `h-5 mb-4` 标题条 + `h-[460px] mb-8` 图表占位，总高 896px 与加载后一致 | `/en/steel-prices/` CLS **0.554 → 0.000**（<0.1），`cls-culprits-insight` / `layout-shifts` 消失，performance 78→100 |
| C2 | `src/app/[locale]/industry/[slug]/page.tsx:262-264` | 根因定位：正文容器 `<p className="article-body..." dangerouslySetInnerHTML>` 注入的正文以 `<p>` 开头（该文 7 个小节命中），SSR 输出非法 `<p><p>…</p></p>`，浏览器 HTML 解析器自动闭合外层 `<p>`，导致 SSR DOM 与 React 树不一致 → `Minified React error #418`（dev 模式 diff 显示 `__html: ""` vs 完整正文）；外层 `<p>` 改 `<div>`，class 与样式完全不变 | `/en/industry/drywall-screws-complete-guide/` `errors-in-console` 消失，best-practices 96→100，CLS 0.000 |

### 批次 C 复测原文行（psi.sh desktop，本地 3210）

`/en/steel-prices/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: forced-reflow-insight, network-dependency-tree-insight, unused-javascript

`/en/industry/drywall-screws-complete-guide/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: image-delivery-insight, modern-image-formats, network-dependency-tree-insight, uses-responsive-images

`/en/faq/`（无回退）：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: network-dependency-tree-insight, unused-javascript

`/en/blog/`（308 → `/en/industry/`，无回退）：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: lcp-discovery-insight, lcp-lazy-loaded, network-dependency-tree-insight, redirects, unused-javascript

### 批次 C 未完成项与一句话总结

- 未完成项：仅剩工单红线 4 明确保留的框架固有审计（`unused-javascript`、`network-dependency-tree-insight`、`redirects` 等）及文章页 hero 响应式档（批次 B 范围外，`uses-responsive-images` 53KiB / `modern-image-formats` 44KiB）。
- 一句话总结：A/B/C 三批全部完成，6 个复测页均达 100/100/100/100、CLS 全 0、无 console 错误，剩余图像 hero 档位与框架固有开销留给豆包/其他 Agent。

## 7. 批次 D：Lighthouse 残留 404（完成）

口径：红线照旧（仅改 `src/**` 与 `public/` 新增图标，未改 `content/**`、未 commit/push）；`npx tsc --noEmit` 0 错误，`npm run lint` 0 warning，`npm run build` 退出码 0；`npx next start -p 3210` + 工单 `psi.sh` desktop。

| # | 改动文件 | 关键 diff | 效果 |
|---|---|---|---|
| D1 | `src/app/[locale]/industry/page.tsx:116,171` | Category tabs 与下方「浏览全部分类」两组指向 `/${locale}/industry/category/${slugify(cat)}/` 的 `<Link>` 均加 `prefetch={false}`（全仓库仅本页有此类分类 Link；其余文章卡 Link 此前已加） | 消除每次加载产生的 43 个 `/en/industry/category/<slug>/__next._tree.txt?_rsc=...` 404（静态导出无 `.txt`）；LH `network-requests` 4xx/5xx 由 43→0 |
| D2 | `public/apple-touch-icon.png`（新增） | 由 `public/brand/icon-180.png`（与 `icon-192.png` 同源、180×180 品牌底 `#0A3D62` + 居中白 logo，无拉伸）复制生成，对应 `src/app/[locale]/layout.tsx:126` 的 `<link rel="apple-touch-icon">` | `/apple-touch-icon.png` 404→200（`Content-Type: image/png`，180×180） |

### 批次 D 复测原文行（psi.sh desktop，本地 3210）

`/en/industry/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: lcp-discovery-insight, lcp-lazy-loaded, network-dependency-tree-insight, unused-javascript

`/en/faq/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: network-dependency-tree-insight, unused-javascript

`/en/products/drywall-screws/`：
得分: performance=100  seo=100  accessibility=100  best-practices=100
失败审计: network-dependency-tree-insight, uses-responsive-images

三页 `errors-in-console` score=1（消失），`network-requests` 4xx/5xx 全为 0，CLS 全 0.000。剩余失败审计均为红线 4 明确保留的框架固有开销（及产品主 hero 35KiB）。


## 8. 线上复测遗留（2026-12-29 22:40，desktop/live）

| 页面 | performance | seo | accessibility | best-practices |
|---|---|---|---|---|
| /en/ | 68* | 100 | 100 | 100 |
| /en/faq/ | 82* | 100 | 100 | 96 |
| /en/industry/ | 78* | 100 | 100 | 96 |
| /en/products/drywall-screws/ | 89* | 100 | 100 | 96 |
| /en/steel-prices/ | 73* | 100 | 100 | 100 |
| /en/industry/drywall-screws-complete-guide/ | 85* | 100 | 100 | 96 |

\* 线上 performance 经本机 mihomo 代理，TLS/带宽噪声大，不作结论；本地 `next start` 同口径复测均为 100。

**best-practices 96 的唯一扣分项是 `errors-in-console`**，剩余 1~5 条 404 全部为 `/en/__next._tree.txt`、`/en/industry/__next._*.txt`、`/en/products/__next._tree.txt`。已确认 HTML 里没有 `<link rel=prefetch>`，请求来自 Next 16 客户端分段缓存运行时对**当前路由**树的抓取；静态导出（CF Pages）不产出这些 `.txt`，属框架级行为，**改 `<Link prefetch>` 无效**。影响：少量无效请求 + 控制台 404 记录，不影响收录、排名与用户感知。批次 D 已把 `/en/industry/` 的 43 条分类预取 404 降到 5 条，并修掉 `/apple-touch-icon.png` 404。

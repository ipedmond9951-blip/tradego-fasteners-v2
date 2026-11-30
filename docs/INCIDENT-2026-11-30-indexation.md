# 索引事故复盘：GSC「被 noindex 排除 / 被 robots.txt 屏蔽」（2026-11-30）

## 1. 现象

2026-11-30 早上（北京时间 07:04–07:21）GSC 连发 7 封「新原因导致网页无法被编入索引」：

- `https://www.tradego-fasteners.com/` 与 `https://www.tradego-fasteners.com/ja/` 两个属性：被 `noindex` 标记排除
- `tradego-fasteners.com` 属性：已被 `robots.txt` 屏蔽、被 `noindex` 标记排除
- 同一批还有 `kk-electric.com` 的 4xx 报告（另一个站，按老板指示不处理）

## 2. 实测核对（先证伪再动手）

| 假设 | 实测 | 结论 |
|---|---|---|
| robots.txt 挡了页面 | 线上 robots 只 Disallow `/api/`、`/admin/`，其余 19 个 AI 爬虫全 Allow | 不成立 |
| sitemap 里有 noindex 页 | 线上 sitemap 4687 条，逐条抓取：noindex 0 条、搜索页 0 条 | 当天不成立 |
| 页面本身被 noindex | 抽 `/ar/industry/hex-nuts-selection-guide/`：5333 个阿拉伯字符正文，却是 `noindex, follow` | **成立** |

进一步量化：全部 9 个本地语 × 281 篇文章 = 2529 个组合，**185 个被摘索引**，其中 **174 个本地语正文 ≥800 字符**（最长 5900+），字符量 <400 的"真空白"是 **0** 个。也就是判定的方向没错，阈值错了。

## 3. 三层根因

### 根因 1：本地语 noindex 判定只看"逐节长度占比"

`src/lib/articles.ts` 的 `isThinForLocale` 用"每节本地语长度 ≥ 英文 50% 的小节占比 <20%"判定近空白。英文按字符计长，同一段译文天然更短（中文约 1/2、阿拉伯语约 0.65），于是**整篇完整的压缩译文被判成一句话摘要**，页面摘索引、同时从 sitemap 剔除。

### 根因 2：两份 sitemap 互相打脸（真正让 GSC 认定"站点地图里的网页 noindex"的原因）

- 应用侧：`src/app/sitemap.xml/route.ts`，认 noindex（薄页不进 sitemap）
- 构建侧：`postbuild: next-sitemap` 又生成 `public/sitemap.xml` + `public/robots.txt`，**按 `.next` 路由表盲扫**，不认 noindex，把 `/xx/search/`、`product-upload`、被摘索引的薄页全塞进去；超过 5000 条还会切出 `sitemap-1.xml`
- 静态文件与路由同名时谁生效取决于部署形态，两边内容长期不一致 → 上一版 sitemap 里有 noindex URL，Google 抓完页面发现 noindex，就报"站点地图中的网页无法被编入索引"

### 根因 3：带点号的未知路径被渲染成 200 首页（软 404）

`proxy.ts` 的 matcher 放过所有带点号路径（为了放行图片/robots/sitemap），`[locale]` 路由又没有关掉动态兜底，于是 `/sitemap-1.xml` 这种路径被当成 locale 渲染成 200 首页，`<html lang="sitemap-1.xml">`。既是软 404，也让 next-sitemap 切出来的第二段 sitemap 变成"看似存在、其实是首页"。

## 4. 本次改动

| 改动 | 文件 | 作用 |
|---|---|---|
| noindex 判定加绝对量兜底 | `src/lib/articles.ts` | 占比 <20% **且**本地语正文 <800 字符才算近空白；185 → 11 个 |
| 删除 next-sitemap 构建步骤 | `package.json` | sitemap 只留应用路由一个来源 |
| 清理静态冲突产物 | `public/sitemap.xml`、`public/sitemap-1.xml`、`public/robots.txt`（并从 `.gitignore` 兜住） | 不再与 `src/app/sitemap.xml|robots.ts` 打架 |
| 关掉 locale 动态兜底 | `src/app/[locale]/layout.tsx`（`dynamicParams = false`） | 未知路径/带点号路径落真 404，不再 200 首页 |
| 新增一致性门禁 | `scripts/check-sitemap-indexability.sh`，接入 `deploy-preflight.sh` 第 4 步 | 见下 |

## 5. 门禁断言（防复发）

`check-sitemap-indexability.sh` 在每次 push 前的本地体检里跑，失败即中止 push：

1. **单一来源**：`package.json` 不允许出现 `postbuild`；`public/` 下不允许出现同名 sitemap/robots 文件
2. **产物新鲜**：`.next/server/app/sitemap.xml.body` 必须晚于 `.next/BUILD_ID`（`force-static` 路由在增量构建里会复用旧产物，本地校验容易自欺）
3. **内容干净**：sitemap 里不允许出现 `/search/`、`product-upload`、`/api/`、`/admin/`
4. **判定不过火**：本地语近空白组合数必须 ≤60（当前实现下是 11）

## 6. 可迁移的教训

1. **同源产物只能有一个生成者。** route 与 postbuild 生成器同时写同一个 URL，迟早分叉，而且分叉时没有任何告警。
2. **"机器判定"的改动必须配可执行对账。** noindex / sitemap 过滤 / 索引策略这类改动，人眼看不见影响，只有断言能拦住。改完要同时验两个方向：被摘的页确实该摘、被放回的页确实有正文。
3. **动态路由默认要关兜底。** `dynamicParams=false` 是廉价的一行，省掉一整片软 404 和抓取预算。
4. **本地构建不等于远端构建。** `force-static` 产物会复用，任何 sitemap/静态产物校验前先确认时间戳，必要时 `rm -rf .next` 重建。
5. **结论先实测再写。** 上一轮把"产品页缺 Product schema"当成缺陷，实际是 11-26 有意移除（页面不显示价格，硬塞 offers 会被 GSC 判缺 price）。这类判断以后一律先读代码注释与提交历史。
6. **GSC 告警有滞后。** 这批修复上线后，Google 需要重新抓取页面与 sitemap 才会消警，正常 1–3 周；期间不要因为"还在报"而重复改判定。

## 7. 上线后验收清单

- `curl -s https://www.tradego-fasteners.com/sitemap.xml | grep -c '<loc>'` ≥ 4600，且不含 `/search/`
- `curl -o /dev/null -w '%{http_code}' https://www.tradego-fasteners.com/sitemap-1.xml` → **404**
- `curl https://www.tradego-fasteners.com/ar/industry/hex-nuts-selection-guide/ | grep robots` → `index, follow`
- `curl https://www.tradego-fasteners.com/robots.txt` → 含 19 个 AI 爬虫段、无 `/search/`
- GSC「网页索引编制」报告：被 noindex 排除的 URL 数在 1–3 周内回落

# 解冻后线上验收清单（2026-12-22 批次）

本清单仅供 2026-12-24 00:00 解冻后执行。本批不请求生产站点，也不触发写接口。线上命令均为只读 GET/HEAD；用实际发布 build-id 或查询参数作缓存区分，并保存响应头与响应正文片段。

## 1. 双斜杠 308

逐项确认多余斜杠返回 308，`Location` 收敛到单斜杠、保留 locale 和路径，最终页返回 200：

```bash
curl -sS -D - -o /dev/null 'https://www.tradego-fasteners.com/en//products/ibr-nails/'
curl -sS -D - -o /dev/null 'https://www.tradego-fasteners.com/zh//industry/ibr-roofing-nails-installation-guide/'
```

通过条件：首个响应为 308；`Location` 是规范的 `/{locale}/.../`；规范地址不再重定向到其他语种或根路径。

## 2. 五个代表页：渲染 DOM、Schema 和 JSON-LD

| 页面 | URL |
|---|---|
| 英文首页 | `/en/` |
| 英文 IBR 产品 | `/en/products/ibr-nails/` |
| 中文 IBR 产品 | `/zh/products/ibr-nails/` |
| 英文 IBR 安装指南 | `/en/industry/ibr-roofing-nails-installation-guide/` |
| 英文锚栓指南 | `/en/industry/anchor-bolts-foundation-guide/` |

每个页面执行：

```bash
curl -sS 'https://www.tradego-fasteners.com/en/products/ibr-nails/?v=<BUILD_ID>' -o /tmp/tradego-en-ibr-product.html
rg -o '<title>[^<]*|<h1[^>]*>.*</h1>|application/ld\+json|rel="canonical"[^>]*' /tmp/tradego-en-ibr-product.html
```

将 URL 中 locale/path 换成表格每一行；对响应保存的 DOM 与 JSON-LD 核对：页面可见标题与 JSON-LD `name`/`headline` 一致；产品页规格、标准、材质、表面处理来自对应产品事实源；FAQPage 问答与页面可见 FAQ 一致；Article 的 headline、image、canonical 与页面对应；BreadcrumbList 顺序与实际路径一致。确认每页只输出预期 schema 类型，不出现空字段或重复实体。

本地静态辅助检查：

```bash
python3 scripts/check-article-schema.sh
python3 scripts/check-site-urls.py
```

## 3. 27 条跨语种 canonical

对 `scripts/check-site-urls.py` 实际列出的 27 条既有告警逐条建记录；不要只抽样。每条记录源 URL、目标语种 URL、渲染出的 canonical、HTTP 状态和判定。只读请求示例：

```bash
curl -sS 'https://www.tradego-fasteners.com/en/industry/<slug>/?v=<BUILD_ID>' \
  | rg -o '<link[^>]+rel="canonical"[^>]*>'
```

核对 canonical 与当前页面内容语种一致，目标地址有对应 locale 前缀、尾斜杠并返回 200；hreflang/canonical 成对指向存在页面。遇到英文 canonical 指向非英语页时，记录为告警并回到 SEO 配置复核，不用重定向掩盖。

## 4. 渲染 alt、404、robots 与 sitemap

- **图片 alt**：从五个代表页的 HTML 检查 `<img>` 的实际 `alt` 值，确认与图片内容/本地语种相符且非空。命令：`rg -o '<img[^>]*>' /tmp/tradego-*.html`。
- **真实 404**：对一个不存在的文章 slug 与产品 slug 分别请求，预期 HTTP 404；检查页面没有 200 soft-404：

  ```bash
  curl -sS -o /dev/null -w '%{http_code}\n' 'https://www.tradego-fasteners.com/en/industry/batch6-acceptance-nonexistent-20261222/'
  curl -sS -o /dev/null -w '%{http_code}\n' 'https://www.tradego-fasteners.com/en/products/batch6-acceptance-nonexistent-20261222/'
  ```

- **robots**：只读抓取 `https://www.tradego-fasteners.com/robots.txt`，核对允许/禁止路径与 sitemap 地址；再请求 robots 声明的 sitemap index。
- **sitemap**：只读抓取 `https://www.tradego-fasteners.com/sitemap.xml`，核对 XML 可解析、所有 `<loc>` 是规范 HTTPS URL、含 locale 前缀与尾斜杠；抽查已发布页面可返回 200，`indexable:false` 文章不得进入 sitemap。
- **本地辅助**：`python3 scripts/check-site-urls.py`；核对 sitemap 生成逻辑可用 `rg -n 'sitemap|indexable|canonical' src/app/sitemap.xml/route.ts src/lib/articles.ts`。

验收记录至少保存：执行时间、build-id、URL、状态码、`Location`/canonical、检查结论。发现内容未更新时加 `?v=<BUILD_ID>` 重取并比对正文内容，不能仅以 HTTP 200 判定通过。

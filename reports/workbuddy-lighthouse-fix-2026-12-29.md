# WorkBuddy 工单：TradeGo 全站 Lighthouse 遗留问题整改（2026-12-29）

仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`（Next.js 16 + Cloudflare Pages 静态托管）
派单人：豆包。执行人：WorkBuddy CLI（headless）。

---

## 0. 红线（违反即作废）

1. **只改 `src/**`、`scripts/**`、`public/images/**`（新增衍生图）**。禁止改 `content/**`（其他 Agent 正在写文章）、禁止改 `package.json` 依赖与 browserslist、禁止改 `next.config.ts` 的 `images.unoptimized` / `trailingSlash`、**禁止开启 `experimental.inlineCss`**（会让 CSS 在 HTML 重复三份）。
2. **禁止 `git add` / `git commit` / `git push` / 任何发布动作**（发布只走 `scripts/cf-deploy.sh`，由豆包执行）。工作区里有别人的未提交文章，碰了就撞车。
3. **禁止删功能换分数**：根路径 308 语种路由、面包屑、埋点、JSON-LD 一律保留。
4. 不追求 100 分：`unused-javascript`、`network-dependency-tree-insight`、`legacy-javascript*` 属框架固有开销，**不要动**。
5. 视觉只允许"加深一档"这类最小改动，不得改版式、字号、栅格、文案。

## 1. 验收命令（每条都必须跑过并把结果贴进交付说明）

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
npx tsc --noEmit          # 必须 0 错误
npm run lint              # 必须 0 warning（max-warnings 0）
npm run build             # 必须退出码 0
npx next start -p 3210 &  # 复测用，测完 kill
PSI="/Users/zhangming/Library/Application Support/Doubao/Profile 1/.doubao/agent_mode/workspace/.user_skills/lighthouse-psi-playbook/scripts/psi.sh"
OUT=/tmp/wb-lh bash "$PSI" "http://localhost:3210/en/faq/" desktop
```

复测页（6 个，全部 desktop）：`/en/faq/`、`/en/industry/`、`/en/blog/`、`/en/products/drywall-screws/`、`/en/industry/drywall-screws-complete-guide/`、`/en/steel-prices/`。

目标：`accessibility` 与 `best-practices` 达到 100；`uses-responsive-images` / `modern-image-formats` 报告字节降到 <50KiB 或消失。

---

## 2. 批次 A：a11y 与色彩（确定性改动，先做这批）

| # | 页面/审计 | 位置 | 现状 | 要改成 |
|---|---|---|---|---|
| A1 | `/en/faq/` `color-contrast` | `src/app/[locale]/faq/page.tsx` 面包屑 `<a className="hover:text-primary-700">` | 无基础色，继承浅灰 | 加 `text-gray-600`（白底 7.6:1） |
| A2 | `/en/faq/` `heading-order` | 同文件，`div.grid > div.col-span-2 > h3` | h1 直接跳 h3 | 该卡片标题改 `h2`（保持同样 class） |
| A3 | 文章页 `color-contrast` | `src/app/[locale]/industry/[slug]/page.tsx:459` `<span className="inline-block bg-primary-500 text-white text-xs ...">` | primary-500 白字 12px 仅 3.1:1 | `bg-primary-500` → `bg-primary-700` |
| A4 | 文章页 `link-in-text-block` | 同文件正文渲染容器（FAQ 段落里 `<a>` 只有颜色） | 正文链接无下划线 | 给正文容器加一条可复用样式：`.article-body a{text-decoration:underline;text-underline-offset:2px}`（写进 `src/app/globals.css` 或该容器的 className），**不要逐个改 content** |
| A5 | `/en/steel-prices/` `color-contrast` | `src/app/[locale]/steel-prices/SteelPricesChart.tsx:114,185,192` `text-green-600`/`text-red-600` | 白底 3.0~4.0:1 | → `text-green-700` / `text-red-700`（若红仍不足用 `red-800`） |
| A6 | `/en/products/drywall-screws/` `color-contrast` | 详情页面包屑 `a.hover:text-primary-700` | 无基础色 | 同 A1，加 `text-gray-600` |
| A7 | `/en/products/drywall-screws/` `image-redundant-alt` | 相关产品列表 `ul.space-y-3 > li > img`，alt 与同行文本同名 | alt 冗余 | alt 置空 `alt=""`（该行已有产品名文本） |

## 3. 批次 B：图片体积（收益最大，用量最大的浪费源）

问题实测（本地 desktop）：

- `/en/industry/` 与 `/en/blog/` 的卡片封面：每张 258KB 原图、渲染约 300px 宽，浪费 **978KiB**；`modern-image-formats` 另报 469KiB（图非 WebP）。
- `/en/products/drywall-screws/` 相关产品缩略图：显示 56×56，实际拉 180KB 原图，浪费 **712KiB**。
- 文章 hero：1200×675 原图 85KB，`uses-responsive-images` 53KiB + `modern-image-formats` 44KiB。

做法（按此顺序，不要发明新框架）：

1. 先读 `scripts/gen-responsive-images.py`，看它现有的变体生成与清单机制（`public/images/opt/prod/` + `src/lib/imgVariants.ts` + `src/components/ResponsiveImg.tsx`）。
2. 按同一模式扩展到：文章/博客封面目录（`public/images/articles/`、`public/images/blog/` 或实际引用路径，自己 grep 确认）与相关产品缩略图。产两档即可：封面 `480`、`800`（WebP，质量 78~82）；缩略图 `64`、`128`。
3. 页面改动：列表卡用 `ResponsiveImg` + 正确 `sizes`（三列布局 ≈ `(min-width:1024px) 30vw, 46vw`）；缩略图 `sizes="56px"`；文章 hero 按 800/1200 两档 + `fetchpriority="high"`。
4. 只生成实际被引用的图，别把 533 张 jpg/png 全量转一遍；总量控制在 200 张变体内。
5. 生成后必须核对：新图字节数、页面 HTML 里 `srcset` 是否真的出现、Lighthouse `uses-responsive-images` 字节是否下降。

## 4. 批次 C：CLS 与控制台错误（较难，最后做，允许只给结论）

| # | 页面/审计 | 线索 | 要求 |
|---|---|---|---|
| C1 | `/en/steel-prices/` `layout-shifts` score **0.55** | 移位元素是 `div.max-w-7xl > div.grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4` 价格卡区 | 容器预留高度（`min-h-[...]` 或骨架占位），数据到位前不塌陷；改完复测 CLS < 0.1 |
| C2 | 文章页 `errors-in-console`：`Minified React error #418`（hydration mismatch） | 只出现在 `/en/industry/drywall-screws-complete-guide/` | 定位到底是哪段 SSR/CSR 不一致（常见：日期、`Math.random`、`window` 分支、locale 回退）；能修就修，修不了就在交付说明里写清"哪一行、为什么、建议谁修"，**不要瞎改** |

## 5. 交付格式（写进 `reports/workbuddy-lighthouse-2026-12-29.md`）

1. 批次 A/B/C 每项：改了什么文件、关键 diff 一行说明、复测结果。
2. 6 个复测页的 `得分: performance=.. seo=.. accessibility=.. best-practices=..` 原文行 + `失败审计:` 行。
3. 未完成项与原因（尤其是 C2）。
4. 一句话总结：还有哪些问题留给豆包/其他 Agent。

不要写大段过程叙述，按表格给结论即可。

> 通用规则与验证不属于本项目：见 `~/AgentOps/rules/` 与 `~/AgentOps/maps/tradego.md`。
> 浏览器（看线上页面、验收部署、登录态操作）默认 ego lite，见 `~/AgentOps/rules/27-browser.md`。
> 跨会话任务状态先查共享看板：`~/AgentOps/bin/board check <主题>` → FREE/BUSY；BUSY 先并入不重开，规则 `~/AgentOps/rules/01-session-board.md`。
> 本文件只写 TradeGo 特有知识，不复制通用条款。

# TradeGo外贸独立站 - 项目知识

> 本文件是Claude Code/OpenClaw理解TradeGo项目的核心入口。
> 等同于文章说的"新人onboarding文档"。

---

## 项目概述

- **名称**：TradeGo Fasteners外贸独立站
- **技术栈**：Next.js 16 + React 18 + TailwindCSS + TypeScript
- **托管**：Vercel（生产环境 www.tradego-fasteners.com）
- **类型**：B2B外贸展示站，主攻津巴布韦/非洲市场
- **核心功能**：产品展示、SEO优化、多语言(i18n)、GEO智能识别

---

## 项目结构

```
tradego-fasteners-v2/
├── src/
│   ├── app/                    # Next.js App Router页面
│   │   ├── [locale]/          # i18n路由（en, es, fr, pt）
│   │   ├── products/          # 产品详情页
│   │   ├── categories/        # 分类页
│   │   └── page.tsx           # 首页
│   ├── components/            # React组件
│   ├── lib/                   # 工具函数
│   ├── i18n/                 # 国际化配置
│   └── contexts/             # React上下文
├── scripts/                   # 自动化脚本
│   ├── auto-seo-v2.sh        # SEO自动化（主用）
│   ├── gen-*.js              # 内容生成
│   └── seo-image-optimize.sh # 图片优化
├── public/
│   └── images/               # 产品图片
└── .next/                    # 构建输出（勿动）
```

---

## 编码规范

### Next.js 16 关键规则

```javascript
// ✅ 正确：使用next/link
import Link from 'next/link'

// ✅ 正确：App Router的metadata API
export const metadata = {
  title: 'xxx',
  description: 'xxx'
}

// ❌ 错误：next.config.js的trailingSlash配置
// Vercel部署时不要加trailing slash，会导致重定向循环
```

### 站内 URL 规范（2026-12-10 修订，硬规则）

> 上面那条"不要加 trailing slash"是 2026 年初的旧结论，**已经作废**。
> 现行事实：`next.config.ts` 里 `trailingSlash: true` 已长期生效，线上**规范形态就是带尾斜杠**，
> `https://www.tradego-fasteners.com/xxx`（无斜杠）会 308 跳到 `.../xxx/`。
> 语种形态：英语是 `/en/...`（不是根），十语种都是 `/{locale}/...`。

拼站内绝对 URL（JSON-LD、canonical、hreflang、og:url、面包屑、SearchAction）时：

```ts
// ✅ 唯一正确写法：先定语种根，再逐段带尾斜杠
const base = `${siteUrl}/${locale}/`
url: `${base}products/`, `${base}industry/`, `${base}#about`

// ❌ 错误 1：先给前缀加尾斜杠、再拼 /xxx  → 产出 /hi//products（双斜杠）
const localePrefix = locale === 'en' ? '' : `/${locale}/`
url: `${baseUrl}${localePrefix}/products`

// ❌ 错误 2：英语语种当空前缀 → 产出 /products（缺 /en/、缺尾斜杠，落 307/308）
// ❌ 错误 3：调用方已带 /{locale}/，组件又补一次 → 产出 /en//en/documents/
// ❌ 错误 4：根级非语种路径（/terms/、/privacy/）→ 307 多一跳，应写 /{locale}/terms/
```

**闸门**：`scripts/check-site-urls.py` 已挂进 `scripts/deploy-preflight.sh`（第 5 项），
直接扫 `.next/server/app/**/*.html` 的渲染结果，检查双斜杠 / 缺尾斜杠 / 裸域 / 重复语种前缀 /
首段非法，任何一条命中就拦住 push。改完先本地 `npm run build`，再跑
`python3 scripts/check-site-urls.py` 看一眼是零。

### 样式规范

- 使用TailwindCSS，不要写裸CSS
- 响应式设计：mobile-first
- E-E-A-T图片：真实工厂照片 > AI生成图

### 图片规范

- 放到`public/images/`目录
- 引用路径：`/images/xxx.jpg`
- 图片优化：>100KB需压缩，<100KB才是好的

---

## 部署流程（⚠️ 关键！）

### 标准部署
```bash
npm run build
npx vercel --prod
```

### 依赖变更后部署（必须加--force！）
```bash
npm run build
npx vercel --prod --force   # ← 每次依赖变更后必须加！
```

**为什么？** Vercel会缓存node_modules，依赖变更后不强制重建会导致网站异常（内容消失/白屏）。

**验证部署成功的标志**：
- 构建日志中有`"Detected Next.js version: 16.2.3"`
- 运行`npx vercel logs www.tradego-fasteners.com`检查无报错

### 回退流程
```bash
# 查看可用版本
git log --oneline -10

# 回退到指定版本
git reset --hard <commit>
npx vercel --prod --force
```

---

## 测试策略

```bash
# lint检查（必需）
npm run lint

# 构建测试（部署前必须跑）
npm run build
```

---

## 🔴 最常踩的坑（必读！）

### 1. Vercel部署后内容消失
**表现**：用户报告网站打不开/白屏/内容消失
**根因**：依赖变更后直接`vercel --prod`没有`--force`，Vercel用了旧缓存
**解决**：必须加`--force`，见上方部署流程

### 2. Next.js 16 breaking changes
**表现**：代码按旧写法报错
**规则**：先读`node_modules/next/dist/docs/`再看文档写代码
**关键点**：App Router优先，Page Router是旧写法

### 3. SEO图片质量差
**表现**：Google排名低，Core Web Vitals差
**根因**：使用了AI生成图或小于100KB的图片
**规则**：产品图必须>100KB，工厂照片优先

### 4. Git push忘记部署
**规则**：改完即push，不要忘记`git commit`
**自动化**：已配置CI/CD，但每次代码变更后要检查部署状态

### 5. 多语言路由配置错误
**位置**：`src/i18n/`目录
**规则**：新增语言需要在`i18n.ts`和`dictionaries/`同时配置

### 6. JSON-LD 里手拼站内 URL（2026-12-10，代价：1,938 条 GSC 重定向）
**表现**：GSC「网页会自动重定向」桶长期清不掉，点了"验证修复"过几天又失败
**根因**：组件里先算 `localePrefix` 再拼路径，前缀带尾斜杠就出 `//`，英语当空前缀就出 `/products`；
包屑组件与调用方各补一次 locale 就出 `/en//en/`。**页面本身没问题，是结构化数据在自造 URL 变体。**
**规则**：见上文「站内 URL 规范」，一律 `${siteUrl}/${locale}/` 打底 + 每段尾斜杠
**闸门**：`scripts/check-site-urls.py`（已挂 preflight 第 5 项）。历史上没这道闸，靠人眼看 JSON-LD 抓不住。

### 7. 把 GSC「已抓取-尚未编入索引」当 bug 修
**表现**：想尽办法"修复"，几周后数字没动，误判成站点坏了
**事实**：那是 Google 的索引取舍，不是可修的缺陷。判据看三条：①页面能内链到达（无孤儿）
②正文是该语种真实译文（不是英文兜底）③canonical/hreflang 齐全。三条都满足就到此为止，
能动的只有"补厚薄稿"和"收缩语种覆盖"，属于策略决策，不要当成技术 bug 反复折腾。
**对照数据（2026-12-10）**：未编入索引 5,400 / 已编入 3,930；hi 语种 264 篇全部有内链、孤儿 0；
fr/es/de/hi 样本 1,700–2,600 词完整译文；仅 ja 样本 244–305 词（约英文版 22%）是真薄稿。

---

## SEO工作流

### 日常SEO（每日/每周）
```bash
./scripts/auto-seo-v2.sh    # 主自动化脚本
./scripts/check-rankings.sh # 排名检查
```

### SEO审计（发现问题后）
1. 运行`./scripts/auto-seo-v2.sh --dry-run`预览
2. 检查`SEO-AUDIT-YYYY-MM-DD.md`报告
3. 人工确认后去掉`--dry-run`执行

---

## 常用命令速查

| 命令 | 用途 |
|------|------|
| `npm run dev` | 本地开发 |
| `npm run build` | 构建 |
| `npm run lint` | 检查 |
| `npx vercel --prod --force` | 生产部署（依赖变更后） |
| `npx vercel logs www.tradego-fasteners.com` | 查看部署日志 |
| `./scripts/auto-seo-v2.sh` | SEO自动化 |

---

## 项目联系人

- **负责人**：总裁（WhatsApp: +8615963409951）
- **Agent**：创业掌舵人·战略总监（OpenClaw）

---

*最后更新：2026-04-29*
*来源：4次Hero迭代教训 + Vercel部署失败经验*

## 双模型会诊工作流（2026-12-28 Edmond 立规）

遇到技术 / SEO / 策略类问题，先问 Gemini 与 ChatGPT，再动手；两边意见不一致时**以 Gemini 为主**。

- 入口：`bash scripts/seo-ai-router-call.sh <gemini|chatgpt|grok> <prompt_file> [timeout]`（ego lite 登录态，Gemini 账号 ipedmond9951@gmail.com）
- 提问要**短、平、直**：600–900 字符、纯文本、一问一答式。长表格式 brief 会让 Gemini 回显提问或直接拒答（2026-12-28 实测三次）。
- 抓取已修：`scripts/ego-ai-router.js` 现在按「整段提问」做锚点、并跳过提问回显节点；之前会把提问当回复返回。
- 会话不复用就用固定一条（2026-12-28 修）：每个 AI 固定一条会话，问完把地址记进 `~/.cache/tg-ai-router/threads.json`，下一轮直接进那条继续问，不再每问一次就在 Gemini / ChatGPT 侧新建一条会话。
  - 关掉复用（每问新会话）：`AI_ROUTER_THREAD=off`；轮换上限：`AI_ROUTER_THREAD_MAX=30`（默认，同一条用到 30 次换新）；手动重置：`rm ~/.cache/tg-ai-router/threads.json`。
  - 会话地址拿不到（比如只停在 `/app`、`/c`）时本轮不记录，避免下轮"复用"其实跳到新建页。
  - 记下的会话在 AI 侧被删掉时：脚本打开会落到首页/新会话，路由检测到地址里的 id 不再匹配就打印 `[[EGO_THREAD_INVALID]]`，`ego-ai-router-call.sh` 随即清空该 AI 的记录、本轮另开一条，不会一直撞墙上（`scripts/ego-ai-router.js` + `-call.sh`）。
  - ChatGPT 首页的输入框是 `div.ProseMirror`（没有 `#prompt-textarea`），发送按钮的 `aria-disabled` 常是旧状态却仍能用 Enter 提交，所以 `aria-disabled=true` 只告警不中止，真发没发以"输入框是否被清空"为准；输入超过 3000 字符才直接报错。
  - 清掉测试留下的会话（标题就是首句，按标题正则整条匹配）：
    - `bash scripts/ego-ai-thread-purge.sh gemini '^(确认收到|确认指令|简洁确认|简短确认|收到|好)$'`
    - `bash scripts/ego-ai-thread-purge.sh chatgpt '^(OK|收到|回复收到)$'`
    - 加 `DRY=1` 只看命中不删；脚本按"同类条数下降"判定成功，不依赖列表总条数（列表会异步补加载，总数不变）。
- 落地顺序按 Gemini 口径：先做索引收敛与去重（`content/index-policy.json` + `scripts/build-index-policy.py`），再优化标题。
- 回滚：删掉 `content/index-policy.json` 即恢复全量索引；单页加白写 `content/index-policy-keep.json`。

## 内耗合并字段：canonicalTo（2026-12-28）

同一意图被多个 URL 分流时，用 `content/articles/<slug>.json` 的 `canonicalTo: "<主承接页 slug>"`：
- 页面不跳转、内容仍可访问、对外还能引用；canonical 指到主承接页；
- 自动退出 sitemap/hreflang（`isIndexableForLocale` 返回 false），并**不输出 noindex**（noindex 会压掉 canonical 的合并信号）；
- 要真删页用 `redirectTo`（301）；只想知道谁在分流用 `scripts/gsc-*.mjs` 拉 query×page。

北极星基线：`node scripts/seo-baseline.mjs`（读 scripts/serp-watchlist.json，写 data/seo-baseline-<北京日期>.json）。

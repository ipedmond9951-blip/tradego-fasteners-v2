---
name: seo-ai-pipeline
description: TradeGo 站点 SEO/GEO 文章生产流水线的真实运行手册 — 四步管线、GEO 摘取骨架、Google 官方口径与 GSC 动作、通道降级、内容契约闸门、配图、占位/404 治理、部署验证。改任何文章 JSON 时自动先跑校验闸门。
---

# SEO AI Pipeline（TradeGo-fasteners-v2）

## Keywords
SEO 文章, 站内文章, 文章, 文章流水线, seo-ai-pipeline, 写文章, 改文章, 改稿, 改写, 大纲, 审计, 内容校验, 内容契约, 检查文章质量, 文章质量, 本地化, 标题, 描述, 元描述, 翻译, 补译, 多语言, 十种语言, 配图, 首图, 占位文案, 占位, Content coming soon, 软404, 英文夹带, 部署验证, GEO, AI 搜索, AI 引用, 被引用, Perplexity, 摘取结构, 结构化数据, FAQ 富结果, hreflang, canonical, sitemap, 未索引, GSC, Search Console, CWV, 首段, 实体密度, 内链本地化

## 触发条件
- 要新增 / 重写 / 补译站内文章（content/articles/*.json）
- 文章配图缺失、重复、404
- 线上出现占位文案、"Not Found" 软 404、旧内容

## 自动执行：内容契约闸门（无需用户开口）

**规则**：本会话只要碰了 `content/articles/*.json`（新写、改写、改标题/描述/元描述、补译、批量修），就先跑闸门，再动内容；改完再跑一次。用户不提、也不催，照样跑。

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
python3 scripts/content_gate.py --brief            # 开工看底数（npm run content:gate:brief）
python3 scripts/content_gate.py --slug <slug>      # 一篇改完就查（有 BLOCK 退出 1）
python3 scripts/content_gate.py                    # 全量 + 新增 BLOCK 判定
python3 scripts/content_gate.py --fix              # 先跑 meta/extract/date/image 安全修复再体检
```

**看到 BLOCK 怎么办**：先看 `fix_content_contract.py {meta|extract|zh-strip|date|image} --dry-run` 命中什么，能自动修的 `--apply`；剩下要手写的，按 `docs/content-contract-backlog.md` 取 slug 与 section-id 补正文。修不动（缺素材/缺事实）就如实说，别交"看着干净"的稿。

**一批改完收口基线**：`python3 scripts/content_contract.py --write-baseline content/contract-baseline.json`，再 `content_gate.py` 确认"新增 BLOCK 0 篇"。基线不收口，下一次正常改动也会被 pre-commit 拦。

**三层兜底**：会话内靠本节规则主动跑 → commit 时 `.githooks/pre-commit` 拦新增 BLOCK → 每日 08:35 launchd（`com.agentops.content-contract`）跑全量并落报告 `~/AgentOps/reports/content/<日期>.txt`。

判定口径（哪些算 BLOCK、哪些算 WARN、误报怎么认）见仓库 `docs/CONTENT-CONTRACT.md`。

## 入口与四步

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
bash scripts/seo-pipeline-preflight.sh                 # 预检：通道可用性
bash scripts/seo-ai-pipeline.sh <slug> <主题/关键词>    # STEP1-4 全流程
```

四步：大纲 → 正文 → 审计（门槛 ≥60 分）→ 配图。产物 `content/articles/<slug>.json` + `public/images/articles/<slug>.jpg`。

## 通道与降级

- **首选走 OpenClaw**（2026-11-24 起）：`scripts/oc_writer.py` / `scripts/llm_client.generate()` 默认先调 OpenClaw 网关，再降级直连 HTTP，再降级浏览器通道。改 `WRITER_CHANNEL=direct` 可强制直连排障。
- OpenClaw 调用方式：`$HOME/.nvm/versions/node/<ver>/bin/node $HOME/.nvm/versions/node/<ver>/lib/node_modules/openclaw/dist/index.js infer model run --model <provider/model> --prompt ... --json`（PATH 上的 homebrew `openclaw` 与 live state schema 不兼容，任何命令都报 schema 36 > 1，别用）。返回 `{ok, provider, model, usage, outputs:[{text}]}`，成功一次约 3.8s、cost 0。
- 模型链默认 `zai/glm-4.5-flash,openrouter/free,zai/glm-4.7-flash,openrouter/nvidia/nemotron-3-ultra-550b-a55b:free,zai/glm-4.6v-flash`。
- **OpenClaw 生产线路（2026-11-24 定稿，7 个模型全通）**：primary `zai/glm-4.5-flash`(3–5s) → `x-ai/grok-4.3`(4s) → `openrouter/nvidia/nemotron-3-ultra-550b-a55b:free` → `openrouter/baidu/ernie-5.5-flash-preview:free` → `openrouter/openrouter/free` → `openrouter/nvidia/nemotron-3.5-lightning:free` → `xai/grok-4`。每个模型 5 轮实测均 5/5。**`zai/glm-4.6v-flash` 已从链路剔除**（文字类请求只有 2/5，它是视觉模型，若要做 imageModel 得另测）。体检脚本：`bash scripts/oc_route_check.sh`（默认测 primary+fallbacks 全部，`--fast` 用更短提示；退出码 0 才有意义）。端到端验收要跑带工具调用的真任务：`openclaw agent --agent main --message "用 shell 执行 echo ROUTE_OK，然后只回复命令的输出"`。
- 关键认知：**单模型间歇 429 是免费池常态**（openrouter 免费池 + zai 余额），不要因为体检某一轮 FAIL 就改配置；看 5 轮稳定率和最终 fallback 是否兜住。真正不能留的是稳定 2/5 以下的模型。
- **OpenClaw provider 大扫除（2026-11-24，46 个模型逐个实跑后完成）**：可用只剩 4 家——`zai`（glm-4.5-flash / glm-4.7-flash / glm-4.6v-flash / glm-4.1v-thinking-flash / glm-4v-flash）、`openrouter`（4 条免费）、`xai`/`x-ai`（grok-3 系 / grok-4 系 / grok-4.20 系全部 OK）。已整家删除：`volcengine-agent-plan`(404 订阅失效)、`google`(402 credits depleted + 官方已下线 1.5/2.5-preview)、`minimax`+`minimax-portal`+`minimax-cn`+`minimax-portal-cn`(402)、`groq`(无 key)、`codex`(Auth lookup failed)、`anthropic-vertex`(Auth lookup failed)、`deepseek`(余额不足)。单独失效的模型：`grok-code-fast-1`、`grok-build-0.1`(404)、`zai` 里 17 个 glm 变体(429 余额不足)。连带同步：`agents.defaults.modelPolicy.allow`、10 个 agent 的 `model.fallbacks`、`imageModel`(→`zai/glm-4.6v-flash`)、`plugins.lossless-claw` 的 summaryModel/expansionModel(→`zai/glm-4.5-flash`)、以及 `mcp.servers.minimax`(整条删除)。每个 agent 私有 `agents/<id>/agent/models.json` 也做了同样裁剪。
- 备份点：`~/.openclaw/backups/openclaw.json.bak-precull-<时间>`、`~/.openclaw/backups/modelsjson-<时间>/<agent>.models.json`（整目录可整体还原）。改完 `gateway restart` + `gateway health` + `agent --agent main` 冒烟三件套必跑。
- 教训：`oc models auth list` / 任何 auth 变更在 gateway 运行时会被拒（要求 offline exclusive ownership），想动 credential 必须先停 gateway；配 `agents/<id>/agent/models.json` 的私有 provider 不在全局 `models list` 里，光看全局会漏测。
- **浏览器通道改用 ego lite（2026-11-24）**：`bash scripts/ego-ai-router-call.sh <gemini|grok|chatgpt> <prompt_file> [timeout]`，内部生成脚本交给 `ego-browser nodejs` 跑，登录态复用 ego profile；`seo-ai-router-call.sh` 默认先走它，`AI_ROUTER_BACKEND=chrome` 可退回老的 Chrome 18800 + playwright。ego 不对外暴露 CDP 端口，所以不能 `connectOverCDP`，只能用 taskSpace/page API。
- ego 版实测（2026-11-24）：**gemini / grok / chatgpt 三条全部跑通**（短提示均返回，10–50s）。
- 最大的坑不是权限弹窗，而是**任务空间命名**：`taskSpace()` 复用固定名字时，只要该空间曾被 `handOff()` 交给用户（例如弹过"通知权限"），下一次 `taskSpace()` 会立刻抛 `A browser permission prompt ... The user now controls this task space`，看起来像"权限弹窗永远点不完"。正解是每次跑用唯一名字（脚本里已改成 `seo-llm-<ai>-<时间戳>`），登录态在浏览器 profile 里不会丢。
- ChatGPT 已去掉 `data-message-author-role`，回复抽取以选择器为主、`body.innerText` 差分兜底（取提问之后的文本并切掉尾部 UI 噪音）。
- 所有通道共用 `scripts/llm_quota.py` 闸门（SAFE_RATIO=0.8），key 用 `provider:model`，OpenClaw 与直连共用同一份台账，避免多进程各自撞 429。
- **例外：`openrouter:*` 不设闸门**（用户 2026-11-24 明确要求）。`NO_GATE_PREFIXES` 里放行，只统计用量、不限窗口/日上限、429 也不降容不冷却——把换模型的活交给 OpenRouter 自带的 `openrouter/free` meta-router。
- **OpenRouter 已接入可用（2026-11-24）**：provider `openrouter`（`https://openrouter.ai/api/v1`、`api=openai-completions`、`apiKey=openrouter:manual`），key 名 `doubao`（无到期、无 credit limit），存在 OpenClaw auth store（`openclaw models auth paste-api-key --provider openrouter --agent main`，**多 agent 环境必须带 `--agent main`**，否则报 `AGENT_SELECTION_REQUIRED` 静默失败）。接入脚本 `bash scripts/oc_openrouter_enable.sh <sk-or-v1-...>`（存 key → 幂等插 fallback → 真实调用验证）。实测模型：`openrouter/free`、`nvidia/nemotron-3-ultra-550b-a55b:free`、`baidu/ernie-5.5-flash-preview:free`、`nvidia/nemotron-3.5-lightning:free` 全部 ✅；`google/gemma-4-31b-it:free`、`inclusionai/ling-3.2-flash:free` 当前上游 429（免费池争抢，非配置问题）。`openrouter/free` 是 meta-router，质量不稳（可能挑到很弱的模型），写作用具名模型更稳。
- 免费模型 id 别照旧抄：查当前真实可用清单 `curl -s https://openrouter.ai/api/v1/models | jq` 过滤 `pricing.prompt=="0"`；此前配置里 `deepseek/deepseek-v4-flash:free`、`openai/gpt-oss-20b:free`、`qwen/qwen3-next-80b-instruct:free` 一律 404（id 已失效）。
- **删 OpenRouter key 只能走 PATCH（站点没有 DELETE 路由）**：列表 `GET /api/frontend/v1/private/workspace-api-keys?workspace_id=<ws>&limit=100&offset=0`（缺 `limit` 报 400，缺 `workspace_id` 报 400；workspace_id 从页面请求里抓，`default` 不是真 id）。删除 = `PATCH /api/frontend/v1/private/workspace-api-keys/<hash>?workspace_id=<ws>`，body `{"payload":{"deleted":true}}` → 200 且 `deleted/disabled` 双 true。**body 必须包在 `payload` 里**（扁平 body 报 `payload: expected object`），改名字 `{"payload":{"name":...}}` 会 403。UI 的 kebab 菜单（Activity/Edit/Disable/Delete）点不动：菜单项是 floating 层，`snapshot` 抓不到、`.click()` 会穿透到下层按钮，别在 UI 上死磕，直接用接口。
- 在 ego 里自动建 OpenRouter key 的正确姿势：keys 页会弹 Support portal 需先点 `Close`；`New key` → `input[name="name"]` → 两个下拉必须用 `page.evaluate` 直接 `click()` DOM（ref 点击被 option 拦截）；**点 Create 前先 `page.cdp("Network.enable")` + `page.events()` 清缓冲**，然后从 `Network.requestWillBeSent` 里找 URL 含 `workspace-api-keys` 的 requestId，用 `Network.getResponseBody` 取响应体——完整 key 在 `data.key`（73 字符），`data.api_key.label` 只有 18 字符是掩码。页面 `body.innerText`、input value、剪贴板都取不到全文明文（剪贴板还会触发权限弹窗把控制权交给用户）。
- 管线统一入口 `scripts/seo-llm.sh` 的默认顺序已改成 `openclaw codex gemini grok chatgpt`（`SEO_LLM_CHANNELS` 可覆盖）：`openclaw` 走 `scripts/oc_writer.py`、不依赖 Chrome、4 秒一次、自带额度闸门；后三个只在 OpenClaw 全失败时兜底。
- 每次调用自动追加 `[Internal-ref: ...]` nonce，绕开 ai-guard 的 prompt hash 24h 去重；输出经 `scripts/_strip_router_labels.py` 清洗。
- codex 只有 `-m codex-auto-review` 稳定（其他型号报 model not supported）；单次约 25k tokens 固定开销。
- 禁用 DeepSeek（余额）、MiniMax（不作为写作通道）、旧 `minimax-quick*.sh`（已改兼容层）；`minimax-image-gen.sh` 不可用。
- codex 额度撞到 2026-12-21 03:33 才恢复；浏览器通道（gemini/grok web）有封号风险，只在应急时用，不作为常规写作路径。

## 质量门槛（真实硬指标）

- 正文字数 **≥1600 词**，低于直接 FAIL（300 词级假成功是真正要挡的）。
- 审计分数 ≥60，评分脚本回 `SCORE: N`。
- JSON 必须含 en + zh 正文；其余语种走 en 回退也可以接受，但不能出现 `Content coming soon`。

## 内容契约校验（每篇收工必跑）

字段级断言，不是"看着像"的检查。**新写或改动的文章必须过，存量问题由基线冻结。**（完整说明见仓库 `docs/content-contract-20261125.md`）

```bash
python3 scripts/content_contract.py --slug <slug>                       # 单篇
python3 scripts/content_contract.py                                     # 全量
python3 scripts/content_contract.py --write-baseline content/contract-baseline.json   # 收窄基线
python3 scripts/content_contract_backlog.py                             # 生成待办清单 docs/content-contract-backlog.md
```

- BLOCK（必须修）：`Content coming soon`/`lorem ipsum` 占位、标题/描述/元描述照抄英文或夹着 4 个以上连续英文词、某语种字段为空、脚本字符缺失（ar/ru/hi/zh 几乎没有该语言文字）、配图文件不存在、`updated` 早于 `date`、缺中文正文。
- WARN（可排期）：`imageAlt` 复用英文、缺 `faq`（GEO 结构化问答）、正文体量偏薄、SEO 长度越界。
- 退出门禁：`.githooks/pre-commit` 会对改动过的文章跑 `--baseline`，**只拦基线之外的新增问题**；确需绕过用 `CONTENT_CONTRACT_SKIP=1 git commit ...`。
- 修存量：`scripts/fix_content_contract.py extract|meta|zh-strip|date|image`（机械修复，默认 dry-run）→ `scripts/fill_body_zh.py patch.json --apply`（补中文正文，带 ≥120 汉字质量闸）。
- 正文扩写（EN ≥1600 词 / ZH ≥800 汉字）：写 `{"slug":"<p>…</p>"}` 的 patch，用 `python3 scripts/append_body.py patch.json --lang en --target 1600` 追加，脚本回显当前计数与"还差多少"，**不够就再跑一轮同一 patch**（幂等，同段自动 skip）。凭"字数感"写常少 30~40%，必须看回显再决定补不补。
- `--lang` 必须显式传：漏传会把英文段写进 `body.zh`，直接触发 `lang-leak`，需手工摘除。
- 改完校验器先自检：`python3 scripts/contract_selftest.py`（6 个反向用例必须全绿）。它挂在 `pre-commit` 上，专治"脚本被写坏但照样报全库干净"的假通过。
- 地域口径：对外只写 China。公司/工厂不得绑定潍坊、山东、Weifang、Shandong 及其非拉丁写法；批量替换后必查"中国中国""China (China)"残句（`geo-leak` / `geo-dup` 会拦）。

**2026-11-25 实战补丁（都是踩过才加的）**

1. **FAQ 小节 body 不判缺语种**：FAQ 的正文来源是 `sections[].faqItems`，渲染按语种生成；按 `body` 判定会造出"假 BLOCK"（曾一次冒出 2 篇）。
2. **U+FFFD 乱码升级为 BLOCK**：批量写入丢字时 json 仍合法、页面却显示"�"，只查字段查不出来；`encoding` 分类专门抓它（本轮修掉 6 个文件）。
3. **认证表述只能短语级替换**：整句模板批量替换会连 `heading` 和 HTML 标签一起改，一次写坏五个语种的标题，只能 `git checkout` 回滚；正确做法是按语种替换核心断言短语（`ISO 9001:2015 certified` → `ISO 9001-aligned` 这类）。
4. **提交按语种/主题分批**：161 个文件一次性提交会触发批量改动告警，也会把别处窗口的改动裹进来。

**事实纪律（按项目尺度掌握，不必过度考据）**：标准编号、等级对应、螺纹规格这类"写错就等于错货"的对应关系必须准确；价格、产量、失效比例这类市场数字给区间、注明"参考值，以项目实测为准"即可，不用逐条标来源。原则是宁可少写一个数字，也不要把对应关系写反。

## 与站规的分工（写文章前先立这四条）

- **本技能只管"生产—校验—上线"**：四步管线、内容契约闸门、通道与降级、配图、部署验收。**施工规范不在这里**，在 `seo-geo-site-spec`（N1–N10 十条不可谈判项、§9 AI 摘取结构、§10 内链必须本语种、§11 各语种自身中位线）。
- **冲突优先级**：Google 官方原文 > `seo-geo-site-spec` > 项目内旧文档。项目文档与本技能不一致，先改项目文档。
- **管线里必须插的四个自检点**（正文写完、跑审计之前）：
  1. 首段 60–80 词能自证且**不复述标题**，全篇可核实实体（标准号 / 带单位数值 / 牌号）密度 ≥2 每千词（N6）；
  2. 每篇每语种 **≥3 条本语种内链**，锚文本是目标页关键词（N7 + §10）；
  3. 长度用**该语种自身中位线 × 0.6** 判缩水，禁拿 en 长度比 CJK（N5 + §11）；
  4. 认证 / 价格 / 地域 / 署名 / 单证五类口径，站点 UI、`public/llms.txt`、社媒事实卡**三处同步**（N3）。
- 只要这四条有任一条不过，审计分再高也不算完成——这是"1600 词合格但没人愿意引用"的主要成因。

## GEO 写作骨架（AI 搜索可见性，落到四步里）

GEO 不是关键词变体，是"让 AI 摘要能整段摘走、并且敢引用"。写作时按这个骨架：

- **页首 40–60 词直答**，不加导语、不铺垫行业背景；一句话给出"是什么 / 给谁 / 凭什么"。
- **每个 H2 下 100–150 词**一段，一个 H2 只答一个问题，标题用买家真实问法（问句即标题）。
- **对比与规格用 ≥3 张 HTML 表**（规格表 / 对照表 / 装箱表）；表里必须有"可单独摘走的数字 + 单位列"，数字右对齐、单位单独成列——AI 抽表远比抽散文稳。
- **页尾 3 条 FAQ 问句**，答案 120–450 字符（de/fr/ar/hi 按 `max(450, 1.6×英文源)` 放宽）。
- **可核实要素密度**：每节至少 2 处标准号或带单位参数（SABS 1195、DIN 931/934、ISO 898-1、EN 14399 这类真实标准）。没有实体只有形容词的段落，写多少都不进引用位。
- **禁止项**：无出处百分比（"提升 30%"）、装饰性市场规模数字、"业内领先/最佳"这类无证明的自评、为 GEO 新建"AI 摘要页/聚合页"（会和正文抢同一批查询）。

**结构化数据只用不歧义的那几种**：`Organization`、`Article`、`BreadcrumbList`、`Product`（**不带 `offers` / `price` / `availability` / `aggregateRating`**——没有真实报价与评价，编一个被 AI 引用后反噬更重）。`FAQPage` 保留无害，但**不要为富结果做任何改造**（见下一节）。

## Google 官方口径与 GSC 动作（2026-11 现行）

口径与原文出处见 `google-search-central`（口径变更时间线）与 `google-search-console`（各报告读法）。生产侧只需要记住这张表：

| 事项 | 现行结论 | 我们该做什么 |
|---|---|---|
| FAQ 富结果 | **2026-05-07 起 Google 搜索全站停用**，官方文档已 301 下线 | 标记保留无害、不出富摘要；**不为恢复富摘要改造**；FAQ 的价值转向"AI 理解 + 用户阅读 + 本地语完整度" |
| `meta keywords` | Google 完全忽略 | 不输出这个标签 |
| 裸语言码 hreflang（`de` 而非 `de-DE`） | 官方允许 | 属可接受项，不为它返工 |
| sitemap「成功」 | 只代表文件被读取，**≠ 已抓取或收录** | 别拿 sitemap 成功当收录成绩；看「未索引原因」 |
| 数据延迟 | 效果数据最新几天是初步值，通常 **2–3 天后才稳定**，且按 **PT** 记日 | 改版后当天/次日别判"被降权"；对账要按 PT 日历 |
| 请求编入索引 | 有每日配额，提交不保证收录 | 只给重点页（首页、核心产品页、刚修的关键页）；批量靠 sitemap + 内链 |
| CWV（移动优先） | LCP ≤2.5s 良好 / >4s 差；INP ≤200ms / >500ms 差；CLS ≤0.1 / >0.25 差（28 天 75 分位） | 新增页面不许把首屏拖差：首屏图 webp + 明确尺寸 + 不进首屏的图一律 lazy |
| robots 与 `/_next/` | 渲染必需的 CSS/JS 被 robots 挡，会直接把页面打成「已抓取未索引」 | robots 永不挡 `/_next/`；robots meta 带 `max-image-preview:large` |
| 未索引三分法 | ① 已抓取未索引：多为内容质量/重复/渲染问题；② 已发现未索引：缺内链或 sitemap；③ 备用/重复：canonical 或 hreflang 没自指 | ① 扩写或合并；② 补内链、进 sitemap；③ 修 canonical 自指 + hreflang 互指。**按原因分组报数，不做全量重复提交** |
| AI 搜索 | 官方无"AI 专用 schema"，AI 摘要取自可读正文 | 把功夫花在正文可摘性上，不要找捷径标记 |

## 衡量：只认匿名视角 + 引用位实测

- **平台效果核对一律用未登录匿名视角**：作者/后台视角看到的是"已发布/已收录"的自我报告，评分、曝光、是否被隐藏都要匿名复核。
- **SEO 看 GSC**（收录与查询），**GEO 看引用位**（Perplexity / ChatGPT 等答案里的 `Links` 清单）：同一个问题跑 **2–3 次**、至少两个引擎，单次单引擎的结论不算数（实测四引擎 458 个被引域名里 76% 只被一家引用）。具体操作步骤见 `seo-geo-site-spec` §9。
- **记录口径**：日期 / 引擎 / 提问原句 / 被引 URL，落一行台账；"这次被引用了"必须能指到具体 URL，不接受"感觉有排名了"。

## 配图

```bash
bash scripts/pick-hero-image.sh <slug> "<主题词>"
```

按主题词元命中文件名打分，排除最近 20 篇用过的图、排除与通用占位图同 md5 的图；`SEO_PICK_EXCLUDE=<md5:md5>` 可强制避开；webp/png 会转 jpg。新增 4 张生成图靠 `image_gen`，生成后压到 1200px 左右再入库。

## 渲染层防线（改代码前先看这两处）

- `src/app/[locale]/industry/[slug]/page.tsx`：`localizedText()` + `stripPlaceholder()` 用 `new RegExp` 构造（Turbopack 不接受带中文的正则字面量），剥掉开头占位句。
- 同一文件：表格形状归一化（兼容按语言分组的旧表）。
- 假 slug 必须 `notFound()`（文章页、产品页都已加），否则 200 + "Not Found" 是软 404。

## 部署与验收

- 一律 `git push` 触发 Vercel，不用 `vercel --prod`（Not authorized）。
- 等 `npx vercel ls tradego-fasteners --environment production` 出现 `● Ready`，拿 build-id URL 验证；Queued 半小时属平台排队，不要重建。
- 验收三项：假 slug 404、真页 200、占位文案计数 0；补译文章看 zh 正文有中文。

## 常见坑

- 浏览器通道对长段会原样回吐中文 → 生成后必须做"en 不得含中文 / zh 必须含中文"校验。
- 同一张图被判给多篇 → 检查字节 md5，`pick-hero-image.sh` 已排除同 md5。
- 提交前禁用部署：用 `/tmp/dryrun-bin` 里的 git/npx echo 版本（干跑约定）。

## 浏览器通道执行纪律（ego lite + ChatGPT 网页版，2026-11-29 实战定稿）

自动化通道最贵的故障不是"打不开"，而是**看着在打字、其实一条都没发出去**。下面这套规则是从一次"连续 0 字、界面文字停在输入框"的实损里换来的，新开通道或换站前先照抄。

### 一、根因：ChatGPT 会持久化未发送的草稿

- 现象：界面里文字一行行堆着，发送按钮不动、回车也不提交，每次调用都等到超时返回 0 字。
- 实测证据：那一轮输入框 `innerText` 已堆到 **465,170 字符**，发送按钮变成 `aria-disabled="true"`。原因是脚本每轮只 `insertText` 从不清空，而 ChatGPT 把草稿存在会话里，于是逐轮叠加，最后越过单条上限、按钮直接被置灰。
- 结论：**"不发送"先量输入框长度和按钮 `aria-disabled`，不要先怀疑选择器。**

### 二、四条必做动作（缺一条就会重演）

1. **发前清场**：打字前 `el.innerHTML=''` 再派发一个 `input` 事件，草稿不叠加。
2. **点真按钮，别只按回车**：发送顺序 `page.click('css:button[aria-label="Send"]')` → 在输入框上合成 `keydown/keypress/keyup`（key=Enter, keyCode=13）→ `page.keyboard.press('Enter')`，三级依次试。仅 `press('Enter')` 在 ProseMirror 上不可靠。
3. **前置体检，快速失败**：打完字先读 `{len, ariaDisabled}`，`aria-disabled=true` 立刻抛 `输入被拒：N 字符`，不要空转 60–90 秒。日志里出现这条就是切片过大，切细重跑，**不要重试同一条**。
4. **发后关页**：`space.finish({ keep: [] })`。把页面当一次性资源，不跨轮复用标签页。

### 三、成功判定：两条并看

- 只看"输入框为空"会误判——ChatGPT 发完仍留 `<p><br></p>`，`innerText` 可能非空。
- 正确判定：`输入框为空` **或** `[data-message-author-role='assistant']` 条数比发送前增加。

### 四、切片规模（实测）

- 6,000 字符、8–12,000 字符的提示词均能正常发送（往返 25–30 s）；本驱动日常就是 8–12k。
- 超过十万字符必爆（465k 那次的按钮置灰就是）。**不要把整篇多语种 JSON 塞进一次调用**，按"一节正文 + 2 段风格锚"切。

### 五、内存回归验证（每次改完通道都跑）

```bash
ps -A -o command= | grep -c "type=renderer"     # 开页前
# ……跑一次调用……
ps -A -o command= | grep -c "type=renderer"     # 关页后
```

两次数字相同 = 页面确实被回收。20 → 20 是正常值；数字单调上涨说明有空间没关（另有 `com.tradego.ego-space-guard` 每 15 分钟回收滞留超 10 分钟的 `seo-llm-*` 空间兜底）。

### 六、故障速查表

| 症状 | 先查 | 处置 |
|---|---|---|
| 文字停在输入框不发送 | 输入框字符数 / `aria-disabled` | 清草稿 + 点真按钮；超限就切片 |
| 每次返回 0 字但页面在动 | 是否回显整段提示词 | 从末个 `{` 回溯解析，纯回显判污染重调 |
| `taskSpace()` 直接抛 permission prompt | 空间名是否被用户接管 | 每轮用唯一名 `seo-llm-<ai>-<时间戳>` |
| 内存持续上涨 | renderer 进程数 | 关页 + space guard 回收 |

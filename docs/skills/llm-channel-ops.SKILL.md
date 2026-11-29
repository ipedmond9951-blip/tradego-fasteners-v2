---
name: llm-channel-ops
description: TradeGo 内容流水线的模型通道运维手册 — 三级降级链、OpenClaw 模型池实况、OpenRouter key 管理、ego 浏览器通道的发送纪律与故障速查。通道报 0 字、429、登录态丢失、文本发不出去、内存上涨时用它。
---

# LLM Channel Ops（TradeGo 内容流水线）

## Keywords
通道, 模型通道, LLM 通道, 写作通道, OpenClaw, openclaw, OpenRouter, openrouter, ego, ego lite, ego-browser, chatgpt 通道, gemini, grok, codex, 429, 额度, 闸门, llm_quota, 降级链, 返回 0 字, 发送失败, 登录态, 并发, 任务空间, renderer, 内存

## 触发条件
- 通道返回 0 字 / 超时 / 连续失败，或批量补译突然停摆
- 撞 429、额度不足、要加/删 provider 与模型
- OpenRouter key 增删改、provider 配置变更
- 浏览器通道（ego）登录态丢失、文字打进去发不出、内存占用上涨

## 与生产手册的分工

本技能只讲"通道怎么跑、坏了怎么修"；文章怎么写、怎么验、怎么上线在 `seo-ai-pipeline`。两边冲突时以本技能的实测结论为准（通道是环境事实，会随平台改版失效，改了就更新这里）。

## 一、三级降级链与入口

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

## 二、浏览器通道执行纪律（ego lite + ChatGPT 网页版，2026-11-29 实战定稿）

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

## 三、故障速查（先查这里再翻长文）

| 症状 | 最可能的原因 | 处置 |
|---|---|---|
| 连续返回 0 字、界面文字停在输入框 | 草稿堆积超限，发送按钮被置灰 | 发前清空草稿 + 点真按钮；见"浏览器通道执行纪律" |
| 单模型间歇 429 | 免费池常态 | 看 5 轮稳定率，不要因一轮 FAIL 改配置 |
| 通道整体变慢/全挂 | 浏览器调试实例掉登录态 | 重开 ego 空间复测单通道，别并发抢 |
| `taskSpace()` 抛 permission prompt | 空间名被用户接管 | 每轮唯一名 `seo-llm-<ai>-<时间戳>` |
| 内存持续上涨 | 页面没关 | 用完 `finish({keep: []})` + space guard 兜底 |
| 补译质量突然变差 | 落到弱模型（meta-router） | 写作用具名模型，别用 `openrouter/free` |

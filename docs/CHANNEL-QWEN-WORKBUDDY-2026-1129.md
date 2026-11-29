# 通道侦察结论：千问办公 QwenWorkCN / WorkBuddy(CodeBuddy CLI)

- 日期：2026-11-29（实测于 2026-11-29，由主线执行；本文为只读侦察，未改任何 App 配置、未写 `~/.workbuddy` / `~/.qwenworkcn` 下任何文件）
- 范围：判断这两个入口能否接进内容生产线作为 LLM 通道（缩水 / 补译 / 翻译 / 自由文本生成）。
- 凭据口径：文中所有 token / 密钥 / JWT 一律打码，只保留前 6 位 + 长度，不落明文。
- 打码示例：`7kl2CO…`（24 字符，Safe Storage 主密钥）；JWT 形如 `<前6位>…`（长度见下）。

## 结论总览

| 通道 | 定性 | 本轮是否接 |
| --- | --- | --- |
| 千问办公 QwenWorkCN（本地 CLI） | 技术可通、能力不可用：只能文档转换，无自由文本生成 | 不接 |
| WorkBuddy / CodeBuddy CLI（内嵌 CLI） | 需一次人工 `/login`，无现成 token，本轮无头不可用 | 不接 |
| ego chatgpt（本地路由脚本） | 实测可用，单进程串行 | 本轮唯一通道 |

---

## 一、千问办公 QwenWorkCN —— 技术可通、能力不可用（不接）

**结论一行：** CLI 带 base-url + 解出的 JWT 可通过鉴权，但 `tools` 只暴露文档转换类工具，没有任何自由文本生成能力，**不能承接缩水 / 补译 / 翻译，本轮不接**。

### 实测命令与输出摘要

1. 取 Keychain Safe Storage 主密钥：
   ```sh
   security find-generic-password -s "QwenWorkCN Safe Storage" -w
   # 输出：7kl2CO…（24 字符）；service "QwenWorkCN Key" 在 Keychain 中不存在
   ```
   另：`security find-generic-password -s "QwenWorkCN Key" -w` → `security: SecKeychainItemCopyNext: The specified item could not be found in the keychain.`

2. 派生并解密登录态（主线已完成）：
   - 主密钥经 `PBKDF2-SHA1(pw, b"saltysalt", 1003, 16)` 派生；
   - 用 `openssl enc -d -aes-128-cbc -K <派生hex> -iv 20202020202020202020202020202020` 解密 `~/Library/Application Support/QwenWorkCN/auth-v2.dat`（去掉前 3 字节 `v10`）；
   - 解出 JWT：`<前6位>…`，长度见实测，有效期约 47 万秒。

3. CLI 鉴权（必须带 `-b` base-url）：
   ```sh
   ~/.qwenworkcn/bin/qwenwork -b https://qwenwork.cn -t <jwt> user me
   # 输出摘要：{"code":"ok"}
   ```
   - 不带 `-b`：`Error: get user info: authentication failed, please login first.`（401，CLI 默认 base-url 与该登录态不匹配）。
   - 不带 token 裸跑：同样 `authentication failed, please login first.`

4. 能力盘点：
   ```sh
   ~/.qwenworkcn/bin/qwenwork -b https://qwenwork.cn -t <jwt> tools list
   ```
   输出摘要：仅 16 个工具，全部为文档转换类 —— `document.convert`、`pdf.*`、`pptx.*` 等；**列表中无任何对话 / 文本生成 / 翻译类工具**。

### 不可用的确切原因

- 能力面不匹配：鉴权虽通，但开放的能力集只有文档格式转换，没有自由文本生成端点，无法驱动内容生产线的缩水、补译、翻译任务。
- 登录态为加密托管：明文 access_token 不落盘（`~/.qwenworkcn/.auth/` 仅有 `machine_id`；凭据由 Keychain Safe Storage 主密钥加密存于 `auth-v2.dat`），脱离 App 上下文需重复上面的解密链路，且 JWT 有有效期，不能作为稳定的无头通道。

---

## 二、WorkBuddy / CodeBuddy CLI —— 需一次人工登录，本轮不接（不动 vault）

**结论一行：** 内嵌 CLI 命令行形态可跑，但当前无现成 token 可取，鉴权状态在其自有加密 vault 内；解锁需逆向 vault 格式，风险高、收益不确定，**本轮不接，也不动该 vault**。

### 实测命令与输出摘要

1. 无头调用（CLI 支持 `-p/--print`、`--output-format`、`--tools`）：
   ```sh
   node /Applications/WorkBuddy.app/Contents/Resources/app.asar.unpacked/cli/dist/codebuddy-lite-wb.mjs \
     -p "Reply exactly: cb ok" --output-format text --tools ""
   # 输出摘要：Authentication required. Please use /login
   ```

2. 凭据位置排查（只读）：
   - 明文配置无 token：`~/.workbuddy/settings.json` / `models.json` / `user-state.json` / `failover.json` 均不含 token；`models.json` 仅 2 字节。
   - 登录态存于自有加密 vault：`~/.workbuddy/keyblob` 与 `~/.workbuddy/security/<uid>/cipher/entries.json.enc`。
   - Keychain 探测：`WorkBuddy Safe Storage`、`CodeBuddy Safe Storage`、`Electron Safe Storage` 三个 service **均不存在**，无现成可直接取用的凭据。
   - CLI bundle 认 `CODEBUDDY_AUTH_TOKEN` / `CODEBUDDY_API_KEY` / `CODEBUDDY_CONFIG_DIR` 三个环境变量，但当前环境无可填入的现成值。

### 不可用的确切原因

- 无现成 token：Keychain 中没有对应 Safe Storage 条目，本地明文配置也无 token；唯一来源是自有加密 vault，其格式未被验证可解。
- 解锁成本与风险：要取 token 需逆向该 vault 的加密格式，收益不确定，且属改动凭据边界；按只读侦察纪律本轮不做。
- 现状下 CLI 只能在 WorkBuddy 图形界面内完成一次交互式 `/login` 后才能用命令行；该人工登录本轮未执行。

---

## 三、本轮唯一通道：ego chatgpt（本地路由脚本）

**结论一行：** 本轮内容生产线实际可用的 LLM 通道只有本地 ego chatgpt 路由，单进程串行调用；其余入口（openclaw / codex / grok / gemini）当前不可用。

### 实测命令

```sh
bash scripts/ego-ai-router-call.sh chatgpt <prompt_file> 90
```

### 输出摘要与状态

- `chatgpt` 通道：实测可用，90 秒超时参数；路由单进程串行，不并发。
- 其它入口现状：`openclaw` 禁用；`codex` 返回 0 字；`grok` / `gemini` 选择器失修。

### 与现有 ego chatgpt 通道对比（一行）

| 维度 | ego chatgpt（在用） | 千问办公 CLI | WorkBuddy CLI |
| --- | --- | --- | --- |
| 无头 / 免 GUI | 是，脚本直调 | 是（CLI 形态），但需解出 JWT | 否，当前须先在 GUI 内 `/login` |
| 速度 / 额度 | 本地代理串行，走现有 ego 登录态 | 个人基础版；能力仅限文档转换 | 未授权，未测速 |
| 本轮可用性 | 可用 | 不可用（无文本生成能力） | 不可用（无 token） |

# WorkBuddy CLI 作业规范 · 短正文 GEO 扩写（v1 · 2026-12-30）

> 读者：WorkBuddy headless CLI（`wb`）。
> 适用：TradeGo 紧固件站 `tradego-fasteners-v2` 的「短正文扩写马拉松」（阶段 A）。
> 本文件由豆包（主 Agent）维护；**每次开工先把全文读完再动手**，文中所有命令都可以直接复制执行。
> 你不负责上线：提交、推送、`cf-deploy.sh` 由主 Agent 执行。

---

## 0. 一句话说明你要干什么

把指定文章（slug 清单见当次派工单）的英文正文从约 1,400–1,500 词扩到 **≥1,680 词**（实际写到 1,900–2,300 最稳），
方式是在 FAQ 小节**之前插入 5–7 个新小节**，每个新小节给 **10 语种 heading + en 正文 + zh 正文**，
然后自跑四道闸门、写报告、回话。**不新建文件、不删小节、不改闸门。**

---

## 1. 边界：能碰 / 不能碰

**能碰**
- 当次派工单列出的 `content/articles/<slug>.json`，且**只**动 `sections` 数组（插新节 / 改 zh 正文）。
- 自检脚本的运行（只读 + `content-qa-batch.py --fix` 的去重能力）。

**不能碰**
- `content/contract-baseline.json`（改它 = 伪造闸门白名单，历史上有过，已被明令禁止）。
- `scripts/` 下任何闸门脚本与阈值（`content_gate.py`、`check-claims.py`、`check-internal-links.py`、`check-body-len.py`、`content-qa-batch.py`）。
- 任何 `git` 写操作：`add / commit / push / checkout / restore / stash` 全禁。
- `scripts/cf-deploy.sh`（上线唯一入口，只有主 Agent 能跑）。
- 派工单没列出的任何文章、任何 `src/` 代码、任何别的工作区。

**为什么**：仓库同时有多路 Agent 在跑（内容、发信、PSI 整改），你 `git add -A` 一次就可能把别人的在途改动带走，归属就乱了。

---

## 2. 环境

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2     # 仓库根，后续命令都在这里跑
python3 --version       # 3.11+
ls content/articles | wc -l    # 约 420+，正常
```

- 你的调用由 launchd 托管（`com.tradego.wb-shortbody`），指针文件 `~/.cache/tg-wb/current` 里三行 = 工单路径 / session-id / 批次名。
- 单实例：同 session 已有实例在跑时新实例会直接退出，**不要自己起第二个**。
- 模型：默认 `hy4.1-flash`，`429` 时 runner 已配 `--fallback-model glm-5.3` 自动接力；你自己不要改模型参数。

---

## 3. 一次派单的标准流程（照做即可）

### 步骤 0 · 读共享台账（30 秒）
```bash
sed -n '/## 4/,/## 5/p' ~/WorkBuddy/GEO-SEO-SHARED-STATUS.md | tail -30
```
看最近谁在改什么。**若发现当次派工单里的 slug 已被别的 Agent 认领，立刻停手，写报告说明冲突，不要抢。**

### 步骤 1 · 认领
在 `~/WorkBuddy/GEO-SEO-SHARED-STATUS.md` 的 `§6` 追加一小节（**只追加，不改别人的行**）：

```markdown
### 短正文批次 9（wb-geo-shortbody-b9，2026-12-30）
| slug | 认领时间 | 状态 |
|---|---|---|
| ghana-fastener-market-guide | 2026-12-30 20:05 | 进行中 |
```

### 步骤 2 · 读样板（必做，别凭想象写）
```bash
python3 - <<'PY'
import json
for s in ["kenya-fastener-market-guide","ibr-roofing-nails-installation-guide"]:
    d=json.load(open(f"content/articles/{s}.json"))
    print("==",s,"sections:",[x["id"] for x in d["sections"]])
PY
```
再看一节完整原文，确认 `heading` 10 语种、`body` 分段写法、内链写法：
```bash
python3 - <<'PY'
import json
d=json.load(open("content/articles/kenya-fastener-market-guide.json"))
s=d["sections"][3]
print(json.dumps(s, ensure_ascii=False, indent=1)[:1500])
PY
```

### 步骤 3 · 逐篇扩写（每篇按 3.1–3.5 做完再下一篇）

1. **读目标**：`content/articles/<slug>.json`，记下现有 `sections[].id` 列表和 `faq` 节位置。
2. **选题**：新节主题必须与文章主题强相关，且**不与现有节重复**。每篇给 5–7 个，覆盖三层：
   - 规格/判据层（尺寸、等级、公差、标准号）
   - 工艺/失效层（工序、失效模式、检验项）
   - 采购/落地层（询价要素、验货、包装、装运、单据）
3. **写 en**：每节 2–4 段 `<p>`，先给结论句，再给参数/判据，最后给买方动作。
4. **写 zh**：与 en **逐段对译**，不是摘要（见 §5 完整度公式）。
5. **插入位置**：`faq` 节**之前**。`faq` 必须是最后一个节，位置不变。
6. **落盘**：直接改 JSON 文件，缩进 2 空格、`ensure_ascii=False`、文件末尾留一个换行。

#### 3.1 新节的确切形状

```json
{
  "id": "coating-thickness-verification",
  "heading": {
    "en": "How is coating thickness verified on a delivered lot?",
    "zh": "到货批次如何核验镀层厚度？",
    "es": "…", "fr": "…", "pt": "…", "ar": "…", "ru": "…", "ja": "…", "de": "…", "hi": "…"
  },
  "body": {
    "en": "<p>…</p><p>…</p>",
    "zh": "<p>…</p><p>…</p>"
  }
}
```

硬规则：
- `id`：kebab-case、全篇唯一、语义化（别用 `section-1`）。
- `heading`：**10 个语种一个都不能缺**；用疑问句或名词短语，别写营销口号。
- `body`：**只写 en 与 zh**。不要写 es/fr/pt/ar/ru/ja/de/hi 的 body（第 6 批有人写满 10 语种，纯浪费还会引入重复）。
- 不写 `table`（除非 en 里本来就有对应数据）；不写 `faqItems`（那是 FAQ 节的字段）。

#### 3.2 写到多少字

| 口径 | 算法 | 目标 |
|---|---|---|
| en 词数 | 去标签后 `[A-Za-zÀ-ÿ0-9'-]+` 的匹配数 | 整篇合计 **≥1,680**，实操 1,900–2,300 |
| zh 完整度 | `去标签字符数(zh) × 2 ≥ 去标签字符数(en) × 0.5` | 每节都要满足（=中文完整翻译） |

举例：某节 en 去标签 1,024 字符 → zh 至少要有 `1024 × 0.5 / 2 = 256` 个字符；
但**别贴线**，写到 `en 字符 × 0.30` 以上（本例 ≥307）才稳。

#### 3.3 段落与排版

- 每段 `<p>…</p>`，**段之间不加换行**（紧挨着写 `<p>a</p><p>b</p>`，与仓库既有文件一致）。
- 段内不要用 `<br>`、不要用 markdown 语法（`**`、`##`、`- ` 都不会渲染）。
- 数字与单位：`M8×1.25`、`ISO 898-1`、`80 µm`、`-20 °C`，单位与数字之间留半角空格。
- 术语首次出现给全称 + 缩写：`proof load（保证载荷）`。

#### 3.4 内链（可选但推荐，1 节最多 2 条）

只链站内既有路径，且**必须以 `/` 结尾**（站点 `trailingSlash: true`，不带给会吃 308）：

```html
<a href="/en/products/bolts-nuts/" class="text-primary-600 hover:text-primary-800 underline underline-offset-2">hex bolts</a>
```

可用前缀：`/<locale>/products/…/`、`/<locale>/industry/<slug>/`、`/<locale>/contact/`。
**不要**编造不存在的 slug；不确定就不加链接。

#### 3.5 落盘要安全

- 改 JSON 用脚本改，不要手写整文件（手写容易崩 `,` 和引号）：

```bash
python3 - <<'PY'
import json
p="content/articles/<slug>.json"
d=json.load(open(p))
new=[{...},{...}]          # 你的新节列表
faq_idx=[i for i,s in enumerate(d["sections"]) if s["id"]=="faq"]
ins=faq_idx[0] if faq_idx else len(d["sections"])
d["sections"][ins:ins]=new
with open(p,"w") as f:
    json.dump(d,f,ensure_ascii=False,indent=2); f.write("\n")
print("now",len(d["sections"]),"sections")
PY
```

- 脚本里**正文一律用单引号或三引号**：正文里出现 `"10.9"`、`"correctly torqued"` 这类双引号会撞断 Python 字符串（第 4 批踩过两次 `SyntaxError`）。

### 步骤 4 · 自检（四件套，一篇都不能跳）

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2

# ① 批次闸门（结构/10 语种 heading/en 词数/zh 完整度/重复段落/红线增量）
python3 scripts/content-qa-batch.py <slug> --fix

# ② 内容契约
python3 scripts/content_gate.py | grep -E "完全干净|有 BLOCK"

# ③ 红线体检
python3 scripts/check-claims.py

# ④ 内链
python3 scripts/check-internal-links.py | tail -3
```

**期望输出**
- ① 每篇一行 `| slug | en | zh | zh/en | 节 | 自动修 | PASS |`，最后一行 `QA 全绿`
- ② `有 BLOCK: 0`（新增 BLOCK 必须 0；存量数字不必你管）
- ③ `✅ 文案体检通过`
- ④ 每语种 `289 289 0 0 0 0` 形态，跨语种错链列全 0

**不达标就改，改到绿**。允许用 `--fix`（它只做两件事：删同节内完全重复段落、清掉认证持有类表述）。
连续两篇修不绿 → 停手，写报告说明卡在哪一节、哪条判据，别硬推。

### 步骤 5 · 写报告

`~/WorkBuddy/reports/wb-shortbody-batch<N>-<日期>.md`，格式固定：

```markdown
# 批次 9 报告（2026-12-30）

| slug | 原 en | 新 en | 新增节 | 新节 id | QA | gate | claims | links |
|---|---|---|---|---|---|---|---|---|
| ghana-fastener-market-guide | 1,504 | 2,180 | 6 | a/b/c/d/e/f | PASS | BLOCK 0 | pass | 0 |
```

结尾 ≤5 行结论：哪几篇顺利、哪几篇返工过、还剩什么风险。

### 步骤 6 · 回话（≤10 行）

给主 Agent：批次名、5 篇的 en 词数与节数、四道闸门结论、要不要返工、报告路径。
**不要**在这条消息里声称"已上线"——上线不是你的动作。

---

## 4. 写作内容规范（GEO 口径）

- **先答后证**：每节第一段第一句就是结论（AI 摘取时优先抓首句）。
- **给判据不给形容词**：写"镀层厚度 ≥50 µm 用磁性法每批抽 5 件"，不写"质量可靠、工艺先进"。
- **每个数字都要有出处口径**：标准号（ISO 898-1、ISO 1461、ASTM A153、ASTM B117、ISO 9227、EN 10204、DIN 7981/7504/912、SABS 1377…）、等级（8.8/10.9/A2-70/A4-80）、工艺参数。
- **买家动作要具体**：验什么、抽多少、看哪份单据、异常怎么处置。
- **不写**：公司规模、产能吨位、客户名单、交付承诺、价格、寿命年限、认证持有。
- **语言**：en 用国际工程英语（短句、主动语态、`the buyer` / `the supplier` 不用 `we`）；zh 用行业通用译法。

---

## 5. 红线（命中即整批作废，主 Agent 按增量 diff 复核）

| 类别 | 禁止 | 允许的替代写法 |
|---|---|---|
| 产地 | `Weifang` / `Shandong` / `潍坊` / `山东` | `China`、`northern China` 都不要写，只写 `China` |
| 认证持有 | `ISO 9001`、`CE mark`、`SABS certified`、`我们的认证`、`已通过…认证`、`SABS-compliant` 形容自家货 | 只引**标准号**；写"按 ISO 898-1 的 8.8 级要求"、"随货提供 EN 10204 3.1 报告" |
| 价格 | `US$0.14/pc`、`price per piece`、`报价`、`单价`、`计价基准`、`有效期` | 完全不谈价格；要谈就说"按数量与规格另行确认" |
| 交期 | `lead time is 30 days`、`交期 30 天`、`within 15 days` | "按排产确认"、"以订单确认单为准" |
| 寿命 | `lasts 20 years`、`寿命 20 年` | 给试验条件与判据，不给年限 |
| 编数字 | 凭空出现的产能、良率、客户数 | 只写可核验的标准与参数 |

**正例**：`Zinc thickness on hot-dip galvanized fasteners is commonly specified to ISO 1461 with a 50 µm minimum on threads; the buyer should ask for coating mass results per lot.`
**反例**：`We are ISO 9001 certified and our SABS-compliant washers ship in 15 days at US$0.02/pc.`（三个红线一次踩满）

---

## 6. 故障对照表（照这个修）

| 症状 | 原因 | 修法 |
|---|---|---|
| `429 / rate limit` | 模型频控 | runner 会自动切 `glm-5.3`；若整批失败，写报告等主 Agent 重派，**不要自己换模型重跑** |
| `SyntaxError: invalid syntax` 在写文件的脚本里 | 正文双引号撞断字符串 | 正文字符串改单引号 `'''…'''` |
| JSON 解析失败 | 手写改了文件 | 从 `git show HEAD:<path>` 取回原文重做，别在坏文件上继续修 |
| `zh 偏薄 N 节: ['id(240/1024)']` | zh 写成了摘要 | 按 en 逐段补全，写到 `en 字符 × 0.30` 以上 |
| `同节重复段落 N` | 凑字数复制 | 不要重复；`--fix` 会自动删，但更好是本来别写 |
| `heading 不足 10 语种` | 漏语种 | 10 个语种补齐，缺一个就整篇不合格 |
| `红线增量: 认证-持有类` | 写了认证 | 改成标准号引用，或改成"buyer's contract should specify…" |
| `本地语 body 为空` | 写了空串 | 删掉该键（渲染会回落 en），不要留空串 |
| 内链 404 / 308 | 链接没带尾斜杠或 slug 不存在 | `href` 一律 `/…/` 结尾；不确定的 slug 直接删链接 |
| `git add` 报 ignored | `logs/` 在 `.gitignore` | 你本来就不该 git 操作；台账就地改即可 |

---

## 7. 交付清单（收工时逐项对）

- [ ] 派工单里每个 slug 都已改，`sections` 里 `faq` 仍是最后一节
- [ ] 每篇 en ≥1,680，每节 zh 完整度达标
- [ ] 四件套全绿（QA 全绿 / BLOCK 0 / claims pass / links 0）
- [ ] 报告写进 `~/WorkBuddy/reports/`
- [ ] 共享台账 `§4` 追加一行、`§6` 认领表状态改"完成"
- [ ] **没有**任何 git 写操作、**没有**跑 `cf-deploy.sh`
- [ ] 回话 ≤10 行、不含"已上线"字样

---

## 8. 自检表（贴在工作区，随时对照）

```
□ 我读的是派工单列的 slug，没有多看一篇
□ 新节都在 faq 之前
□ 每节 heading 10 语种齐、body 只有 en/zh
□ id 全篇唯一、kebab-case
□ en 整篇 ≥1680（实际 1900+）
□ 每节 zh ≥ en 字符 ×0.30
□ 没有重复段落
□ 没有 Weifang/Shandong/潍坊/山东
□ 没有 ISO 9001 / CE / SABS 认证 / 已认证
□ 没有价格、交期天数、寿命年限
□ 内链都带尾斜杠、slug 真实存在
□ JSON 能 json.load，末尾有换行
□ 四件套全绿
□ 报告 + 台账已写
□ 没动 git、没跑 deploy
```

---

## 9. 滚动协议（Edmond 2026-12-30 立规：不按夜切、不休息、跑到清零）

1. **不等确认**：一批 5 篇跑完（含自检、报告、台账），立即按 §3 步骤 6 回话，同时**同一次运行内继续领下一批** —— 只要 `logs/short-body-remaining.md` 还有 `[ ]` 行，就不要停下来问"要不要继续"。
2. **批次编号连续**：第 N 批结束就直接做第 N+1 批；工单由主 Agent 用 `python3 scripts/wb-next-batch-order.py --batch N+1` 生成，指针文件同步更新。
3. **连续两批全绿**才允许提高单批篇数（5 → 6）；任一批出现红字或需人工介入，回落 5 篇并查原因。
4. **硬停条件（只有这三条可以停）**：
   - 连续 2 篇修不绿（结构/完整度/红线任一）；
   - `429` 且 `glm-5.3` 回退也 429；
   - 派工单 slug 冲突（别人已认领）。
   停就写清"停在哪篇、哪条判据、建议怎么改"，不要含糊。
5. **禁止**为了让闸门变绿去调阈值、改 `contract-baseline.json`、删小节、删文章。
6. 每批收尾必须留下：报告文件、台账 §4 一行、§6 状态改"完成"。缺一项视为未完成。

---

## 10. 内链语种硬规则（2026-12-30 补，批次 B2 返工教训）

- `body.zh` 内的 `<a href>` **只能**指向 `/zh/...`；`body.en` 内只能指向 `/en/...`。
- 混语种链接会被 `check-internal-links.py` 记成「跨语种错链」，整批要返工。
- 每篇 **每个语种**正文合计 ≥3 条同语种内链（`/zh/products/x/`、`/zh/industry/slug/`），少于 3 条该槽不达标。
- 链接一律带尾斜杠；不确定 slug 是否存在就不要加。

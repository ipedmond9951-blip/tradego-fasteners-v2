# 内容批撰写须知（交内容模型 / 千问管线）

> 配套：`BASELINE-AND-STATUS.md`、`worklist.csv`、`readiness-baseline.json`
> 规则来源：`seo-geo-site-spec` N1–N10、`references/04-content-quality-geo.md`、`references/05-claims-compliance.md`
> 原则：脚本只落库与校验，**事实由内容模型从文章既有素材提炼**；无出处的标准号、牌号、百分比、价格一律不写。

## 1. 批次划分（一次只改一个变量组，便于归因）

| 批次 | 缺口 | 篇数 | 动作 | 先做理由 |
|---|---|---|---|---|
| A | faq | 85 | 补 FAQ 问答块 | 结构化 Q→A 最易被 AI 摘走，且不动正文论点 |
| B | lead + entity | 20 + 29（有重叠） | 改写首节首句、补产品名词 | 首段是引用位第一入口 |
| C | std | 31 | 正文补真实标准族锚点 | 依赖 A/B 定稿后再补，避免散文稀释实体密度 |
| D | fresh | 1 | 仅随内容改动回填 `updated` | 不空改日期 |

> 排序取 `worklist.csv` 中分数从低到高；每批跑完闸门再进下一批，不混批改写。

## 2. FAQ 批（A）撰写口径

- 每篇 `section.faqItems` 补到 **≥3 条**（3–5 条上限，不为凑数扩写）。
- **Q**：买家真实问法原句（疑问句），如 “Can A4-80 bolts be used in a coastal pool plant?”；不写 “What is a bolt?” 这类空泛题。
- **A**：先结论后条件，40–80 词；给标准族 / 牌号 / 场景条件，不给报价、不写无出处百分比。
- 只写与本篇正文一致的结论；正文没覆盖的工况不进 FAQ。
- **摄入格式**（`scripts/faq_add.py patch.json`）：

```json
{
  "<slug>": [
    ["<英文问句 1>", "<英文答案 1>"],
    ["<英文问句 2>", "<英文答案 2>"],
    ["<英文问句 3>", "<英文答案 3>"]
  ]
}
```

- 先 dry-run：`python3 scripts/faq_add.py patch.json`；确认条数无误再 `--apply`。
- 英文落库后，走既有多语种补全脚本把 Q/A 译成其余 9 语种（`faq-l10n-batch.py` 一类），不得留半译；CJK 不按英文字数比长度。

## 3. 首段与实体批（B）撰写口径

### lead（首句）
- 首句必须是**定义式答案**：含品类 + 适用对象/场景 + 一个可核实锚点；句式允许 `… is / are / means / refers to / defined as / consists of …`。
- ≥8 词；禁止以 When / How to / Choosing / Understanding / This article / Here we / Learn / Explore / Discover 开场。
- 不复述标题（标题换个说法再说一遍是最高频低质指纹）；不用 “In today’s fast-changing…” 这类导语。
- 首段 40–60 词直答，不堆超过 2 个无条件修饰词。

### entity（实体）
- 首节出现产品类名词（bolt / nut / screw / washer / anchor / stud / rivet / fastener 及其复数/派生）。
- 品牌名按站点既有 cta / description 口径补，**不新增**未在 `COMPANY-FACTS-SSOT.md` 备案的身份、年限、产能、认证表述。

## 4. 标准锚点批（C）口径

- 正文英文标准锚点 ≥3 个，只能选与该篇产品/工况相符的标准族：ISO / ASTM / DIN / EN / ANSI / ASME / GB / SABS / JIS。
- 不确定具体编号时只写标准族（如 “ISO 898-1 property class” 有出处才写编号；否则写 “property-class standard”）。
- 每补一个锚点要在正文对应句子里有落点，不为凑密度罗列标准号；补散文同时补锚点，避免稀释实体密度。

## 5. 不可越过的红线

- **N2**：结构化数据只描述页面可见内容；无可见价格不输出 price，无真实评价不加 aggregateRating。
- **N10**：不写无出处百分比、市场规模装饰数字；价格只讲结构不讲数字；认证 / 地域 / 署名 / 单证三处同步。
- **N7**：内链锚文本是目标页关键词，不带类目前缀、不带日期；缺目标页就摘锚成纯文本，不新建空壳页、不回退 `/en/` 兜底。
- **§10**：`/xx/` 语种正文内链指向同语种前缀；本次新增链接先确认目标语种页真实存在。
- **§11**：各语种按自身中位线判长度，禁止拿英文长度比 CJK。
- 不碰 `.env`、数据库；不删改他人在途文件；单文件提交，不 `git add -A`。

## 6. 验收闸门（每篇必过）

```bash
python3 scripts/content_gate.py --slug <slug>      # 0 新增 BLOCK
python3 scripts/check-body-lang.py --slug <slug>  # 无串位/半译
python3 scripts/geo_audit.py --slug <slug>        # 分数不降、fq_dropped=0
python3 scripts/check-claims.py                   # 认证/地域/工厂直供口径
```

每批结束：

```bash
python3 scripts/content_gate.py --brief
python3 scripts/check-template-filler.py
python3 scripts/check-money-claims.py
python3 scripts/check-geo-readiness.py
```

## 7. 上线前

- 内容批只在本地改 JSON，**不自动部署**；上线走唯一入口 `scripts/vercel-promote.sh`，先过 `deploy-budget.sh`。
- 核心更新滚动期内不做效果归因；更新结束满一周再看 GSC 排名/点击与 AI 引用位。

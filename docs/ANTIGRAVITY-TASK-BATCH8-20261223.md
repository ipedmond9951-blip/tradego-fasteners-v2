# 第八批任务单（冻结期本地，2026-12-23）

## 目标
只做**AI 可独立闭环**的整改：已核验错配标准号移除、无受控出处的产品/镀层寿命年数降级为定性表述；AI 核定不了的标准事实不硬编，落入待核清单。不追 std 分数，不补未受控候选号。

## 闸门基线（第七批复核后实跑）
- avg 98.0；`<50` 0 / `50-69` 0 / `70-84` 21 / `85+` 414。
- 缺口：std24 / link1（drc 在途）/ fresh1（zim 旧稿）。

## H1 移除已核验错配的 SABS/SANS 1215（2 篇屋面钉）

**核验结论（主 Agent 已联网取证）**：
- `SANS 1215` 是 **混凝土砌块（concrete masonry units / bricks）**标准，不是紧固件标准，也不是盐雾试验标准。盐雾试验对应 `SANS 9227 / ISO 9227`，但该号未在 `products.ts` 受控收录，**本批不得回写**。
- 证据：Agrément SA  masonry 规范引 SANS 1215 为 concrete masonry units；Public Works 招标书把 SANS 1215 用于 concrete paving bricks / kerbs。

**处置**：
- `ibr-nails-sizes-specification-guide`：`corrosion resistance tested by salt spray, commonly 48 hours under SABS 1215` → 去掉 `under SABS 1215`，保留 `salt spray` 中性表述。
- `ibr-roofing-nails-installation-guide`：`coating verification against the SABS 1215 salt-spray rating` → 去掉 `SABS 1215`，改为 `coating verification by salt-spray check` 一类中性说法。
- 同篇另一处 `voids SABS compliance`（模糊合规断言、句子残缺）一并中性化，不挂任何具体号。
- `SANS 10160`（风荷载，Wind Actions）语境正确，**保留**。

## H2 无出处寿命年数降级（产品/镀层/紧固件预期寿命）

**降级对象**：正文中对产品、镀层、紧固件给出的**精确预期寿命年数/年限承诺**，且无受控出处：
- `X–Y years service life`、`X+ year(s) lifespan / roof life`、`years of protection / rust protection`、`lasts X years`、`fail(s) within X years`、`service life of X years`、`coating gives X years`。
- 改法：保留定性对比与环境依赖说明，去掉精确年数。例：`HDG provides 15-25 year service life` → `HDG lasts longer than zinc plating outdoors, with actual duration depending on atmosphere, coating thickness and maintenance`。不得改写出新的年数、寿命保证或排名词。

**保留不动（不要降级）**：
1. 公司年限口径：`factory since 2004`、`export entity established 2022`、`20 years of production`（工厂 2004 投产）——属既有事实表述；若与"20+ years"混用，按首页口径统一为 `factory manufacturing since 2004; export entity established 2022`。
2. 标准修订周期：`standards are revised every 3-5 years`。
3. 合同/物流/货量年限：`framework agreement 2–3 year`、`B/L history over the last 12 months`、`tonnage over 3 years`。
4. 项目/矿山本身寿命：`25-30 year production horizon`（矿山服务年限，非紧固件寿命）。
5. 不带精确年数的相对耐蚀定性句。

**涉及篇目（脚本扫描为准，逐句甄别）**：
`agricultural-machinery-fastener-guide`、`botswana-construction-boom-fastener-import`、`fastener-coating-systems-guide`、`fastener-corrosion-resistance-guide`、`fastener-selection-guide-african-construction`、`kenya-affordable-housing-fasteners-wholesale`、`marine-fasteners-guide`、`marine-outdoor-corrosion-resistant`、`namibia-uranium-mining-fastener-corrosion`、`nigeria-abuja-construction-fastener-standards`、`nylon-nuts-bolts-guide`、`self-drilling-screws-market-demand`、`solar-mounting-hex-bolt-solution-guide`、`solar-panel-mounting-fasteners`、`solar-panel-mounting-fasteners-africa`、`tanzania-sgr-railway-fastener-specifications`、`togo-lome-port-fastener-import-procedure`、`zambia-copper-mining-fasteners-grade-selection-2026`、`zinc-plated-vs-black-phosphate-screws`、`zinc-plated-vs-galvanized`、`ibr-roofing-nails-installation-guide`、`agrifastener-water-infrastructure`、`zim-construction-anchor-bolts-rfq-*`、`zim-construction-anchor-bolts-supplier-*`。

## H3 存疑标准号落待核清单（不擅删、不回写）

把全站文章中**未经受控核定**的 SABS/SANS 号（除已核验的 1195/1052/1215 与确认有效的 153、10160 外）整理进 `docs/SABS-REPLACEMENT-DRAFT-20261222.md` 新增附录：号、篇目数、代表篇目、出现语境。本批**不删除、不替换、不补候选号**；这些归 #40 人工/受控目录核定。

## 明确跳过
- `link`：`drc-kolwezi-fastener-stockist-network-2026`（在途禁改）。
- `fresh`：`zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`（不造假日期）。
- 流程/物流/政策类 std 缺口：维持豁免，不硬凑标准号。
- 在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、上述 drc 文。

## 报告落点
`docs/BATCH8-EXEC-20261223.md`：H1 两处逐条改前→改后；H2 逐篇降级句清单（原句→改后、语种范围）、保留未动的判别说明；H3 待核号清单；全套闸门真实 RC 与数字；备份回滚；仍待人工项。

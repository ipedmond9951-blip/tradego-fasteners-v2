# 第十批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

本批收口全站残留的 **D 类寿命/失效年数承诺**。前两批已降级大部分正文段，本轮要覆盖上两轮漏掉的位置：**表格寿命列、FAQ answer、description/metaDescription、橡胶/塑料/接头等非镀层件、全部 10 语种**。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。

先通读：
1. `docs/CODEX-BATCH9-COMMAND-20261223.md`（五类保留边界、改写纪律、闸门、红线，口径沿用）
2. `docs/BATCH9-EXEC-20261223.md`（上一批已改篇目与未完成清单）
3. `docs/CODEX-BATCH8-COMMAND-20261223.md`（H2 原始定义）
4. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`

## 开工豁免
- 看板占用已由主 Agent 确认，**不要跑** `board check/show/reserve/add/done`；不跑 skill-loop/skillclaw/openclaw 记忆写入；`PermissionError` 直接忽略。
- 冻结期不部署：禁 `git push`/`vercel`/部署脚本/`content_contract.py --write-baseline`；只跑本命令书闸门与逐篇 `content_gate.py`。

## 核心判别：D 类降级，E/A/B/C 类保留（务必逐句读全文，不许按数字批量替换）

### 降级 D 类：挂在紧固件 / 镀层 / 涂层 / 垫圈 / 橡胶塑料件 / 接头 / 材质上的耐久或失效年数
- 例：`HDG lasts 20-40 years`、`316 fasteners 50-80 years in water`、`EPDM washer 15-20 years`、`zinc-plated fails within 2-3 years`、`304 corrodes within 5-10 years near coast`、表格按环境给的 `10-15 / 15-25 / 25+ years` 档位、`vida útil 25+ anos` 指紧固件/件本身时。
- 改写：去掉精确年数，定性为"耐久度取决于大气/土壤/水体暴露、镀层或材质厚度与维护；干燥温和环境更久，沿海/飞溅/酸性/矿山/海水环境更短"。**不得写新年数、寿命保证、排名、头衔词。**

### 保留 E 类：项目 / 电站 / 矿山 / 结构本身的设计或运营年限
- 例：`25-30 year design life of the solar array`、`mine production horizon 25-30 years`、铁路/厂房结构设计年限。
- 若一句里把"项目设计寿命"和"紧固件寿命"混写：只去掉紧固件/镀层那部分年数，项目设计寿命表述保留；分不清就列入报告人工清单，不硬改。

### 保留 A/B/C 类
- A 公司/团队年限：`20+ years experience`、`5+ anos de fabricação`、`10+ anos com equipe de P&D`、`factory since 2004`、`export entity 2022`、`2018-2024 采购经验年份区间`。
- B 标准修订周期：`standards revised every 3-5 years` 及各语种等价句。
- C 合同/物流/货量/产量年限：framework 期限、B/L 12 months、tonnage over 3 years、年产量 `X tonnes per year`、海运天数、维护检查周期 `annually / 2-year mark / 每6个月巡检`。
- 锈蚀比例阈值（`25% surface red rust`）、温度/膜厚等非年数数据保留。

## 本批必须处理的篇目与位置（先清这些，再全站复扫补缺）

### A. 第九批漏网（优先修）
- `fastener-corrosion-resistance-guide`：sec2 表格 **C5 行寿命列 `25+ years`** 仍残留（前 3 行已定性，此行漏改）。
- `fastener-selection-guide-african-construction`：sec2 body/**ru** `выйдут из строя через 5-7 лет в морской среде` 漏改；同篇 sec8 faq4/a/ru 读全文判定。
- `zim-construction-anchor-bolts-rfq-template-corrosion-resistance`：sec2 body/**fr/pt/ru** `ASTM B695, 20-35 ans/anos/лет` 漏改（en/zh 已改）。

### B. 表格 / 选型档位寿命列（D 类，改列不动表结构）
- `galvanized-vs-stainless-steel-fasteners`：sec3 表格 rows[1..3] 第 1/2/3 列 `15-25 / 50+ / 50+`、`5-8 / 20-30 / 40+`、`1-3 / 8-15 / 30+ years`；sec4 body/pt 与 ru 的 `10 anos / 10-25 anos / 25+ anos` 环境档位句。

### C. 镀层 / 材质 / 水环境耐久年数（D 类）
- `agrifastener-water-infrastructure`：sec5 faq2/a 的 en/zh/ru（HDG 20-40、5-10、2-5 年；316 50-80、20-40 年；2205 40-60 年）；保留全生命周期成本比较语境，去年数。
- `stainless-steel-fasteners-304-316`：sec5 faq0/a en/ru `304 corrodes within 5-10 years` 海岸腐蚀年数；ja 段价格数字属存量价格，**不要动**。
- `fastener-galvanic-corrosion-prevention-guide`：sec3 body/ru HDG 85μm 寿命句。
- `frp-grp-composite-fasteners`：sec4 faq1/a/ru GRP `20–30 лет` 户外寿命。
- `zinc-plated-vs-black-phosphate-screws`：sec1 body/zh `镀锌螺丝 2-5 年才明显锈蚀`。
- `agricultural-machinery-fastener-guide`：sec3 faq0/a/ru HDG 55-85μm 寿命年数。
- `carriage-bolts-guide`：sec5 faq6/a/ru、faq3/a/en HDG 户外寿命（读全文确认年数）。
- `egypt-cairo-construction-fastener-wholesale`：sec1 body/en 及各语种 50 年镀层寿命（读全文定位）。
- `mining-equipment-fasteners-zambia-southafrica`：sec5 faq0/a/en 岩栓腐蚀失效年数（读全文判定）。
- `nylon-nuts-bolts-guide`：sec2 faq0/a/ru 户外尼龙件寿命（读全文判定）。
- `fastener-warehouse-management-best-practices`：sec5 body/pt HDG 寿命句（读全文）。
- `self-drilling-screws-market-demand-and-procurement-guide`：sec3 body/pt、ru（读全文定位 HDG 50-75 年承诺）。

### D. 橡胶 / 塑料 / 接头寿命（D 类）
- `roofing-screws-epdm-washer-guide`：sec0 body/pt/ru、sec2 faq0/a en/ru/zh 的 EPDM 垫圈 `15-20 / 10-15 年` 寿命承诺。
- `conveyor-belt-fasteners-tools`：sec5 faq1/a en/zh/ru 硫化接头 3-5 年、机械接头 1-3 年 / 6-18 个月——**接头/输送带件寿命**；若句中同时描述强度百分比（95-100% 等）保留强度数字、去年数。拿不准列人工清单。

### E. 项目寿命与紧固件混写，逐句判定（别误降 E 类）
- `solar-panel-mounting-fasteners-africa`：sec1/sec3 的 `25+ years / 25-30 年设计寿命` 先判是电站设计寿命（E 保留）还是紧固件承诺（D 降级）；sec3 body/pt `Vida útil de projeto: 25+ anos` 按语境判定。
- `solar-panel-mounting-fasteners`：sec4 body/fr/pt/ru 各语种逐句判。
- `tanzania-sgr-railway-fastener-specifications`：sec5 body/ja `25-30 年間` 铁路设施寿命（E，倾向保留），与紧固件承诺区分。
- `marine-fasteners-guide`：sec3 body/ru、ja 读全文判定。

### F. 全站复扫
对 435 篇所有字符串字段（含 table 单元格、faqItems[].a、description、metaDescription、lead、title/subtitle、10 语种）复扫；发现同类 D 年数一并降级。**截断/拿不准/疑似 E 类混写的，写进报告"待人工复核清单"，不硬改、不删节。**

## 改写纪律
- 新句贴合本篇语境，不复制全站通用套话；过 `check-corpus-duplication.py`（≥60 字符句子不得在 8 篇及以上逐字重复）。
- en 改了，其余语种对应年数承诺一并弱化；找不到对应译文只改 en 并注明，不硬译。
- 不删整节、不删既有 FAQ；表格只替寿命单元格，保留结构与其他列；不改正文价格/MOQ/百分比存量（不属本批）。
- 逐字段长度对照：确认只动含寿命承诺的句子，不吞掉同段检验说明/尺寸/材质/标准号。
- 年数挂在标准号下（ISO 1461 / ASTM F2329 / ISO 12944 / ASTM B695 等）：只降年数，标准号保留，去留归 #40。

## 备份
- 文章：`backups/articles-20261223-batch10/`（435 篇）；override：`backups/override-20261223-batch10/`。
- 回滚：
```bash
rm -rf content/articles && cp -R backups/articles-20261223-batch10 content/articles
cp backups/override-20261223-batch10/products.ts.bak src/lib/products.ts
cp "backups/override-20261223-batch10/page.tsx.bak" "src/app/[locale]/page.tsx"
```

## 闸门（改完全跑，必须全 RC=0）
```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
python3 scripts/check-geo-readiness.py --json
python3 scripts/check-corpus-duplication.py
python3 scripts/check-body-lang.py
python3 scripts/check-claims.py
python3 scripts/check-money-claims.py
python3 scripts/check-unsourced-stats.py
python3 scripts/check-publish-cadence.py
python3 scripts/check-site-urls.py
npx tsc --noEmit
# 每篇改动文章：python3 scripts/content_gate.py --slug <slug>，BLOCK=0
```
记录每条闸门真实 RC 与关键数字。**严禁谎报**；卡住写清证据、卡点、已尝试步骤。

## 红线（违反即返工）
1. 冻结至 2026-12-24 00:00：禁 commit/push/vercel/部署脚本；禁 `git add -A`/`git add .`。
2. 不报价、不写计价基准；CTA 统一 WhatsApp +86 159 6340 9951；`/api/quote` 展示价保留。存量价格/MOQ/百分比不在本批，不顺手改。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目；表外候选号不回写；无出处统计/寿命/排名不写。
4. 不制造新套话。
5. 禁改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`；`products.ts`、`page.tsx` 本批不改。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
`docs/BATCH10-EXEC-20261223.md`：逐篇降级句（字段路径、原句→改后、语种）；E/A/B/C 保留判别；待人工复核清单（含混写、拿不准篇目）；全站复扫结论；闸门真实 RC 与数字；备份回滚；仍待拍板项。

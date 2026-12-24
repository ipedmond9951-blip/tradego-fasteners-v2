# 第十一批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

本批继续收口 **D 类寿命/失效年数承诺**，清单来自 `docs/BATCH10-EXEC-20261223.md` 复核附录「复核确认仍未收口的 D 类残留」。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。

先通读：
1. `docs/CODEX-BATCH10-COMMAND-20261223.md`（D/E/A/B/C 判别、改写纪律、闸门、红线，口径沿用）
2. `docs/BATCH10-EXEC-20261223.md` §主 Agent 复核附录（15 组残留清单与字段）
3. `docs/CODEX-BATCH8-COMMAND-20261223.md`（H2 原始定义）
4. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`

## 开工豁免
- 看板已由主 Agent 确认，不跑 `board`/skill-loop/skillclaw/openclaw 记忆写入；`PermissionError` 忽略。
- 冻结期不部署：禁 `git push`/`vercel`/部署脚本/`content_contract.py --write-baseline`；只跑本命令书闸门与逐篇 `content_gate.py`。

## 判别口径（同 BATCH10，不许按数字批量替换，逐句读全文）
- **降级 D 类**：紧固件/镀层/涂层/垫圈/橡胶塑料件/接头/材质在某环境下的耐久、保护、失效年数。去年数，定性为"耐久取决于暴露、镀层/材质厚度与维护；干燥温和更久，沿海/飞溅/酸性/矿山/海水更短"。不写新年数、寿命保证、排名、头衔词。
- **保留 E 类**：项目/电站/矿山/结构本身的设计或运营年限。一句混写时只去紧固件/镀层部分年数，项目设计寿命保留；分不清列人工清单，不硬改。
- **保留 A/B/C**：公司/团队年限（20+ years experience、5+ anos de fabricação、10+ anos P&D、since 2004、2018-2024 经验区间）；标准修订周期（every 3-5 years）；合同/物流/货量/产量年限、海运天数、检查维护周期（annually / 2-year mark / 每 6 个月）；锈蚀比例阈值；温度/膜厚等非年数数据。

## 处理清单（按优先级；先修前两轮漏网）

### P0 前两轮漏网（必须先清）
1. `fastener-corrosion-resistance-guide`：sec2 表格 **C5 行寿命列 `25+ years`** → 定性（前 3 行已是 `Depends on exposure, coating thickness, and maintenance`，此行对齐）。
2. `fastener-selection-guide-african-construction`：sec2 body/**ru** `выйдут из строя через 5-7 лет в морской среде` 降级；faq4/a en/es/zh 对应年限一并核对弱化。

### P1 明确 D 类（逐字段 + 全语种）
3. `roofing-screws-epdm-washer-guide`：sec0 body/pt、ru `15-20 年`；faq2/a/en `around 20 years`；faq2 及其他字段其余语种核对。
4. `agrifastener-water-infrastructure`：sec5 faq2/a en/zh/ru — HDG 20-40 / 5-10 / 2-5 年、316 50-80 / 20-40 年、2205 40-60 年；保留全生命周期成本比较语境，去年数。
5. `stainless-steel-fasteners-304-316`：sec5 faq0/a en/ru `304 corrodes within 5-10 years near coast`；ja 段价格数字属存量价格，**不要动**。
6. `fastener-galvanic-corrosion-prevention-guide`：sec3 body/ru HDG 85μm 寿命句。
7. `zinc-plated-vs-black-phosphate-screws`：sec1 body/zh 镀锌螺丝 `2-5 年才明显锈蚀`。
8. `mining-equipment-fasteners-zambia-southafrica`：sec5 faq0/a/en 岩栓腐蚀失效年数（读全文判定）。
9. `nylon-nuts-bolts-guide`：sec2 faq0/a/ru 户外尼龙件寿命（读全文判定）。
10. `self-drilling-screws-market-demand-and-procurement-guide`：sec3 body/pt、ru HDG 50-75 年承诺。
11. `carriage-bolts-guide`：sec5 faq6/a/ru、faq3/a/en HDG 户外寿命。
12. `egypt-cairo-construction-fastener-wholesale`：sec1 body 各语种 50 年镀层寿命。
13. `fastener-warehouse-management-best-practices`：sec5 body/pt HDG 寿命句。
14. `frp-grp-composite-fasteners`：sec4 faq1/a/ru GRP `20–30 лет` 户外。

### P2 E/D 混写，逐句判定（拿不准转人工清单，不硬改）
15. `solar-panel-mounting-fasteners-africa`、`solar-panel-mounting-fasteners`：区分电站设计寿命（E 保留）与紧固件/镀层承诺（D 降级）；`Vida útil de projeto: 25+ anos` 按语境判定。
16. `tanzania-sgr-railway-fastener-specifications`：sec5 body/ja `25-30 年間` 铁路设施寿命倾向 E 类，与紧固件承诺区分。
17. `marine-fasteners-guide`：sec3 body/ru、ja 读全文判定。

### 全站复扫
对 435 篇所有字符串字段（table 单元格、faqItems[].a、description、metaDescription、lead、title/subtitle、10 语种）复扫；新发现同类 D 年数一并降级。截断/拿不准/疑似 E 混写的写入报告「待人工复核清单」，不硬改、不删节。

## 改写纪律
- 新句贴合本篇语境，不复制全站套话；过 `check-corpus-duplication.py`（≥60 字符句子不得在 8 篇及以上逐字重复）。
- en 改了，其余语种对应年数承诺一并弱化；找不到对应译文只改 en 并注明，不硬译。
- 不删整节、不删既有 FAQ；表格只替寿命单元格；不改正文价格/MOQ/百分比存量。
- 逐字段长度对照：只动含寿命承诺的句子，不吞同段检验说明/尺寸/材质/标准号。
- 年数挂标准号下（ISO 1461 / ASTM F2329 / ISO 12944 / ASTM B695 等）：只降年数，标准号保留。
- **不要为消除 i18n true_leak 而改写无关存量字段**；存量 leak 保持原样，在报告注明归属。

## 备份
- 文章：`backups/articles-20261223-batch11/`（435 篇）；override：`backups/override-20261223-batch11/`。
- 回滚：
```bash
rm -rf content/articles && cp -R backups/articles-20261223-batch11 content/articles
cp backups/override-20261223-batch11/products.ts.bak src/lib/products.ts
cp "backups/override-20261223-batch11/page.tsx.bak" "src/app/[locale]/page.tsx"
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
记录每条闸门真实 RC 与关键数字；逐篇 gate 同时记录 true_leak 数并与备份对比，标明存量/新增。**严禁谎报**；卡住写清证据、卡点、已尝试步骤。

## 红线（违反即返工）
1. 冻结至 2026-12-24 00:00：禁 commit/push/vercel/部署；禁 `git add -A`/`git add .`。
2. 不报价、不写计价基准；CTA 统一 WhatsApp +86 159 6340 9951；`/api/quote` 展示价保留。存量价格/MOQ/百分比不在本批。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目；表外候选号不回写。
4. 不制造新套话。
5. 禁改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`；`products.ts`、`page.tsx` 本批不改。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
`docs/BATCH11-EXEC-20261223.md`：逐篇降级句（字段路径、原句→改后、语种）；E/A/B/C 保留判别；待人工复核清单；全站复扫结论；闸门真实 RC、readiness 分数分布、逐篇 true_leak 存量/新增对比；备份回滚；仍待拍板项。

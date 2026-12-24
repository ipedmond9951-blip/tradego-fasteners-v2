# 第十二批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

承接 BATCH11 未收口清单，继续降级 **D 类寿命/失效年数承诺**。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。

先通读：
1. `docs/CODEX-BATCH11-COMMAND-20261223.md`（D/E/A/B/C 判别、改写纪律、闸门、红线）
2. `docs/BATCH11-EXEC-20261223.md`（上批已收口项与未收口清单）
3. `docs/BATCH10-EXEC-20261223.md` §复核附录（原始 15 组字段定位）
4. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`

## 开工豁免
看板/skill-loop/skillclaw/openclaw 均不跑；冻结期不部署：禁 commit/push/vercel/部署脚本/`content_contract.py --write-baseline`；只跑本命令书闸门与逐篇 `content_gate.py`。

## 执行要求（针对上轮"只定位不改写"的问题）
- **每定位到一篇，就立刻逐字段改写并落盘 JSON，不要把工作停在候选清单阶段。** 按 P0 → P1 → P2 顺序，一轮内尽量多完成篇目；改完一篇跑该篇 gate，再进下一篇。
- 每篇只动含寿命承诺的句子，逐字段长度对照，不吞同段检验说明/尺寸/材质/标准号。
- 法语 `ans`/`ano` 多为介词碎片，正则计数不可靠；必须读句子语义判定，不要误改非年数碎片。

## 判别口径
- **降级 D**：紧固件/镀层/涂层/垫圈/橡胶塑料件/接头/材质在某环境下的耐久、保护、失效年数。去年数，定性为"耐久取决于暴露、镀层/材质厚度与维护；干燥温和更久，沿海/飞溅/酸性/矿山/海水更短"。不写新年数、寿命保证、排名、头衔词。
- **保留 E**：项目/电站/矿山/结构本身的设计或运营年限。混写句只去紧固件/镀层部分；分不清列人工清单，不硬改。
- **保留 A/B/C**：公司/团队年限；标准修订周期；合同/物流/货量/产量年限、海运天数、检查维护周期；锈蚀比例阈值；温度/膜厚等非年数数据。

## 处理清单

### P0（先清）
1. `fastener-selection-guide-african-construction`：sec2 body/**ru** `выйдут из строя через 5-7 лет в морской среде` 降级；faq4/a en/es/zh 对应年限核对弱化（ru/pt/de/ja 上轮已改）。

### P1 明确 D 类（逐字段 + 全语种）
2. `roofing-screws-epdm-washer-guide`：sec0 body/pt、ru `15-20 年`；faq2/a/en `around 20 years`；其余语种 faq 字段核对。
3. `agrifastener-water-infrastructure`：sec5 faq2/a en/zh/ru — HDG 20-40 / 5-10 / 2-5 年、316 50-80 / 20-40 年、2205 40-60 年；保留全生命周期成本比较，去年数。
4. `stainless-steel-fasteners-304-316`：sec5 faq0/a en/ru `304 corrodes within 5-10 years near coast`；ja 段价格数字属存量，**不动**。
5. `fastener-galvanic-corrosion-prevention-guide`：sec3 body/ru HDG 85μm 寿命句。
6. `zinc-plated-vs-black-phosphate-screws`：sec1 body/zh 镀锌 `2-5 年` 锈蚀。
7. `mining-equipment-fasteners-zambia-southafrica`：sec5 faq0/a/en 岩栓腐蚀失效年数（读全文判定）。
8. `nylon-nuts-bolts-guide`：sec2 faq0/a/ru 户外尼龙件寿命（读全文判定）。
9. `self-drilling-screws-market-demand-and-procurement-guide`：sec3 body/pt、ru HDG 50-75 年承诺；author/bio `20+ years` 是 A 类，保留。
10. `carriage-bolts-guide`：sec5 faq6/a/ru、faq3/a/en HDG 户外寿命。
11. `egypt-cairo-construction-fastener-wholesale`：sec1 body 各语种 50 年镀层寿命。
12. `fastener-warehouse-management-best-practices`：sec5 body/pt HDG 寿命句；author/bio 年限保留。
13. `frp-grp-composite-fasteners`：sec4 faq1/a/ru GRP `20–30 лет` 户外。

### P2 E/D 混写，逐句判定（拿不准转人工清单）
14. `solar-panel-mounting-fasteners-africa`、`solar-panel-mounting-fasteners`：区分电站设计寿命（E 保留）与紧固件/镀层承诺（D 降级）；`Vida útil de projeto: 25+ anos` 按语境判定。
15. `tanzania-sgr-railway-fastener-specifications`：sec5 body/ja `25-30 年間` 铁路设施寿命倾向 E，与紧固件承诺区分；author/bio 保留。
16. `marine-fasteners-guide`：sec3 body/ru、ja 读全文判定。

### 全站复扫
435 篇所有字符串字段（table、faqItems[].a、description、metaDescription、lead、title/subtitle、10 语种）复扫；新发现同类 D 年数一并降级。截断/拿不准/疑似 E 混写写入报告「待人工复核清单」，不硬改、不删节。

## 改写纪律
- 新句贴合本篇语境，不复制全站套话；过 `check-corpus-duplication.py`。
- en 改了其余语种一并弱化；找不到对应译文只改 en 并注明，不硬译。
- 不删整节/FAQ；表格只替寿命单元格；不改正文价格/MOQ/百分比存量。
- 年数挂标准号下只降年数，标准号保留。
- 不为消除 i18n true_leak 改写无关存量字段；存量 leak 保持原样并在报告注明。

## 备份
- 文章：`backups/articles-20261223-batch12/`；override：`backups/override-20261223-batch12/`。
- 回滚：
```bash
rm -rf content/articles && cp -R backups/articles-20261223-batch12 content/articles
cp backups/override-20261223-batch12/products.ts.bak src/lib/products.ts
cp "backups/override-20261223-batch12/page.tsx.bak" "src/app/[locale]/page.tsx"
```

## 闸门（全 RC=0）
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
# 每篇改动文章：python3 scripts/content_gate.py --slug <slug>，BLOCK=0；记录 true_leak 并对照备份标存量/新增
```
记录真实 RC 与数字；严禁谎报；卡住写清证据/卡点/已尝试步骤。

## 红线
1. 冻结至 2026-12-24 00:00：禁 commit/push/vercel/部署；禁 `git add -A`/`git add .`。
2. 不报价、不写计价基准；CTA WhatsApp +86 159 6340 9951；`/api/quote` 价保留；存量价格/MOQ/百分比不动。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目；表外候选号不回写。
4. 不制造新套话。
5. 禁改在途三文件；`products.ts`、`page.tsx` 本批不改。
6. 不碰 `.env`/数据库/VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL `/{locale}/` 前缀 + 尾斜杠。
8. `specSheets.ts` github.io 反链不删不迁。

## 报告落点
`docs/BATCH12-EXEC-20261223.md`：逐篇降级句（字段、原句→改后、语种）；E/A/B/C 保留判别；待人工复核清单；全站复扫结论；闸门 RC、readiness 分布、逐篇 true_leak 存量/新增；备份回滚；仍待拍板项。

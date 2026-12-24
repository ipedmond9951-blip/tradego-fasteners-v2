# 第十三批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

本批范围收窄：收口一处跨 9 语种的决策树寿命档位漏网，并复核 BATCH12 待核篇目的剩余语种/字段。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。

先通读：`docs/CODEX-BATCH12-COMMAND-20261223.md`（D/E/A/B/C 判别、纪律、闸门、红线）、`docs/BATCH12-EXEC-20261223.md`（已改字段与待人工复核清单）、`AGENTS.md`、`docs/CONTENT-CONTRACT.md`。

## 开工豁免
看板/skill-loop/skillclaw/openclaw 均不跑；冻结期不部署：禁 commit/push/vercel/部署脚本/`content_contract.py --write-baseline`；只跑本命令书闸门与逐篇 `content_gate.py`。

## 任务 1（主）：`galvanized-vs-stainless-steel-fasteners` sec4 决策树年数档位对齐 en
- **en 已是定性表述**：sec4 body/en 第二段 "The second question is service life and access. A part that can be reached and replaced…; a part sealed inside a structure, welded over, or reachable only with scaffolding is a part where the coating should outlast the structure." 无年数档位，作为基准。
- 其余 9 语种仍残留旧决策档位，需对齐 en 语义、去掉精确年数：
  - `pt`: `<10 anos → galvanizado; 10-25 anos → HDG/304; 25+ anos → 316`
  - `ru`: `Менее 10 лет / 10–25 лет / Более 25 лет`
  - `es`: `<10 años / 10-25 años / 25+ años`
  - `fr`: `Moins de 10 ans / 10 à 25 ans / Plus de 25 ans`
  - `de`: `<10 Jahre / 10-25 Jahre / 25+ Jahre`
  - `zh`: `小于10年 / 10至25年 / 25年以上`
  - `ja`: `10年未満 / 10〜25年 / 25年以上`
  - `hi`: `<10 वर्ष / 10-25 वर्ष / 25+ वर्ष`
  - `ar`: `أقل من 10 سنوات / 10-25 سنة / أكثر من 25 سنة`
- 改法：把"按预期寿命年数档位选材质"改为 en 口径——按**可达性/是否封闭结构/焊接覆盖/是否需脚手架才能更换**判断；耐久表现取决于暴露、镀层厚度与维护。**不写新年数、寿命保证、排名。**
- 保留同段的环境分区（干燥室内/潮湿室外/沿海<5km/海洋浸没）、304/316/316L 牌号、结构载荷与异金属偶合等其他事实；只去年数档位。

## 任务 2：复核 BATCH12 待核篇目剩余语种/字段（有漏网 D 年数才降，没有就记录确认）
逐篇读全 10 语种 + table 单元格 + faqItems[].a + description/metaDescription：
1. `roofing-screws-epdm-washer-guide`：faq2 各语种、sec0 其余字段是否仍有 EPDM 年数。
2. `carriage-bolts-guide`：剩余语种/字段 HDG 户外寿命；faq3/a/en 原句是否找到。
3. `nylon-nuts-bolts-guide`：faq0 全语种户外尼龙件寿命。
4. `solar-panel-mounting-fasteners`、`solar-panel-mounting-fasteners-africa`：全语种/全字段；电站设计寿命（E，如 `Vida útil de projeto: 25+ anos`、`Расчётный срок службы: 25+ лет`、`25–30 年设计寿命`）保留，紧固件/镀层承诺才降级。
5. `tanzania-sgr-railway-fastener-specifications`：其余语种；铁路设施设计寿命 E 保留，夹具/锚栓/镀层年数 D 降级。
6. `marine-fasteners-guide`：其余语种/字段飞溅区 HDG 年数。

## 判别口径（同前）
- **D 降级**：紧固件/镀层/涂层/垫圈/橡胶塑料件/接头/材质在某环境的耐久、保护、失效年数 → 定性为"耐久取决于暴露、镀层/材质厚度与维护"。
- **保留 E**：项目/电站/矿山/结构设计或运营年限；**A** 公司/团队年限；**B** 标准修订周期；**C** 合同/物流/货量/产量年限、天数、检查维护周期；锈蚀比例阈值、温度/膜厚/强度/百分比等非年数数据。
- 混写分不清的列报告「待人工复核」，不硬改、不删节。

## 改写纪律
- 新句贴合本篇语境，不复制全站套话；过 `check-corpus-duplication.py`。
- en 基准不变；其余语种对齐 en 语义，找不到对应可不硬译，注明。
- 不删整节/FAQ；不改正文价格/MOQ/百分比存量；年数挂标准号下只降年数、标准号保留。
- 逐字段长度对照，不吞同段检验说明/尺寸/材质/标准号。
- 不为消除 i18n true_leak 改写无关存量字段；存量 leak 保持原样并注明。

## 备份
- 文章：`backups/articles-20261223-batch13/`；override：`backups/override-20261223-batch13/`。
- 回滚：
```bash
rm -rf content/articles && cp -R backups/articles-20261223-batch13 content/articles
cp backups/override-20261223-batch13/products.ts.bak src/lib/products.ts
cp "backups/override-20261223-batch13/page.tsx.bak" "src/app/[locale]/page.tsx"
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
# 每篇改动文章：python3 scripts/content_gate.py --slug <slug>，BLOCK=0；true_leak 对照备份标存量/新增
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
`docs/BATCH13-EXEC-20261223.md`：任务 1 九语种对齐前后对照；任务 2 各篇复核结论（已降/确认无漏/待人工）；E/A/B/C 保留判别；闸门 RC、readiness 分布、逐篇 true_leak 存量/新增；备份回滚；仍待拍板项。

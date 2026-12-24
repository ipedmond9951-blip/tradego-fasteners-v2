# 第十四批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

收口全站剩余**明确 D 类**：紧固件/镀层/涂层/垫圈/橡胶塑料件/接头/夹子在某环境下的精确耐久、保护、失效年数承诺，降级为定性表述。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。

先通读：`docs/CODEX-BATCH13-COMMAND-20261223.md`（D/E/A/B/C 判别、纪律、闸门、红线）、`docs/BATCH13-EXEC-20261223.md`、`AGENTS.md`、`docs/CONTENT-CONTRACT.md`。

## 开工豁免
看板/skill-loop/skillclaw/openclaw 均不跑；冻结期不部署：禁 commit/push/vercel/部署脚本/`content_contract.py --write-baseline`；只跑本命令书闸门与逐篇 `content_gate.py`。

## 一、明确 D 类，逐篇全字段复核并降级（10 语种 + table 单元格 + faqItems[].a + description/metaDescription）

每篇先读全 10 语种所有嵌套字符串字段、表格、FAQ 答案、description；凡把**镀层/紧固件/夹子/垫圈/橡胶件/材质**与精确年数（含 `1–3 / 2–5 / 2–3 / 5–10 / 8–12 / 8–20 / 10–15 / 20–40 / 25+ / 40+ / 50 / 50–75` 年/ans/anos/años/Jahre/лет/年/वर्ष/سنة）绑定的耐久/防腐/失效承诺，改为定性：**耐久表现取决于大气/土壤/水体/飞溅/酸性/矿山/沿海暴露、镀层或材质厚度与状态、安装与维护；干燥温和环境更久，苛刻环境更短。** 不写新的年数、寿命保证、排名。

| # | slug | 已定位命中（线索，其余语种同字段需自查） |
|---|---|---|
| 1 | `agricultural-machinery-fastener-guide` | sec3 faq0.a.fr `protection anticorrosion de 20 à 40 ans sans entretien`；faq0.a.pt `20 a 40 anos de proteção`；其余语种同 FAQ 自查 |
| 2 | `conveyor-belt-fasteners` | sec5 faq1.a.en clip `usually last 1 to 3 years`；其余语种同 FAQ 自查 |
| 3 | `self-drilling-screws-market-demand-and-procurement-guide` | sec3.body.fr HDG `protection de 50 à 75 ans en ambiance modérée`；其余语种自查 |
| 4 | `fastener-applications-construction-solar-telecom` | sec1.body.zh `为确保25年以上的使用寿命，应使用316不锈钢或热镀锌`；sec1.body.ja `25年以上の寿命を確保`；其余语种自查 |
| 5 | `botswana-fastener-supplier` | sec2.body.ja HDG `40年以上の耐用年数`、电镀锌 `10〜15年以内に劣化`；其余语种自查 |
| 6 | `zinc-plated-vs-black-phosphate-screws` | sec1.body.es `durar entre 2 y 5 años antes de óxido`；sec1.body.pt `2 a 5 anos antes que ferrugem`；其余语种自查 |
| 7 | `telecom-tower-fasteners` | sec2.body.zh HDG `50年以上の防腐寿命`；其余语种自查 |
| 8 | `galvanized-vs-stainless-steel-fasteners` | sec0.body.zh 沿海镀锌螺钉 `2-3年内需要更换`；其余语种同句自查（注意：sec4 决策树 batch13 已改，勿动） |
| 9 | `mining-equipment-fasteners-zambia-southafrica` | sec5 faq0.a.fr 黑钢 `corroder en 2 à 3 ans`；其余语种同 FAQ 自查 |
| 10 | `nigeria-lagos-fastener-import-wholesale-guide` | sec1.body.en `8–20 years of corrosion resistance`；sec1.body.fr/pt/es `8–12 ans/anos`；其余语种自查 |
| 11 | `togo-lome-port-fastener-import-procedure` | sec0.body.fr `protection contre la rouille de plus de 25 ans`；其余语种自查 |
| 12 | `stainless-steel-fasteners-304-316` | sec5 faq0.a.fr 304 沿海 `corrodera en 5 à 10 ans`；其余语种同 FAQ 自查 |

## 二、E/D 混写：只降级绑定到紧固件/镀层的承诺句；项目/结构设计寿命保留；分不清列「待人工复核」，不硬改不删节
- `agrifastener-water-infrastructure` sec2.body.zh：`确保水利工程的使用寿命达到20年，而不是仅仅5年`。工程本体年限属 E；若句子把紧固件/材料等级绑定为 20 年 vs 5 年承诺，拆成"项目按工程设计寿命选型，紧固件耐久取决于暴露、膜厚与维护"，不保留 20/5 年紧固件承诺。
- `zimbabwe-construction-megaprojects-fastener-demand` sec3.body.ja、sec8.body.ja：`設計耐用年数50年`/`50年設計寿命` 挂在镀层/淡水浸没上。区分：结构 50 年设计寿命 E 保留；镀层/紧固件能否撑满 50 年的承诺降为定性。
- `solar-panel-mounting-fasteners-africa` sec1/sec3：batch13 已列人工清单，本批再核一遍；电站设计寿命 E 保留，紧固件/密封件绑定承诺降级。

## 三、明确保留，不得误伤
- **A**：作者/团队经验年限（如 bio `15 ans d'expérience`）、factory since 2004、export 2022、2018–2024 采购经验。
- **B**：标准修订周期 `3–5 years/3-5 年/3〜5 年` 及各语种等价句。
- **C**：检查/维护周期（如 `2 年检查红锈` 的红色锈迹检查节点）、年审、海运天数、货量/年产量、循环次数。
- **E**：项目/电站/矿山/结构设计或运营年限。
- 非年数数据：膜厚（μm）、温度、强度（MPa/等级）、锈蚀比例阈值、盐雾小时、标准号、材质牌号——一律保留。

## 改写纪律
- 新句贴合本篇语境，不复制全站套话；过 `check-corpus-duplication.py`。
- 不删整节/FAQ；不改正文价格/MOQ/百分比存量；年数挂标准号下只降年数、标准号保留。
- 逐字段长度对照，不吞同段检验说明/尺寸/材质/标准号；段落标签 `<p>` 平衡。
- 不为消除 i18n true_leak 改写无关存量字段；存量 leak 保持原样并注明。
- 每定位一篇立刻落盘，不要停在候选清单。

## 备份
- 文章：`backups/articles-20261223-batch14/`；override：`backups/override-20261223-batch14/`。
- 回滚：按目标 slug 恢复 `backups/articles-20261223-batch14/<slug>.json`；勿整目录覆盖共享工作区。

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
# 每篇改动：python3 scripts/content_gate.py --slug <slug>，BLOCK=0；true_leak 对照备份标存量/新增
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
`docs/BATCH14-EXEC-20261223.md`：逐篇改动字段与前后对照；混写篇判定（E 保留 / D 已降 / 待人工）；A/B/C/E 保留判别；闸门 RC、readiness 分布、逐篇 true_leak 存量/新增；备份回滚；仍待拍板项。

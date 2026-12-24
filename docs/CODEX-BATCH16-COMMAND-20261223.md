# 第十六批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

收口 4 篇散点 **D 类**镀层/紧固件/垫圈年数承诺（表格档位 + FAQ 答案 + 多语种）。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。

先通读：`docs/CODEX-BATCH15-COMMAND-20261223.md`（D/E/A/B/C 判别、纪律、闸门、红线）、`docs/BATCH15-EXEC-20261223.md`、`AGENTS.md`。

## 开工豁免
看板/skill-loop/skillclaw/openclaw 均不跑；冻结期不部署：禁 commit/push/vercel/部署脚本/`content_contract.py --write-baseline`。

## 目标 4 篇：逐篇全字段复核（10 语种 + 表格单元格 + faqItems[].a + description/metaDescription）

凡把**镀层/紧固件/垫圈/夹子/橡胶件**与精确年数（`1 / 2–5 / 15–25 / 25` 年/ans/anos/años/Jahre/лет/年/वर्ष/سنة）绑定的耐久、防腐、失效承诺，改为定性：**耐久取决于大气/土壤/水体/飞溅/酸性/矿山/沿海暴露、镀层或材质厚度与状态、表面处理与维护；干燥温和环境更久，苛刻环境更短。** 不写新年数、寿命保证、排名。

| # | slug | 已定位线索（其余语种/表格/FAQ 同字段自查） |
|---|---|---|
| 1 | `fastener-selection-guide-african-construction` | sec7 表格 ar：`عمر طلاء HDG في المناطق الساحلية: 15-25 سنة`（沿海 HDG 涂层寿命 15–25 年）；核对 sec7 表格其余 9 语种同档位。另核 sec8 faq4.es 句尾是否带镀锌件年数承诺。 |
| 2 | `nuts-bolts-glossary-terminology` | sec5 faq0.a.ja：`5µm 电镀锌 8.8 级螺栓在海岸环境 1 年内生锈`；核对该 FAQ 其余 9 语种。注意 sec3 ja「检查记录至少保管 5 年」是 C 类留存周期，**保留**。 |
| 3 | `solar-mounting-hex-bolt-solution-guide` | sec4 faq2.a.ar：`هدف العمر الافتراضي 25 سنة من الطلاء`（涂层 25 年设计寿命目标）；核对该 FAQ 其余语种。若主语是电站/系统设计寿命则 E 保留，涂层/紧固件绑定承诺降级。 |
| 4 | `washer-types-applications` | sec5 faq1.a.ja/hi/ru/de：普通电镀锌垫圈沿海 1–2 km 内 `2–5 年/2–5 वर्ष/2–5 лет/2–5 Jahre` 出红锈；核对该 FAQ 其余 6 语种。 |

## 判别口径（同前）
- **D 降级**：镀层/涂层/紧固件/垫圈/橡胶塑料件/接头在某环境的耐久、保护、失效年数。
- **E 保留**：项目/电站/矿山/结构设计或运营年限（主语须是工程本体）。
- **A 保留**：作者/团队/工厂经验年限、factory since 2004、export 2022、2018–2024 采购经验。
- **B 保留**：标准修订周期 3–5 年及等价句。
- **C 保留**：检查/维护/记录留存周期、合同/框架协议年限、海运天数、货量/年产量、循环次数、距海公里数。
- 非年数数据：膜厚 μm、温度、强度 MPa/等级、锈蚀比例阈值、盐雾小时、标准号、材质牌号、成本倍数——一律保留。
- 混写分不清列「待人工复核」，不硬改不删节。

## 改写纪律
- 新句贴合本篇语境，不复制全站套话；过 `check-corpus-duplication.py`。
- 不删整节/FAQ；不改正文价格/MOQ/百分比存量；年数挂标准号下只降年数、标准号保留。
- 逐字段长度对照，段落 `<p>` 标签平衡；不吞同段检验说明/尺寸/材质/标准号。
- 不为消除 i18n true_leak 改写无关存量字段；存量 leak 保持原样并注明。
- 每定位一篇立刻落盘，不要停在候选清单。

## 备份
文章：`backups/articles-20261223-batch16/`；override：`backups/override-20261223-batch16/`。回滚：按目标 slug 单篇 `cp` 恢复，勿整目录覆盖共享工作区。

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
2. 不报价、不写计价基准；CTA WhatsApp +86 159 6340 9951；存量价格/MOQ/百分比不动。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目；表外候选号不回写。
4. 不制造新套话。
5. 禁改在途三文件；`products.ts`、`page.tsx` 本批不改。
6. 不碰 `.env`/数据库/VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL `/{locale}/` 前缀 + 尾斜杠；`specSheets.ts` github.io 反链不删不迁。

## 报告落点
`docs/BATCH16-EXEC-20261223.md`：逐篇改动字段与前后对照；混写篇判定（E 保留 / D 已降 / 待人工）；A/B/C/E 保留判别；闸门 RC、readiness 分布、逐篇 true_leak 存量/新增；备份回滚；仍待拍板项。

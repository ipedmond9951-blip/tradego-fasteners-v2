# 第十五批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

收口单篇残留 **D 类**镀层年数承诺。仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。

先通读：`docs/CODEX-BATCH14-COMMAND-20261223.md`（D/E/A/B/C 判别、纪律、闸门、红线）、`docs/BATCH14-EXEC-20261223.md`、`AGENTS.md`。

## 开工豁免
看板/skill-loop/skillclaw/openclaw 均不跑；冻结期不部署：禁 commit/push/vercel/部署脚本/`content_contract.py --write-baseline`。

## 目标篇目（仅此一篇）
`zim-construction-anchor-bolts-rfq-template-corrosion-resistance`

### 已定位 D 类漏网（sec2.body）
- **ar** 第一段：HDG ASTM F2329 `عمر خدمة يزيد عن 30 عاماً في البيئات الجوية النموذجية`（典型大气环境 30 年以上使用寿命承诺）→ 降级。
- **ar** 第二段：机械镀锌 ASTM B695 `20-35 سنة` → 降级。
- **ja**：机械镀锌 `機械的めっき（ASTM B695、20〜35年）` → 降级。
- **de**：机械镀锌 `mechanisches Verzinken (ASTM B695, 20–35 Jahre)` → 降级。
- **hi**：机械镀锌 `यांत्रिक गैल्वनाइजिंग (ASTM B695, 20-35 वर्ष)` → 降级。

### 改法
对齐英文基准 `sections[2].body.en`：`The cited ASTM F2329 reference does not assign a site life; durability depends on atmospheric exposure, coating thickness and maintenance; dry, mild locations are generally less demanding than coastal or acidic sites.`
- 去掉挂在 HDG/机械镀锌上的精确年数；改为定性：**耐久取决于大气/土壤/水体/飞溅/酸性/矿山/沿海暴露、镀层或材质厚度与状态、表面处理与维护；干燥温和环境更久，苛刻环境更短。**
- 保留标准号 ASTM F2329、ASTM B695、A2/A4、316(A4)、3–5 倍成本倍数（价格倍数非年数）、牺牲阳极、异金属偶合、膜厚批次核查等事实。
- 其余 10 语种（en/zh/es/fr/pt/ru）该段已为定性表述，复核一遍确认无漏网年数；表格单元格、FAQ、description/metaDescription 一并核查。

## 判别口径（同前）
- **D 降级**：镀层/涂层/紧固件/垫圈/橡胶件在某环境的耐久、保护、失效年数。
- **保留**：A 公司/团队年限；B 标准修订周期；C 检查/维护周期、合同/物流年限；E 项目/结构设计寿命；膜厚 μm、温度、强度、百分比、标准号、材质牌号、成本倍数。
- 混写分不清列「待人工复核」，不硬改不删节。

## 改写纪律
- 新句贴合本篇语境，不复制全站套话；过 `check-corpus-duplication.py`。
- 不删整节/FAQ；不改正文价格/MOQ/百分比存量；逐字段长度对照，段落 `<p>` 标签平衡；不吞同段检验说明/尺寸/材质/标准号。
- 不为消除 i18n true_leak 改写无关存量字段。

## 备份
文章：`backups/articles-20261223-batch15/`；override：`backups/override-20261223-batch15/`。回滚：`cp backups/articles-20261223-batch15/zim-construction-anchor-bolts-rfq-template-corrosion-resistance.json content/articles/`。

## 闸门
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
python3 scripts/content_gate.py --slug zim-construction-anchor-bolts-rfq-template-corrosion-resistance
```
记录真实 RC；卡住写清证据/卡点。

## 红线
1. 冻结至 2026-12-24 00:00：禁 commit/push/vercel/部署；禁 `git add -A`/`git add .`。
2. 不报价、不写计价基准；CTA WhatsApp +86 159 6340 9951；存量价格/MOQ/百分比不动。
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目。
4. 禁改在途三文件；`products.ts`、`page.tsx` 本批不改。
5. 不碰 `.env`/数据库/VPS/云主机/独服；不新增发信/爬取/代理进程。
6. 站内 URL `/{locale}/` 前缀 + 尾斜杠；`specSheets.ts` github.io 反链不删不迁。

## 报告落点
`docs/BATCH15-EXEC-20261223.md`：5 字段前后对照；其余语种复核结论；闸门 RC、readiness、true_leak 存量/新增；回滚命令；待拍板项。

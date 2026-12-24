# 第九批整改 · 派给 Codex 的死命令（冻结期本地，2026-12-23）

本批是第八批 H2 的**补漏收口**。第八批降级了正文段寿命承诺，但主 Agent 独立复核发现：**表格单元格、FAQ answer、description/metaDescription/lead 字段、部分正文多语种**里仍残留 D 类（镀层/紧固件/涂层/腐蚀失效的精确年数寿命承诺）。本批只清这一类，其余一律不动。

仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`。先通读：
1. `docs/CODEX-BATCH8-COMMAND-20261223.md`（五类保留边界、改写纪律、闸门、红线，口径沿用）
2. `docs/BATCH8-EXEC-20261223.md`（第八批已做范围与闸门结果）
3. `docs/GEMINI-ANTIGRAVITY-BRIEF-20261222.md`（项目定位、JSON 字段、红线）
4. `AGENTS.md` 与 `docs/CONTENT-CONTRACT.md`

## 开工豁免（先于一切本地技能/交接簿规则）

- 看板占用已由主 Agent 确认，**不要跑** `board check/show/reserve/add/done`；不属 TradeBrain 获客/CRM/邮件/社媒链路。`PermissionError`/路径不可写直接忽略，不停摆。
- 不跑 skill-loop route/close、skillclaw 轨迹、openclaw 记忆写入；仓库外写不进去忽略。
- 工作边界仅限本仓库。冻结期不部署：不 `git push`、不跑 `vercel`/部署脚本、不 `content_contract.py --write-baseline`；只跑本命令书闸门与逐篇 `content_gate.py`。

## 任务：把残留 D 类寿命年数全部降级（逐句甄别，严禁误伤）

### 降级对象（D 类，无受控出处的精确寿命/失效年数承诺）
- 产品/镀层/紧固件/涂层的预期寿命、保护年限、锈穿/失效时间：`X years service/lifespan/protection`、`last X years`、`fails/replacement within X years`、`coating gives X years`、`耐用 X 年`、`X 年寿命`、`X лет срок службы`、`X anos de vida útil`、`X ans de durée` 等任意语种等价说法。
- 去掉精确年数，改成定性表述，沿用第八批已用句式：**耐久度取决于大气环境、镀层厚度与维护；干燥温和环境更久，沿海/飞溅/酸性/矿山环境更短**。不得写出新的年数、寿命保证、排名或头衔词。
- **必须逐字段扫到这些上一轮漏掉的位置**（不只 sections[].body 正文）：
  - 表格单元格 `sections[].table.rows[r][c]`（寿命列）
  - `faqItems[].a` / `faqItems[].q` 的全部 10 语种
  - `description`、`metaDescription`、`lead`、`sections[].title`/`subtitle`
  - 正文 en/es/fr/de/pt/ru/zh/ja/hi/ar 全部语种对应句

### 主 Agent 已核出的残留代表（先清这些，再全站复扫）
- `fastener-corrosion-resistance-guide`：sec2 表格 rows[0..3][3] 寿命列 `10-15 years / 15-25 years / 15-25 years / 25+ years`。
- `solar-mounting-hex-bolt-solution-guide`：`description/en`、`sections[0].body/en`、`metaDescription/en` 三处 `25+ year service lives without maintenance`；核对其余语种是否有等价年数承诺，一并弱化。
- `marine-fasteners-guide`：sec2 body/en `15-25 years in mild marine environment` 类表述；pt/ru 对应句核对。
- `marine-outdoor-corrosion-resistant-bolts-guide`：sec3 body/en+zh、sec4 body/en、sec5 faqItems[0].a 的 fr/pt/ru/zh/ja 仍有 `50-70 / 25-50 / 10-25` 与 `15-25 年` 承诺；en/pt/其他语种逐一核对补降。
- `fastener-selection-guide-african-construction`：sec2 body/fr `5-7 ans`、sec5 body/fr+pt `2-3 年/anos` 户外失效时间。
- `kenya-affordable-housing-fasteners-wholesale`：sec1 body/en+pt `unprotected steel within 2-3 years` 腐蚀失效时间。
- `zinc-plated-vs-galvanized`：sec2 body/en `require replacement within 2-3 years`。
- `zim-construction-anchor-bolts-rfq-template-corrosion-resistance`：sec2 body en/fr/pt `ASTM B695, 20-35 years`；sec5 faqItems[1].a/en `30+ years`。
- `zim-construction-anchor-bolts-supplier-evaluation-corrosion-resistance`：sec6 faqItems[1].a fr/pt/ru `20-40 ans C3 / 10-20 ans C4`；en 核对。
- 上列篇目之外，对全站 435 篇同类字段做一次复扫，发现同类 D 类年数一并降级；拿不准的列入报告人工复核，不硬编。

### 必须保留不动（A/B/C/E 类，降错即返工）
1. **A 公司/团队年限**：`20+ years experience`、`10+ years Africa supply`、`factory since 2004`、`export entity 2022`、`20 years production`。
2. **B 标准修订周期**：`standards revised every 3-5 years` 及其各语种等价句。
3. **C 合同/物流/货量/年产量年限**：`framework 2-3 year`、`last 12 months B/L`、`tonnage over 3 years`、`annual output X tonnes per year`、`freight transit X days`（天不是年）等。
4. **E 项目/矿山本身寿命**：`25-30 year production horizon`、矿山/设施运营周期、`production life of the mine`。
5. 不带精确年数的相对耐蚀定性句；锈蚀比例阈值（如 `25% surface red rust`）；检查/维护周期（如 `check at the 2-year mark`、`inspect annually`）属维护建议，保留。
6. 年数若挂在标准号下（ISO 1461 / ASTM F2329 / ISO 12944 / ASTM B695 等）：本批只降年数承诺，**标准号去留归 H3/#40，不擅删**。

### 改写纪律
- 新句贴合本篇语境，不复制全站通用套话；过 `check-corpus-duplication.py`（≥60 字符句子不得在 8 篇及以上逐字重复）。
- en 改了，其余语种对应句年数/承诺一并弱化；找不到对应译文只改 en 并在报告注明，不硬译。
- 不删整节、不删既有 FAQ、不改 products.ts 事实字段；表格只替换寿命单元格的年数，保留表结构与其他列。
- 逐字段长度对照：降级句不得把同段其他检验说明/尺寸/材质整段吞掉（第八批曾出现 CJK 句界误整段替换，已回滚重修；本批务必逐字段比对前后长度，确认只动含寿命承诺的句子）。

## 备份（主 Agent 已存本批基线）
- 文章目录：`backups/articles-20261223-batch9/`（435 篇）；override：`backups/override-20261223-batch9/`。
- 回滚：
```bash
rm -rf content/articles && cp -R backups/articles-20261223-batch9 content/articles
cp backups/override-20261223-batch9/products.ts.bak src/lib/products.ts
cp "backups/override-20261223-batch9/page.tsx.bak" "src/app/[locale]/page.tsx"
```

## 闸门（改完全跑，必须全 PASS；不过自己修到过）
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
记录每条闸门真实 RC 与关键数字（均分、分段、剩余缺口、重复句、污染数）。**严禁谎报**；卡住写清证据、卡点、已尝试步骤。

## 红线（违反即返工，无例外）
1. 冻结至 2026-12-24 00:00：禁 `commit`/`push`/`vercel`/部署脚本；禁 `git add -A`/`git add .`，只按需 add 自己改的文件。
2. 不报价、不写计价基准（单价、按支/只/吨、价格区间、MOQ 入正文数字）；CTA 统一 WhatsApp +86 159 6340 9951；`/api/quote` 展示价保留。**存量价格/MOQ/百分比断言不在本批范围，不要顺手改。**
3. 标准号/尺寸/材质/镀层只取 products.ts 已确证条目；表外候选号不得回写；无出处统计/寿命/排名/"leading/best/trusted" 不写。
4. 不制造新套话；不回填全站通用声明。
5. 禁改在途三文件：`scripts/geo-inject.py`、`docs/content-contract-backlog.md`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`；`src/lib/products.ts`、`src/app/[locale]/page.tsx` 本批不改。
6. 不碰 `.env`、数据库、任何 VPS/云主机/独服；不新增发信/爬取/代理进程。
7. 站内 URL 一律 `/{locale}/` 前缀 + 尾斜杠；无双斜杠、裸域、缺语种前缀。
8. `specSheets.ts` 的 github.io 反链不删不迁。

## 报告落点
`docs/BATCH9-EXEC-20261223.md`：逐篇降级句（字段路径、原句→改后、语种）；保留判别说明（哪些 A/B/C/E 句被保留）；全站复扫结论；全套闸门真实 RC 与数字；备份回滚；仍待人工拍板项。

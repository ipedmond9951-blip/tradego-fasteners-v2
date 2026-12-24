# GEO/SEO 整改基线与本轮状态（2026-12-17）

**仓库**：`/Users/zhangming/workspace/tradego-fasteners-v2`
**触发**：抖音 Yiwei怡玮-SEO 视频三点（见 `docs/GEO-REMEDIATION-VIDEO-20261217.md`）
**基线快照**：`docs/geo-remediation-20261217/readiness-baseline.json`
**整改清单**：`docs/geo-remediation-20261217/worklist.csv`
**回滚备份**：`backups/articles-20261217-baseline/`（435 篇文章整目录副本）

---

## 1. 冻结基线（只读闸门，改前）

| 指标 | 数值 | 口径 |
|---|---|---|
| 文章总数 | 435 | `content/articles/*.json` |
| GEO 均分 | 93.9 | `check-geo-readiness.py` |
| 分布 | <50: 1 ／ 50–69: 20 ／ 70–84: 31 ／ 85+: 383 | 同上 |
| 有缺口文章 | 111 / 435 | 至少命中一项闸门缺口 |

### 缺口分布（全局）

| 缺口 | 篇数 | 闸门判据（`check-geo-readiness.py`） |
|---|---|---|
| faq | 85 | `faqItems` 总数 ≥3；本批 85 篇 **FAQ 均为 0 条**（无 1–2 条的中间态） |
| std | 31 | 正文英文出现 ≥3 个标准族锚点（ISO/ASTM/DIN/EN/ANSI/ASME/GB/SABS/JIS） |
| entity | 29 | 正文/cta/description 含 TradeGo，且首节出现产品类名词 |
| lead | 20 | 首句 ≥8 词、非 When/How to/Choosing 等开场、无营销形容词、不复述标题 |
| link | 1 | 正文英文内链 ≥3 |
| fresh | 1 | `updated` 距 `date` ≤180 天 |
| src / dup | 0 | 均可核来源 URL 齐备；库内无重复长句 |

### lead 20 篇细分（首句失败原因）

- 14 篇：开场词命中导航/条件式（When… / Choosing… / Understanding…）
- 6 篇：首句为短钩子（<8 词），不构成定义式答案
- 0 篇：营销形容词触发

### entity 29 篇细分

- 13 篇：正文 / cta / description 三处均未出现 TradeGo
- 15 篇：首节缺产品类名词（bolt/nut/screw/washer/anchor/stud/rivet/fastener）

---

## 2. 本轮已完成（安全、可复核）

### 2.1 内链缺口修复（link：1 → 0）

- 文章：`drc-kolwezi-fastener-stockist-network-2026`
- 动作：英文第三节正文补 1 条内链 → `/en/industry/beira-to-lubumbashi-last-mile-fastener-logistics-2026/`（目标文章已存在，锚文本为目标关键词，不带日期/类目前缀）
- 闸门复核：
  - `check-geo-readiness.py`：全局 `link` 缺口已从清单消失
  - `geo_audit.py --slug …`：`fq_dropped=0`，无新增掉分
  - `check-body-lang.py --slug …`：语种污染 0 处
  - `content_gate.py --slug …`：✅ 无新增 BLOCK（存量 WARN 见 §4）
- 改动范围：仅该 JSON 的 1 个英文段落；未触碰其他文件。

### 2.2 基线与清单落盘

- 冻结 readiness 快照、按缺口分组的 `worklist.csv`（含每条缺口的修复口径）。
- 文章整目录备份到 `backups/articles-20261217-baseline/`，可整目录回退。

---

## 3. 排队待内容模型处理（本轮不擅自生成）

以下缺口属于**事实敏感的内容撰写**，按 N2/N10 与规范 04 的要求，必须由内容模型（千问管线 · Gemini 标准）基于文章既有事实撰写，脚本只做落库与闸门校验，不在本地凭模板编造标准号、牌号、百分比。

| 缺口 | 篇数 | 处理要点 | 摄入格式 |
|---|---|---|---|
| faq | 85 | 每篇补 `section.faqItems` ≥3 条；Q 用买家真实问句，A 先结论后条件，40–80 词；10 语种对齐 | `faq_add.py` 的 `patch.json`（见 CONTENT-BRIEF.md） |
| lead | 20 | 首句改为定义式（… is / are / means / refers to），≥8 词；去掉 When/Choosing 开场与短钩子；不复述标题 | 内容模型回写首节 `body[en]`，其余语种同步 |
| entity | 29 | 首节补产品类名词；品牌名按既有 cta/description 口径，不新增未证实的身份表述 | 随 lead 批一起回写 |
| std | 31 | 只补与该篇产品/工况**相符**的真实标准族；不确定就只写标准族不写编号 | 正文英文补锚点，留痕 dataSource |
| fresh | 1 | `zim-construction-anchor-bolts-…`：date 2026-06-19，updated 缺省，181 天临界。**仅在内容实际改动后回填 `updated`**，不空改日期 | 随对应篇内容改动一起处理 |

> 排队清单与逐篇修复口径见 `worklist.csv`；撰写约束与闸门顺序见 `CONTENT-BRIEF.md`。

---

## 4. 存量红点（非本轮引入，单列跟踪）

- **claims（N3 口径）**：`products/[slug]/page.tsx:50-52` 三处 “Factory Direct / 工場直送 / Direkt ab Werk” 触发 `check-claims.py` 工厂直供过界表述。属模板层 P2，需单独一轮改 UI 文案并同步 llms.txt。
- **money-claims**：439 处金额断言 / 38 篇；其中价格语义上下文仅 1 篇，其余为关税、港口、清关程序类文章的税率/费用数字，需逐篇核对出处，不在本轮 GEO 内容批内处理。
- **body-size WARN**：存量老文章英文正文 <1600 词（按 WARN 计，非 BLOCK）。
- **heading i18n WARN**：部分文章小节标题只写了 en，其余语种标题缺位。
- **跨语种内链（§10）**：部分老文章 zh 正文仍指向 `/en/...` 链接；本轮只在英文段内补链，未回改存量 zh 锚点，列入内链专项。

---

## 5. 复核命令（每篇 / 每批）

```bash
# 单篇
python3 scripts/content_gate.py --slug <slug>
python3 scripts/check-claims.py
python3 scripts/check-body-lang.py --slug <slug>
python3 scripts/geo_audit.py --slug <slug>

# 每批结束
python3 scripts/content_gate.py --brief
python3 scripts/check-template-filler.py
python3 scripts/check-money-claims.py
python3 scripts/check-geo-readiness.py
```

## 6. 回滚方式

- 文章 JSON 改动：用 `backups/articles-20261217-baseline/` 对应文件覆盖回 `content/articles/`。
- 本轮唯一代码侧改动是 1 篇文章的英文内链；如复核不通过，直接从备份还原该文件即可。
- 未触碰 `.env`、数据库、未提交的 `scripts/geo-inject.py` 与 `docs/content-contract-backlog.md`（他人在途改动保持原样）。

# spam update 整改执行报告（2026-12-20）

> 上游判断：`docs/SPAM-UPDATE-20261220.md`（结论：本次 spam update 对站点无可见影响，但站点具备
> *scaled content abuse* 画像）。本文件记录据此落地的整改动作、实测数字、取舍与回滚。
> 管线口径已同步写进 `docs/geo-remediation-20261217/CTR-PIPELINE-BRIEF-20261219.md` 的 §P0 硬约束。

## 0. 一句话结果

四件事全部落地：**发布节奏闸门上线、跨篇套话清掉 35,302 词（271 篇 → 0 篇命中）、14 篇模板文摘出索引、
3 个零点击高曝光页按首段公式重写**。全部是本地改动，**未部署**（部署冻结到 12-24，见 §5）。

---

## 1. P0 · 发布节奏闸门（新增，防复发）

新增 `scripts/check-publish-cadence.py`，三条硬线：单日 ≤20 篇、任意连续 7 天 ≤60 篇、单篇同时进索引
的语种 ≤3 个（语种按"本地语正文去标签 ≥800 字符"判定，空壳语种不计——否则会把 noindex 空壳误判成爆发）。

```
$ python3 scripts/check-publish-cadence.py
发布节奏闸门：扫描 3 个上线日（最近 14 天）
PASS 无单日超限、无周窗口超限、无单日多语种爆发

$ python3 scripts/check-publish-cadence.py --all     # 全量回看
FAIL 4 项：2026-11-23 26 篇 / 2026-12-04 149 篇 / 两个周窗口 151、152 篇
```

最近 14 天已经合规（只有 12-07、12-11、12-14 三个上线日）；全量回看命中的 4 项就是历史那两次爆发，
属于既成事实，不进整改范围，作为基线留档。

排期前可预演：`python3 scripts/check-publish-cadence.py --plan 30`（把拟发篇数按今天计入再判断）。

## 2. E3 · 跨篇套话清理（本次主体）

### 2.1 清之前的真实规模

把 435 篇的英文正文按句切分、去标签后跨篇比对：

- **31 条长句（≥60 字符）在 15~143 篇文章里逐字完全相同**；
- 合计 **2,056 个"句×篇"实例**，涉及 **271 篇文章**（62%）；
- 最重的一篇 63.4% 的英文正文由这些句子构成。

注意：`check-template-filler.py` 当时报的是 **0 篇模板文**——它只看单篇内部的重复与固定指纹句，
**跨篇重复完全看不见**。这就是为什么这批内容一路过了闸门。

### 2.2 处置方式与理由

不是"换个说法再说一遍"，而是**直接删**：

- 换说法只是把重复挪个位置，跨篇比对照样命中；
- 这些句子本身没有增量信息（"Standardized specifications that travel across projects reduce training
  time…" 这类采购常识），删掉对读者无损。

安全边界（脚本 `scripts/deboilerplate.py`）：

| 规则 | 说明 |
|---|---|
| 只动英文正文 | 其它语种多为 noindex 摘要，不碰，避免破坏译文对应关系 |
| 套话占比 >30% 的文章跳过 | 删完会变薄文，这类必须整篇重写（见 §3），不许靠删句凑过闸门 |
| 含标准号/量化事实的句子保留 2 篇 | 如 "ISO 898-1 / ISO 3506-1…" 保留在最老两篇，避免有用信息整站消失 |
| 信任类声明保留指定落点 | "20 years of production…" 保留在 `africa-fastener-market-opportunities-2026` |
| 默认 dry-run | `--apply` 才写盘，写盘前整目录备份 |

### 2.3 清之后

| 指标 | 整改前 | 整改后 |
|---|---|---|
| 跨篇重复句（≥15 篇） | 31 条 | **0 条** |
| 跨篇重复句（≥8 篇） | 31 条 | **0 条** |
| 重复段（≥5 篇） | 3 条 | **0 条** |
| 模板文（占比 >30%） | 14 篇 | **0 篇**（其中 14 篇已摘索引，见 §3） |
| 英文正文总词数 | 510,535 | 475,233（净减 35,302，−6.9%） |
| 改动文件数 | — | 275 篇 |

命中率修正记录：首轮脚本因 `re.escape` 在 Python 3.7+ 不再转义空格，导致**夹了 `<a>` 标签的句子全部匹配不上**
（"Related resources: …" 这类 143 篇的块就是漏网的），且词间只允许一层标签，连续锚点也会失败。两处已修，最终以
"≥8 篇重复句 = 0" 为准。

## 3. E2/E3 残留 · 14 篇模板文摘出索引

阈值内删干净的代价是这 14 篇会被删空（57% 正文是套话），所以单独处置：

| slug | 套话占比 | 英文词数 | 近 30 天展现 |
|---|---|---|---|
| algeria-fastener-market-complete-guide | 57.8% | 631 | 0 |
| egypt-fastener-market-complete-guide | 57.8% | 631 | 0 |
| senegal-fastener-market-complete-guide | 57.8% | 631 | 11 |
| ethiopia-fastener-market-complete-guide | 57.7% | 633 | 0 |
| tanzania-fastener-market-complete-guide | 57.5% | 635 | 0 |
| morocco-fastener-market-complete-guide | 55.8% | 654 | 0 |
| cameroon-fastener-market-complete-guide | 54.7% | 667 | 0 |
| washer-types-applications | 55.6% | 656 | 1 |
| self-tapping-screws-guide | 53.1% | 688 | 0 |
| carriage-bolts-specifications | 39.8% | 769 | 1 |
| solar-panel-mounting-fasteners | 38.9% | 939 | 0 |
| conveyor-belt-fasteners-tools | 37.5% | 974 | 0 |
| kenya-fastener-market-case-study | 36.3% | 903 | 0 |
| south-africa-fastener-market-case-study | 33.7% | 863 | 0 |

**决定：先摘索引，不硬凑字数。**

- 依据：这 14 篇近 30 天合计 13 次展现、0 点击。把 630 词模板文补到 1200 词，只会把"薄 + 模板"变成"厚 + 模板"，
  正是这次要停的动作。
- 实现：`src/lib/articles.ts` 新增 `indexable?: boolean`，`isIndexableForLocale()` 里一行判断。
  因为页面 `robots`、`sitemap`、`hreflang` 三处都走这个函数，摘索引是**三处同步**的（指向 noindex 的 hreflang
  是明确冲突信号）。
- 页面仍可访问：对外邮件、报价单里引用不受影响。
- 恢复：把那篇 JSON 里的 `"indexable": false` 删掉或改 `true`，重写完成一篇恢复一篇。

## 4. E1 · 三个高曝光零点击页按首段公式重写

只动了 `title.en` / `metaDescription.en` / 首段，其它语种与正文结构不动。

| 页面 | 目标查询（近 30 天） | 标题 before → after | 首段 |
|---|---|---|---|
| `/en/industry/ibr-roofing-nails-installation-guide/` | ibr nails 47 展现 / 位置 2.9 / 0 点击 | `IBR Roofing Nails: Length by Sheet, Purlin Spacing` → **`IBR Roofing Nails: SABS 1195 Sizes, Length per Sheet`** | 原首段是"撒哈拉以南非洲建设活动持续增长"式开场 → 改为定义句（20 mm 头径 / 3.15 mm 10 号杆 / 400 MPa / SABS 1195 / SABS 1215）+ 长度算法 |
| `/en/industry/roofing-screws-epdm-washer-guide/` | corrugated roof washers 61 展现 / 位置 23 / 0 点击 | `EPDM Roofing Washers: Corrugated Roof Sealing Guide` → **`Corrugated Roof Washers: EPDM Sizes and Screw Length`** | 标题与查询原词对齐（原词只在 description 里出现） |
| `/en/industry/lagos-industrial-fasteners/` | oil and gas project fastener supplier nigeria 28 展现 / 位置 6.3 / 0 点击 | `Lagos Industrial Fasteners: Construction and Oilfield Supply` → **`Oil and Gas Project Fastener Supplier in Nigeria \| Lagos`** | 原首段是"This guide explains how buyers source…"（元叙述）→ 改为"我们供什么（A193 B7 + A194 2H / A325 / HDG 锚栓）、走哪个港（Apapa / Tin Can）、单据（MTC + 尺寸报告 + 箱唛批号）" |

首段口径按 `seo-geo-site-spec/references/04-content-quality-geo.md`：第一个 `</p>` 之前 60–80 词内完成
"是什么 + 给谁 + 一个可核实硬事实"，禁止复述标题。三篇实测 71 / 78 / 71 词，`geo_audit.py` 复核
`def=1`、`q_ok=1.0`。

顺带处理：IBR 那篇原文里有两个无源数字（"需求年增 12%"、"寿命减少 40-60%"），随首段重写一并删掉了。

**未动的**：`carriage bolt`（105 展现 / 位置 7.5）标题本身已合规，零点击更像"美国零售词 + B2B 出口页"的意图
错配，换标题不改结果，留给 §6 观察期后判断是否值得做产品型落地页。

## 5. 部署状态：冻结中，本地已完成

```
$ bash scripts/deploy-budget.sh
❄️ 部署冻结中：至 2026-12-24 00:00 自动解冻（还剩 3 天 1 小时）
原因: Pro 信用额度 $20/$20 已 100% 饱和，用户 12-14 决定本账单周期内暂停部署
```

所以本轮**没有发版**，275 篇改动都在工作区。12-24 解冻后第一次构建（每日上限 1 次）会一次性带上：
套话清理 + 14 篇摘索引 + 3 篇摘要重写。届时记得同批跑 `scripts/deploy-flush.sh` 而不是手动 push。

类型检查：`npx tsc --noEmit` **RC=0**，`indexable` 字段改动编译通过。

## 6. 取舍与代价（必须记录）

**GEO 均分从 93.9 掉到 88.3**，缺口从 `std=31 / entity=29 / link=55` 变成 `std=127 / entity=121 / link=55`。

原因不是内容变差，而是**原来的分数被套话垫高了**：那 5 组模板句本身带标准号（ISO 898-1 等）和实体词
（产品名），删掉之后真实缺口才暴露出来——127 篇英文正文里确实没有跟本篇主题相关的标准号。

正确的补法是在 #33（faq/lead/entity/std 批量补写）里**按篇补本篇真正用到的标准**，不是回填一句通用标准清单
——回填就等于把刚删掉的东西再写回去。

新的工作清单已落盘：`docs/geo-remediation-20261217/readiness-after-deboiler-20261220.json`（435 篇逐篇缺口）。

其它已知代价：

- 删除后 19 个小节不足 15 词（多为"引导句"性质），未做删节处理，改天重写时一并处理；
- 只清了英文正文，**本地语译文里的对应套话未动**——它们大多已 noindex（不影响索引质量），但日后扩写该语种时
  必须按新口径重写，不能直接机翻旧模板。

## 7. 回滚

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
# 文章：整目录回到清理前（435 篇完整副本，69M）
rm -rf content/articles && cp -R backups/articles-20261220-deboiler content/articles
# 代码：撤掉 indexable 开关
git checkout -- src/lib/articles.ts
# E1 三篇：单独回滚
git checkout -- content/articles/{ibr-roofing-nails-installation-guide,roofing-screws-epdm-washer-guide,lagos-industrial-fasteners}.json
# 新增脚本（保留无害，删掉也不影响站点）
rm -f scripts/deboilerplate.py scripts/check-publish-cadence.py scripts/check-corpus-duplication.py
```

备份目录：`backups/articles-20261220-deboiler/`（清理前完整快照，`git status` 里显示为未跟踪，不要 `git add -A` 扫进去）。

## 8. 下一步

1. **12-24 解冻后**：一次构建带上本批改动 → 48 小时后看 14 篇摘索引是否被 GSC 反映（"已排除 noindex"），
   3 篇重写页的 CTR 是否抬头（IBR 位置 2.9 是最敏感的那一个）。
2. **#33 批量补写**：按 `readiness-after-deboiler-20261220.json` 的 `std=127 / entity=121` 逐篇补本篇标准与实体，
   优先 85 分以下的 122 篇。
3. **14 篇模板文重写**（建议派千问办公，需给白名单 + 每篇必答清单：主港/清关单据/当地标准机构/主流品类/交期区间），
   一篇重写完就删掉那篇的 `indexable: false`。
4. **12-25 之后**做一次完整归因复盘（spam update 与 December core update 都已结束满一周）。

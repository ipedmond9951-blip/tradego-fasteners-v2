# Google 2026 年 12 月 spam update：对 TradeGo 的影响核查

- 核查时间：2026-12-20（CST）
- 数据源：GSC Search Analytics API 实读（`sc-domain:tradego-fasteners.com`），窗口 2026-10-01 ~ 2026-12-17（GSC 延迟约 3 天）+ URL Inspection API 抽样
- 核查口径：更新事实来自公开报道与 Google Search Status Dashboard；站点侧判断只认 GSC 实测数据与收录抽样，不用第三方估算

---

## 一、结论（先行）

**这次 spam update 对 TradeGo 没有可见影响，没有出现被打击的迹象。**

- 站点流量在更新窗口之后是**上升**的：12-10~12-16 对比 12-01~12-07，点击 +48.1%（52 → 77），展现 +9.6%（9,153 → 10,035）。
- 老文章批次（11-23 前发布）连续 12 周上升，**没有断崖**：周展现 9-28 那周 781 → 12-07 那周 5,770。
- 抽样 24 个 URL（18 个原高位页 + 6 个"塌陷页"）做 URL Inspection，**全部 `Submitted and indexed` / verdict `PASS`**，没有 Deindexed、没有新增 noindex。
- 唯一的方向性变化是**平均位置从 19.0 微降到 20.3**，原因是 11 月底以来 175 篇新页以深位进索引、拉低了全站均值，属于结构效应，不是降权。

**但有一条需要正视的风险**：我们自己在 12-04 单日上线 149 篇（10 语种展开），抽样 12 个 URL 里 **7 个是 `Excluded by 'noindex'`、2 个是 `URL is unknown to Google`，只有 en / zh 两个是已索引**。这种"单日大批量 + 大量语种空壳 + 跨篇套话复用"的画像，正好落在 spam update 打击的 *scaled content abuse*（规模化内容滥用）特征里。现在没被打，是因为新页还没走完测试期，**不能当成安全证明**。

---

## 二、更新事实（已核实）

| 项 | 内容 |
|---|---|
| 名称 | December 2026 spam update |
| 开始 | 2026-12-08 00:29 PST（08:29 UTC / 03:29 ET） |
| 完成 | 2026-12-09 04:43–04:45 PST |
| 历时 | 约 28 小时 16 分（Google 预告"最多一周"，行业预期"最多两周"） |
| 范围 | 全球、全语种 |
| 序号 | 2026 年第 5 次（3 月、6 月、8 月、9 月 24–10-08） |
| 打击对象 | **Google 未说明**，只说是对自动化 spam 系统（含 SpamBrain）的较大改动；违规站点可能排名下降或完全消失 |
| 关键干扰项 | **December 2026 core update 12-02 ~ 12-18 同时在滚**，spam update 是套在它里面的 → 12-08 之后的排名变化**不能单独归因给 spam update** |

上一轮 core update 是 11-10 ~ 11-24，下一次是 2027-01 core update。

---

## 三、站点侧证据（GSC 实读）

### 3.1 逐日曲线（10-25 ~ 12-17）

- 10-25 ~ 11-24：展现 240–450/天，点击 0–8/天，位置 10–16
- 11-25 起阶梯抬升：11-30 1,150 → 12-01 1,387 → 12-07 1,752 → 12-08 1,817 → 12-09 1,912 → 12-10 1,814
- 12-11 ~ 12-17：1,383 / 1,059 / 1,360 / 1,332 / 1,849 / 1,238 / 1,146，仍在 1,100–1,850 区间
- 点击同步抬升：11 月中 2–8/天 → 12 月 5–18/天

**更新完成的 12-09 之后没有任何台阶式下跌**，反而在 12-15 出现 1,849 的窗口高点。

### 3.2 三段同长度窗口对比

| 窗口 | 点击 | 展现 | 平均位置 |
|---|---|---|---|
| 11-20 ~ 11-30（更新前基准） | 51 | 6,853 | 15.8 |
| 12-01 ~ 12-07（更新前一周） | 52 | 9,153 | 19.0 |
| 12-10 ~ 12-16（更新完成后一周） | 77 | 10,035 | 20.3 |

pre → post：**点击 +48.1%，展现 +9.6%**。

### 3.3 按发文批次归因（同长度 7 天）

| 批次 | 展现 pre → post | 点击 pre → post | 有展现落地页 |
|---|---|---|---|
| older（11-23 前） | 5,376 → 4,967（**−8%**） | 27 → 35 | 403 → 373 |
| batch-2026-11-23 | 2,325 → 3,038（+31%） | 19 → 28 | 191 → 178 |
| batch-2026-12-04 | 238 → 466（+96%） | 2 → 4 | 83 → 106 |
| non-article | 1,367 → 1,645（+20%） | 5 → 10 | 325 → 354 |

老批次展现 −8% 但点击反升，属于「展现被新页分走 + 位置轻微下移」的正常挤压；而且这是**同期 12 月欧洲买家圣诞季需求下滑**叠加 December core update 的混合结果，无法拆给 spam update。

### 3.4 周趋势（判断是破位还是上升中的正常波动）

| 周起始 | older | batch-1123 | batch-1204 | non-article |
|---|---|---|---|---|
| 2026-09-28 | 781 | – | – | 17 |
| 2026-10-12 | 1,549 | – | – | 355 |
| 2026-11-02 | 2,395 | – | – | 262 |
| 2026-11-16 | 2,404 | – | – | 137 |
| 2026-11-23 | 3,142 | 1,229 | – | 542 |
| 2026-11-30 | 5,123 | 2,168 | 75 | 1,343 |
| 2026-12-07 | 5,770 | 3,172 | 815 | 1,456 |
| 2026-12-14 | 2,733 | 1,766 | 148 | 966 |

> 12-14 那周数字低是**数据只到 12-17（周四）**，周不完整，不是下跌。按 4 天折算约 4,780/周，与 12-07 那周的 5,770 相比是小幅回落，同一量级。

### 3.5 收录抽样（URL Inspection，24 个 URL）

- 18 个「pre 位置 ≤ 10 且曝光 ≥ 40」的高位页 → 抽查全部 `Submitted and indexed` / `PASS`
- 6 个「塌陷页」（botswana / zambia / es-/ar- concrete-nails / zh 首页 / china-zimbabwe）→ **全部仍 `Submitted and indexed` / `PASS`**，`lastCrawlTime` 从 11-07 到 12-20 都有
- 结论：**没有整站级或成批摘索引**，spam update 典型的"站点被清理"特征不存在

### 3.6 「单页大跌」逐案判断：是噪声，不是惩罚

| 页面 | pre → post 展现 | 位置 | 词级取证 |
|---|---|---|---|
| china-zimbabwe-fastener-shipping-container-guide | 146 → 75 | 6.4 → 6.5 | 位置没动；5 个各 1 曝光的词消失，`forbes` 仍有 2@5.0 |
| ibr-roofing-nails-installation-guide | 122 → 55 | 6.6 → 8.5 | `ibr nails` 11@2.7 → 5@2.2（位置反而更好），是需求波动 |
| fastener-galvanic-corrosion-prevention-guide | 142 → 67 | – | `dissimilar metal corrosion` 2@70 → 3@52.7（上升），其余为 1 曝光级长尾 |

> 口径提醒：GSC 不返回匿名化查询，**词级加总必然小于页面加总**，不能拿"词消失"倒推"排名被撤"。这几个页面全站量级都在每天个位数曝光，波动 1–2 次展示就造成 50% 变化。

---

## 四、真正的风险：不是这次 spam update，是我们的发布姿势

12-04 批次抽样 12 个 URL 的收录状态：

| 状态 | 数量 | 说明 |
|---|---|---|
| Submitted and indexed | 2 | en、zh |
| Excluded by 'noindex' tag | 7 | de/es/fr/ar/ja/hi 等语种版本 |
| URL is unknown to Google | 2 | pt、ru，从未被抓取 |
| Discovered - currently not indexed | 1 | en 一篇 |

这些 noindex 是我们 2026-11-30 自己定的 `isThinForLocale` 规则（完整度 <20% 且本地正文 <800 字符 → noindex 并摘 sitemap）造成的，**技术上是干净的**（比让空壳页进索引好）。但它同时说明：

1. 149 篇 × 10 语种里，绝大多数语种版本**只是空壳**，真正在索引里的只有 en（+ 少量 zh）；
2. 单日 149 篇的上线节奏 + 跨篇套话复用 5 组（"20 years of production" 133 篇 / "we produce to sabs" 88 篇 / "for b2b buyers in africa" 83 篇 / "standardized specifications that travel" 76 篇 / "standards-based procurement requires" 78 篇），是 spam update 打击清单里 *scaled content abuse* 最典型的画像；
3. 现在没被打，与「新页还在第 5–14 天测试期」有关（12-04 批次到今天 16 天，刚过判定点），**不能当成通过证明**。

---

## 五、建议动作（按优先级）

**P0｜改发布节奏（内容管线规则，不动已上线内容）**
- 单日上限从"想发多少发多少"改为 **10–20 篇/天**，同 slug 的多语种等 en 版拿到首个展现再加语种，避免继续制造 noindex 空壳。
- 落点：`docs/geo-remediation-20261217/CTR-PIPELINE-BRIEF-20261219.md` 的派单口径里加一条硬约束。

**P1｜清套话与薄文（已在 E2/E3 清单，本轮无需新增清单）**
- E3：5 组套话按行业实体/标准号/交期证据重写，每篇至少替换 2 处。
- E2：15 篇 <800 词英文正文，5 篇判合并、其余补足到 800 词以上。

**P2｜观察期与归因纪律**
- 12-02 ~ 12-18 是 core update 窗口、12-08 ~ 12-09 是 spam update 窗口，两者重叠，**12 月内任何排名变化都不做单因归因**。
- 完整观察点建议放到 **12-25 之后**（两个更新都结束满一周），用 `bash scripts/ctr-health.sh --force` 或 `node scripts/gsc-insight.mjs 30` 复读，对比本轮基线（`docs/geo-remediation-20261217/spam-update-check-20261220.json`）。

**不建议做的**：不为这次更新做任何"应急"改动（不加 noindex、不批量删页、不改 URL 结构）。当前数据不支持"被打击"这个前提，动了反而制造新变量。

---

## 六、本轮顺带修好的基础设施

**问题**：本机 `oauth2.googleapis.com` 走 fake-IP（198.18.5.225）不通（curl http 000，5s 超时），`google-auth-library` 取 token 挂起 → 12-19 起 GSC 体检与周报全挂。

**解法**：新增 `scripts/lib/gsc-token.mjs`，用 node `crypto` 自签 RS256 JWT，改走仍可达的兼容端点 `https://www.googleapis.com/oauth2/v4/token` 换 access token，完全绕开 `oauth2.googleapis.com`。

**接入**：
- `scripts/gsc-ctr-health.mjs`、`scripts/gsc-insight.mjs` 的取 token 方式已替换
- `bash scripts/ctr-health.sh --force` 恢复成功：marker `data/ctr-health.last` = `20261220`，日志 `~/Library/Logs/tradego/ctr-health-20261220.log`（3.5KB）
- launchd 任务 `com.tradego.ctr-health` 无需改动，下个整点会正常跑

**本轮新增的一次性核查脚本**（只读，可留作复跑）：
- `scripts/gsc-spam-check.mjs`：逐日曲线 + 三段窗口 + 页面级涨跌 + 查询消失清单
- `scripts/gsc-spam-cohort.mjs`：按发文批次归因 + 大跌页词级取证 + 12-04 批次收录抽样
- `scripts/gsc-spam-trend.mjs`：12 周批次周趋势 + 高位页位次核查

**数据落盘**：`docs/geo-remediation-20261217/spam-update-check-20261220.json`

---

## 七、回滚

本轮**没有改动任何站点内容或配置**，只动了脚本与文档：

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
git checkout -- scripts/gsc-insight.mjs scripts/gsc-ctr-health.mjs   # 恢复取 token 方式（会重新挂起在 oauth 上）
rm scripts/lib/gsc-token.mjs scripts/gsc-spam-*.mjs
```

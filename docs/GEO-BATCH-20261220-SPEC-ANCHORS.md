# GEO 规格锚点批量补齐（#33 机械部分）— 2026-12-20

> 部署状态：**仍在冻结期**（`scripts/deploy-budget.sh` 拦截至 2026-12-24 00:00）。本轮全部改动在工作区，未 commit、未发版。

## 1. 本轮做了什么

上一轮 E3 清理删掉 35,302 词跨篇套话后，GEO 均分从 93.9 掉到 88.3，缺口 std 31→127、entity 29→121。这不是内容变差，而是原来被套话自带的标准号/产品名垫高的分数回归真实。本轮按 `readiness-after-deboiler-20261220.json` 的逐篇缺口，做三件事：

| 批次 | 做法 | 篇数 |
|---|---|---|
| A. 规格锚点 | 每篇补一段「本篇规格」：列出该篇真正涉及的两个产品族的标准号与尺寸区间，并链到对应产品页 | 218 |
| B. 内链补齐 | 正文内部链接 <3 的篇目，补一条上下文链接句（链该篇自己的 relatedArticles / 产品页） | 50 |
| C. 首段重写 | 首句以 `When…`/`Choosing…` 开头或不足 8 词的 20 篇，改成主语在前的定义式首句 | 20 |

### 为什么这不等于重新制造套话

- **事实来源唯一**：标准号与尺寸区间全部读自本站产品目录 `src/lib/products.ts` 的 `specs.standard` / `specs.size`（如 `bolts-nuts` → DIN 933/934 / ISO 4014、M5–M30 × 20–300mm；`ibr-nails` → SABS 1195、2.5–4.0mm × 30–100mm），没有一个是新编的。
- **篇篇不同**：每篇列哪两个产品，由该篇自己的 `relatedProducts` 决定（缺失时按标题/关键词匹配目录）；产品组合不同，句子就不同。
- **句式三轴轮换**：模板 6 × 开头语 5 × 从句顺序 2，配合产品组合差异，写盘前先做同文预检（最大同文 4 篇）。
- **闸门兜底**：写完复跑 `check-corpus-duplication.py`，跨篇重复句 0 条。

## 2. 前后对比（421 篇在索引内 + 14 篇已摘索引，共 435 篇）

| 指标 | 整改前 | 整改后 |
|---|---|---|
| GEO 均分 | 88.3 | **94.8** |
| 分布 <50 / 50-69 / 70-84 / 85+ | 11 / 31 / 80 / 313 | **0 / 6 / 30 / 399** |
| std 缺口（标准锚点 <3） | 127 | **40** |
| entity 缺口 | 121 | **26** |
| link 缺口（内链 <3） | 55 | **0** |
| lead 缺口（首段无定义句） | 20 | **0** |
| faq 缺口（FAQ <3） | 85 | 85（未动，见 §4） |

## 3. 闸门结果

```
check-corpus-duplication.py   PASS  跨篇重复句 0 条（≥8 篇）、重复段 0 条、模板文 0 篇
check-body-lang.py            正文语种污染 english 0 / script 0 / label 0 / noise 0，涉及 0 篇
check-geo-readiness.py        均分 94.8，无一篇低于 50
check-claims.py               仅剩页面模板里的 "Factory Direct" 类文案（既有，非本轮引入）
```

本轮新增脚本（可复跑、默认 dry-run）：

- `scripts/geo-spec-block.py`：规格锚点补齐。`--apply` 写盘，先备份到 `backups/articles-20261220-specblock/`。写盘前打印同文预检。
- `scripts/geo-link-topup.py`：内链补齐。`--apply` 写盘，先备份到 `backups/articles-20261220-linktopup/`。

## 4. 剩下的缺口为什么没继续补

| 缺口 | 篇数 | 90 天曝光 | 判断 |
|---|---|---|---|
| faq（FAQ <3） | 85 | 602（11 篇零曝光） | 需要逐篇写真实问答，机器抽取会产出「What does X cover?」这类新套话，反而更危险。按流量排队人工写，优先 `tapered-parallel-thread-identification`(59)、`technical-deviation-schedule-tender`(43)、`thread-gauge-go-nogo`(38)、`anti-loosening-method-selection`(30)。 |
| std（标准锚点 <3） | 40 | 978 | 主要是流程/管理类文章（CAPA、GS1 标签、报关单证），本身不涉及产品标准，硬塞标准号就是填充。要么重写时补，要么不动。 |
| entity（TradeGo + 首节产品名词） | 26 | — | 同上，缺的是首节没有产品类名词，属内容取向问题，不是可以机械补的。 |

另外这 20 篇原先的 lead 缺口文章，90 天合计只有 140 次展现 / 1 次点击；其中 `coating-system-selection-dacromet-zinc-flake-hot-dip`、`fastener-failure-analysis-fracture-surface-liability`、`new-market-demand-forecast-without-history-fastener`、`agricultural-machinery-fastener-aftermarket-zimbabwe` 四篇**零展现**。首段已按定义式重写，但**不建议再给它们加 FAQ**，更值得考虑的是后续把这类零流量过程文合并成少数几篇大指南（合并属于改 URL/重定向，需单独决策，本轮未动）。

## 5. 回滚

```bash
cd /Users/zhangming/workspace/tradego-fasteners-v2
# 只回滚本轮三批（按批次）
cp -R backups/articles-20261220-specblock/.   content/articles/   # 回到规格锚点之前
cp -R backups/articles-20261220-linktopup/.   content/articles/   # 回到内链补齐之前
# 或整轮回滚到 E3 清理之前
cp -R backups/articles-20261220-deboiler/.    content/articles/
```

本轮 `content/articles/` 共 326 个文件被修改（累计包含上一轮的 275 个），全部未 commit。注意工作区还有他人未提交的在途文件（`docs/content-contract-backlog.md`、`scripts/geo-inject.py`、`content/articles/drc-kolwezi-fastener-stockist-network-2026.json`），**禁止 `git add -A`**。

## 6. 上线顺序（12-24 解冻后）

1. 先跑三条闸门 + `npx tsc --noEmit`，全 PASS 再发。
2. `scripts/check-publish-cadence.py` 确认当日/当周不超限（单日 ≤20 篇、连续 7 天 ≤60 篇）。
3. 部署走唯一入口 `scripts/deploy-flush.sh`（每日构建上限 1 次）。
4. 发布后 7–10 天做归因复盘（12-02~12-18 core update 与 12-08 spam update 已结束满一周）。

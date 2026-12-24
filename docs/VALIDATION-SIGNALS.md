# 验证信号（Validation Signals）

> 数据快照：`data/validation-signals.json`
> 来源方法：Addy Osmani《Your Ambition is your Agent's Bottleneck》*only add the next zero when your checks can keep up*。
> 核心原则：放量（加并行、加变体、加渠道）之前，先看校验跟不跟得上；回退信号抬头就退回上一档补校验，不靠加量掩盖问题。

## 三个信号

### 1. 回退 / 纠错率 `revert_rate`（优先盯）

上线或产出之后，有多少被改回、撤销、判无效。**回退率上升，说明上一档的校验没拦住，先补校验再谈放量。**

取数口径：

| 子项 | 数据源 | 阈值 / 闸门 |
| --- | --- | --- |
| 代码 / 配置回退 | git revert、PR 修改、脚本回改记录 | 同一检查连续失败 2 次 → 停手（20-verification） |
| 发信退信率 | Postmaster / 退信回写 | 3 日退信率 >4% 熔断；单域日上限 45、日发信 90 |
| 线索被驳 / 无效 | CRM 线索回写状态 | 判真只认 A/B/C 入库标准，假盘只留档 |
| 内容返工 | fix 脚本、content-contract 修补次数 | 批量任务先 3 篇样本，不达标不全量 |

### 2. 证据到决策时长 `evidence_to_decision_hours`

从拿到证据（GA4 回读、部署回读、退信/线索反馈）到出结论（winner / kill / 回滚 / 放行）花了多久。
时长失控说明证据采集或决策链路有卡点，而不是模型不够快。

取数口径：

- A/B：`variants` 数据回读时间 → `winner` 或 `killed` 落库时间。
- 部署：promote 完成 → 逐域名 alias 回读一致的时间（以线上回读为准，不看命令退出码）。
- 台账：条目到 `retry_after` → `retry` 结果落库时间。

### 3. 按时淘汰比例 `kill_on_time_rate`

到 `kill_date` 仍未达标的实验，有多少被按时淘汰；拖而不决的实验既占额度又污染判断。

取数口径：

- `data/ab-tests/*.json`：`status=killed` 的数量 ÷ 到期实验总数。
- 超过 `kill_date` 仍是 `active` 的实验，记为"逾期未决"，优先清理。
- IMPOSSIBLE 台账：到窗口未重跑的 `open` 条目比例。

## 放量闸门（与三个信号挂钩）

1. **先样本后批量**：批量内容/线索先 3 篇样本，样本回退率可控再全量。
2. **一次只开一个正式 A/B**：变体淘汰漏斗见 `data/ab-tests/README.md`。
3. **额度先于创意**：免费层额度（OpenRouter 50 次/天、Brave 月 900/日 80）、发信上限没余裕，不开新通道。
4. **校验分级**：L1 `run-all.sh --fast` 每次改动后跑；L2 `--full` 合并/部署前；L3 浏览器实测上线页面。
5. **回退优先于重跑**：做错回到上一个检查点（rewind），不为同一 prompt 重跑全价历史。

## 口径红线（不因速度跳过）

- 对外口径：20 年生产 · 2022 年起自营出口；Schema `foundingDate`=2022。
- 不伪造美国发货地；中国注册主体 B2B 平台不走美国出口登录。
- 邮件必带 WhatsApp +86 159 6340 9951。
- 合规红线进 IMPOSSIBLE 台账 `never`，不重试、不绕行。

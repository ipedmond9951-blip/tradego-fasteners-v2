# IMPOSSIBLE 台账（AI 暂时搞不定的工作清单）

> 位置：`data/impossible-list.jsonl`；CLI：`scripts/impossible-list.py`
> 来源方法：Addy Osmani《Your Ambition is your Agent's Bottleneck》一节 *Keep an impossible list*，结合 TradeGo 现状改造。

## 这是什么

把 agent/模型**试过且当前过不去**的事逐条记下：任务、当时的输入与上下文、失败的检查、现象、类别、重试窗口。
模型、工具、通道升级后，把到窗口的条目整批重跑；很多"不可能"其实是需求/上下文没写清，补输入后再判能力。

## 和现有失败指纹库的区别

| 台账 | 文件 | 用途 | 处置 |
| --- | --- | --- | --- |
| 失败指纹库 | `.learnings/failure-fingerprints.json` | 已知失败模式 + 可自动修复方式 | 命中即自动修复 |
| IMPOSSIBLE 台账 | `data/impossible-list.jsonl` | 当前过不去、待升级重试，或永不放开的红线 | 到期重跑 / 永久标记 never |

两者不互斥：一个问题若已经有稳定自动修法，进指纹库；修不了、要等能力或通道变化，进本台账。

## 类别字典（category）

| 类别 | 含义 | 典型处置 |
| --- | --- | --- |
| `login-captcha` | 验证码 / 登录态 / 人机校验拦截 | 人工介入；等自动过码通道 |
| `region-egress` | 出口地区与平台注册地/渠道规则冲突 | 换合规出口通道；不拿美国出口硬登 |
| `quota` | 模型 / 搜索 / 发信 / 额度闸门 | 降并发、走免费层；额度或套餐变更前不扩量 |
| `verification` | 缺验证手段，结果不能放行 | 先补校验点，再谈放量 |
| `compliance-redline` | 合规红线 | `status=never`，永不重试 |
| `tool-limitation` | 工具或平台接口本身受限 | 走绕行方案；等工具/平台策略变化 |
| `underspecified` | 需求/上下文没写清 | 先补输入与验收标准，再判是不是能力问题 |

## 状态流转

`open`（待重试）→ 到窗口自动进 `due` 视图 → `retry` 重跑：跑通 `closed`，仍失败回 `open` 并顺延重试窗口。
`compliance-redline` 直接 `never`，不参与重试。

## 常用命令

```bash
# 入台账（红线类别自动置 never）
python3 scripts/impossible-list.py add \
  --task "一句话任务" --category login-captcha \
  --context "在哪个流水线/渠道" --failed-check "哪条验证没过" \
  [--prompt "当时输入要点"] [--symptoms "现象"] [--source memory|observation] \
  [--retry-after 2027-01-03] [--note "备注"]

python3 scripts/impossible-list.py list                 # 全部
python3 scripts/impossible-list.py list --status open
python3 scripts/impossible-list.py due                  # 到重试窗口的条目
python3 scripts/impossible-list.py retry <ID> --outcome pass|fail [--note "..."]
python3 scripts/impossible-list.py close <ID> --note "证据：..."
python3 scripts/impossible-list.py stats
```

## 入库纪律

1. **一条目一卡点**：多个卡点拆开记，便于到期分别重跑。
2. **失败必须写检查点**：不能只写"AI 做不到"，要写清是哪条验证/证据判定过不去。
3. **红线不进重试**：合规、平台规则、口径红线一律 `compliance-redline / never`，禁止为了跑通绕过。
4. **重试要改条件**：同一输入第二次重跑不视为新尝试；换模型、补上下文、换工具通道后再记一次 attempt。
5. **与轨迹衔接**：夜间自进化（skillclaw / auto-learn）扫到 blocked/failed 条目时，按本台账类别补录入；已在台账的不重复建条目。
6. **季度回看**：每季度把 `open` 条目过一遍，能关闭的关闭，该顺延的顺延；清单演进本身就是"模型能力边界"的证据。

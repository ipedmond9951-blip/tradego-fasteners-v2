# Quick 发包回滚基线（PKG-2026-12-04-01）

> 目的：外部代理（AWS Quick）在本机仓库执行任务前，记录干净基线，确保可回滚。
> 记录时间：2026-12-04（机器时区以 `date` 为准）　仓库：`/Users/zhangming/workspace/tradego-fasteners-v2`

## 基线快照

- 发包前 HEAD：`f394e3df7f10d98f6c3a38ca93913a0e494ec318`（跟踪文件无修改）
- 验收时 HEAD：`eebd8648`（既有 P15 批次提交，非本任务所写；P16 仍在 Quick 侧执行）
- 本任务未跟踪条目：`docs/AMBITION-BACKLOG-REVIEW.md`、`docs/IMPOSSIBLE-LIST.md`、`docs/VALIDATION-SIGNALS.md`、`docs/quick-packages/`、`scripts/impossible-list.py`、`scripts/tradewind/`（任务前已存在）
- 既有 stash 共 5 条（stash@{0}…{4}），**本次不动**。

## 回滚方式

1. Quick 任务只允许写 `docs/quick-packages/out/` 下的草稿文件；验收前不碰 `content/`、`scripts/`。
2. 若验收不通过：删除 `docs/quick-packages/out/` 下 Quick 产出文件即可，不影响基线。
3. 若出现越权改动跟踪文件：
   ```bash
   cd /Users/zhangming/workspace/tradego-fasteners-v2
   git status --short                 # 先核对改动清单
   git checkout -- <被改动的跟踪文件>  # 单文件回滚到 HEAD
   # 未跟踪的新增文件逐个确认后删除，不使用 git clean -fd（避免误删基线未跟踪物）
   ```
4. 恢复确认：`git status --short` 回到上面的基线清单；`bash ~/AgentOps/verify/run-all.sh --fast`。

## 验收记录

- 任务包：`docs/quick-packages/2026-12-04-sa-faq-draft.md`
- Quick 产物：副本 `~/workspace/tradego-quick-review/docs/quick-packages/out/`，已归档到主仓 `docs/quick-packages/out/`
- 验收结论：**草稿通过，暂缓落库（hold）**；详见 `out/VERDICT-PKG-2026-12-04-01.md`。

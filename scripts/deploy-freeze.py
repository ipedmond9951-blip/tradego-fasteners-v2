#!/usr/bin/env python3
"""deploy-freeze.py — 部署冻结开关（2026-12-14 加）

背景：12-13 起 Pro 的 $20 信用额度已 100% 饱和，进入按量计费。用户决定"本周期内暂停部署，
等账单周期刷新再发"，并要求此后每天最多 1 次构建。冻结用一个可提交的开关文件表达，
这样别的机器/别的 agent clone 下来的钩子也能读到（logs/ 是 gitignored，不适合当开关）。

开关文件: scripts/deploy-freeze.json
  {"active": true, "until": "2026-12-24T00:00:00+08:00", "reason": "...", "daily_build_limit_after": 1}

退出码: 0 = 冻结中（打印说明）；1 = 未冻结 / 文件缺失 / 已到期 / active=false
调用方: deploy-budget.sh（pre-push 钩子路径）、deploy-flush.sh（发版路径）
绕过:   DEPLOY_FREEZE_BYPASS=1（人工显式，需在 logs/vercel-usage-watch.md 留痕）
"""
import datetime
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
path = os.environ.get("DEPLOY_FREEZE_FILE") or os.path.join(ROOT, "deploy-freeze.json")

try:
    d = json.load(open(path))
except Exception:
    sys.exit(1)

if not d.get("active"):
    sys.exit(1)

try:
    until = datetime.datetime.fromisoformat(d["until"])
except Exception:
    sys.exit(1)
if until.tzinfo is None:
    until = until.replace(tzinfo=datetime.timezone(datetime.timedelta(hours=8)))

now = datetime.datetime.now(until.tzinfo)
if now >= until:
    print("ℹ️  部署冻结已于 %s 到期，可正常发版（把 deploy-freeze.json 的 active 置 false 即可清场）" % until.strftime("%Y-%m-%d %H:%M"))
    sys.exit(1)

left = until - now
print("❄️  部署冻结中：至 %s 自动解冻（还剩 %d 天 %d 小时）" % (until.strftime("%Y-%m-%d %H:%M"), left.days, left.seconds // 3600))
if d.get("reason"):
    print("   原因: %s" % d["reason"])
if d.get("daily_build_limit_after"):
    print("   解冻后每日构建上限: %d 次" % int(d["daily_build_limit_after"]))
sys.exit(0)

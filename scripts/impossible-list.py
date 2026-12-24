#!/usr/bin/env python3
"""impossible-list.py — "AI 暂时搞不定"台账（IMPOSSIBLE list）

背景（2026-12-04）：
受 Addy Osmani《Your Ambition is your Agent's Bottleneck》的 IMPOSSIBLE.md 一节启发落地。
原文要点：把 agent 试过且没做成的事记下来（任务、提示词、上下文、失败的检查），
模型或工具升级后整批重跑；很多"不可能"只是需求/上下文没写清。

本台账与 `.learnings/failure-fingerprints.json` 的区别：
- 指纹库：已知失败模式 + 可自动修复方式，命中即修；
- 本台账：当前过不去、等模型/工具/通道升级后重试，或属于永不放开的合规红线。

用法：
  python3 scripts/impossible-list.py add --task "..." --category region-egress \
      --context "..." --failed-check "..." [--prompt "..."] [--symptoms "..."] \
      [--source memory] [--retry-after 2026-12-18] [--note "..."]
  python3 scripts/impossible-list.py list [--status open|due|closed|never] [--category CAT]
  python3 scripts/impossible-list.py due                 # 到重试窗口的 open 条目
  python3 scripts/impossible-list.py close <ID> --note "已跑通，证据：..."
  python3 scripts/impossible-list.py retry <ID> --outcome pass|fail [--note "..."] \
      [--retry-after 2026-12-18]
  python3 scripts/impossible-list.py stats

类别（category）：
  login-captcha      验证码 / 登录态 / 人机校验拦截
  region-egress      出口地区与平台注册地/渠道规则冲突
  quota              模型 / 搜索 / 发信 / 额度闸门
  verification       缺验证手段，结果不能放行
  compliance-redline 合规红线，status=never，不重试
  tool-limitation    工具或平台接口本身受限
  underspecified     需求/上下文没写清，先补输入再判能力

状态（status）：open 待重试；due 已到重试窗口；closed 已跑通；never 红线不重试。

退出码：0 正常；2 参数/校验失败；1 其他错误。
"""
import argparse
import datetime as dt
import json
import os
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
LEDGER = REPO_ROOT / "data" / "impossible-list.jsonl"
CST = dt.timezone(dt.timedelta(hours=8))

CATEGORIES = {
    "login-captcha", "region-egress", "quota", "verification",
    "compliance-redline", "tool-limitation", "underspecified",
}
STATUSES = {"open", "due", "closed", "never"}


def now_iso() -> str:
    return dt.datetime.now(CST).isoformat(timespec="seconds")


def today_str() -> str:
    return dt.datetime.now(CST).strftime("%Y-%m-%d")


def load() -> list[dict]:
    if not LEDGER.exists():
        return []
    rows: list[dict] = []
    for line in LEDGER.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line:
            rows.append(json.loads(line))
    return rows


def save(rows: list[dict]) -> None:
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    LEDGER.write_text(
        "\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n",
        encoding="utf-8",
    )


def next_id(rows: list[dict]) -> str:
    today = today_str().replace("-", "")
    n = 1
    for r in rows:
        if r["id"].startswith(f"imp-{today}-"):
            n += 1
    return f"imp-{today}-{n:03d}"


def validate(args: argparse.Namespace) -> None:
    if getattr(args, "category", None) and args.category not in CATEGORIES:
        sys.exit(f"[2] 非法 category={args.category}，可选：{sorted(CATEGORIES)}")
    if getattr(args, "status", None) and args.status not in STATUSES:
        sys.exit(f"[2] 非法 status={args.status}，可选：{sorted(STATUSES)}")
    if getattr(args, "outcome", None) and args.outcome not in {"pass", "fail"}:
        sys.exit("[2] outcome 只能是 pass 或 fail")


def cmd_add(a: argparse.Namespace) -> None:
    validate(a)
    rows = load()
    status = "never" if a.category == "compliance-redline" else "open"
    retry_after = None
    if a.category != "compliance-redline":
        retry_after = a.retry_after or (dt.datetime.now(CST) + dt.timedelta(days=30)).strftime("%Y-%m-%d")
    entry = {
        "id": next_id(rows),
        "created_at": now_iso(),
        "updated_at": now_iso(),
        "task": a.task,
        "category": a.category,
        "context": a.context,
        "prompt_or_input": a.prompt or "",
        "failed_check": a.failed_check,
        "symptoms": a.symptoms or "",
        "source": a.source or "observation",
        "status": status,
        "retry_after": retry_after,
        "attempts": 1,
        "history": [{"at": now_iso(), "outcome": "defer", "note": a.note or "入台账"}],
    }
    rows.append(entry)
    save(rows)
    print(f"[ok] {entry['id']} → {status}，重试窗口 {retry_after or '不重试'}")


def print_row(r: dict) -> None:
    ra = r.get("retry_after") or "—"
    print(f"{r['id']}  [{r['status']:6}] {r['category']:18} 重试 {ra}")
    print(f"  任务：{r['task']}")
    print(f"  卡点：{r['failed_check']}")
    if r.get("symptoms"):
        print(f"  现象：{r['symptoms']}")


def cmd_list(a: argparse.Namespace) -> None:
    validate(a)
    rows = load()
    out = [
        r for r in rows
        if (not a.status or r["status"] == a.status)
        and (not a.category or r["category"] == a.category)
    ]
    if not out:
        print("（无条目）")
        return
    for r in out:
        print_row(r)
        print()


def cmd_due(_: argparse.Namespace) -> None:
    today = today_str()
    out = [
        r for r in load()
        if r["status"] in {"open", "due"} and r.get("retry_after") and r["retry_after"] <= today
    ]
    if not out:
        print("（暂无到窗口的条目）")
        return
    for r in out:
        print_row(r)
        print()


def find(rows: list[dict], rid: str) -> dict:
    for r in rows:
        if r["id"] == rid:
            return r
    sys.exit(f"[2] 找不到条目 {rid}")


def cmd_close(a: argparse.Namespace) -> None:
    rows = load()
    r = find(rows, a.id)
    r["status"] = "closed"
    r["updated_at"] = now_iso()
    r["history"].append({"at": now_iso(), "outcome": "pass", "note": a.note or "人工关闭"})
    save(rows)
    print(f"[ok] {r['id']} 已关闭（closed）")


def cmd_retry(a: argparse.Namespace) -> None:
    rows = load()
    r = find(rows, a.id)
    r["attempts"] += 1
    r["updated_at"] = now_iso()
    if a.outcome == "pass":
        r["status"] = "closed"
        r["retry_after"] = None
        r["history"].append({"at": now_iso(), "outcome": "pass", "note": a.note or "重试跑通"})
    else:
        r["status"] = "open"
        r["retry_after"] = a.retry_after or (dt.datetime.now(CST) + dt.timedelta(days=30)).strftime("%Y-%m-%d")
        r["history"].append({"at": now_iso(), "outcome": "fail", "note": a.note or "重试仍未通过"})
    save(rows)
    print(f"[ok] {r['id']} attempts={r['attempts']} status={r['status']} retry_after={r['retry_after'] or '—'}")


def cmd_stats(_: argparse.Namespace) -> None:
    rows = load()
    by_status: dict[str, int] = {}
    by_cat: dict[str, int] = {}
    for r in rows:
        by_status[r["status"]] = by_status.get(r["status"], 0) + 1
        by_cat[r["category"]] = by_cat.get(r["category"], 0) + 1
    print(f"总条目：{len(rows)}")
    print("按状态：", json.dumps(by_status, ensure_ascii=False))
    print("按类别：", json.dumps(by_cat, ensure_ascii=False))


def main() -> None:
    p = argparse.ArgumentParser(description="TradeGo impossible-list 台账 CLI")
    sub = p.add_subparsers(dest="cmd", required=True)

    pa = sub.add_parser("add")
    pa.add_argument("--task", required=True)
    pa.add_argument("--category", required=True)
    pa.add_argument("--context", required=True, help="在哪个流水线/渠道发生")
    pa.add_argument("--failed-check", required=True, help="哪条验证没过/什么证据判定过不去")
    pa.add_argument("--prompt", default="")
    pa.add_argument("--symptoms", default="")
    pa.add_argument("--source", default="observation")
    pa.add_argument("--retry-after", default=None)
    pa.add_argument("--note", default="")
    pa.set_defaults(func=cmd_add)

    pl = sub.add_parser("list")
    pl.add_argument("--status", choices=sorted(STATUSES))
    pl.add_argument("--category", choices=sorted(CATEGORIES))
    pl.set_defaults(func=cmd_list)

    pd = sub.add_parser("due")
    pd.set_defaults(func=cmd_due)

    pc = sub.add_parser("close")
    pc.add_argument("id")
    pc.add_argument("--note", default="")
    pc.set_defaults(func=cmd_close)

    pr = sub.add_parser("retry")
    pr.add_argument("id")
    pr.add_argument("--outcome", required=True, choices=["pass", "fail"])
    pr.add_argument("--note", default="")
    pr.add_argument("--retry-after", default=None)
    pr.set_defaults(func=cmd_retry)

    ps = sub.add_parser("stats")
    ps.set_defaults(func=cmd_stats)

    args = p.parse_args()
    try:
        args.func(args)
    except SystemExit:
        raise
    except Exception as e:  # noqa: BLE001
        print(f"[1] {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()

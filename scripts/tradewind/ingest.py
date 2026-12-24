#!/usr/bin/env python3
"""TradeWind AI 采集落库：把 ego 抓到的任务/联系人 JSON 写入 SQLite（待发池）。

用法: python3 ingest.py <harvest.json> [db路径]
支持两种输入:
  1) 新版: {"tasks":[...], "details":{taskId:[contact,...]}}
  2) 旧版 DOM 表格: {"tables":[{heads,rows}]}
"""
import json
import re
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_DB = Path.home() / "workspace/tradego-fasteners-v2/data/tradewind/tradewind.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS harvest_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_at TEXT NOT NULL,
  ok INTEGER NOT NULL,
  tasks INTEGER,
  rows_seen INTEGER,
  new_leads INTEGER,
  with_email INTEGER,
  errors TEXT
);
CREATE TABLE IF NOT EXISTS tasks (
  task_id TEXT PRIMARY KEY,
  keyword TEXT,
  country TEXT,
  created TEXT,
  people_count INTEGER,
  next_search TEXT,
  last_seen TEXT
);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fingerprint TEXT UNIQUE NOT NULL,
  company TEXT,
  website TEXT,
  country TEXT,
  contact_name TEXT,
  job_title TEXT,
  email TEXT,
  phone TEXT,
  whatsapp TEXT,
  linkedin TEXT,
  address TEXT,
  score TEXT,
  note TEXT,
  extra TEXT,
  source TEXT DEFAULT 'tradewind',
  task_id TEXT,
  task_keyword TEXT,
  first_seen TEXT,
  last_seen TEXT,
  status TEXT DEFAULT 'pending_send',
  sent_at TEXT,
  send_note TEXT
);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_task ON leads(task_id);
CREATE TABLE IF NOT EXISTS raw_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_at TEXT,
  detail_url TEXT,
  payload TEXT
);
"""

EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def norm(s):
    return re.sub(r"\s+", " ", (s or "").strip())


def fingerprint(rec):
    email = norm(rec.get("email")).lower()
    if email:
        return "e:" + email
    company = norm(rec.get("company")).lower()
    person = norm(rec.get("contact_name")).lower()
    if company or person:
        return "c:" + company + "|" + person
    tel = re.sub(r"\D", "", norm(rec.get("phone")))
    if tel:
        return "t:" + tel
    return None


def from_details(data):
    """新版：details 里每个 contact 对象"""
    out = []
    tasks = {str(t.get("taskId")): t for t in data.get("tasks") or []}
    for task_id, rows in (data.get("details") or {}).items():
        tk = tasks.get(str(task_id), {})
        for r in rows or []:
            links = r.get("links")
            linkedin = ""
            if isinstance(links, str) and "linkedin" in links:
                m = re.search(r'"linkedin"\s*:\s*"([^"]+)"', links)
                if m:
                    linkedin = m.group(1)
            elif isinstance(links, dict):
                linkedin = links.get("linkedin") or ""
            rec = {
                "company": norm(r.get("companyName")),
                "website": norm(r.get("website")),
                "country": norm(r.get("country")),
                "contact_name": norm(r.get("people")),
                "job_title": norm(r.get("job")),
                "email": norm(r.get("emailAddress")),
                "phone": norm(r.get("telephone")),
                "linkedin": norm(linkedin),
                "address": norm(r.get("location")),
                "score": norm(str(r.get("finalRank") or "")),
                "note": norm(r.get("describeCompany"))[:2000],
                "task_id": str(task_id),
                "task_keyword": norm(tk.get("keyword")),
                "extra": r,
            }
            if not rec["email"]:
                m = EMAIL_RE.search(json.dumps(r, ensure_ascii=False))
                if m:
                    rec["email"] = m.group(0)
            fp = fingerprint(rec)
            if fp:
                rec["fingerprint"] = fp
                out.append(rec)
    return out


def from_tables(data):
    FIELD_HINTS = {
        "company": ["company", "company name", "企业", "公司"],
        "website": ["website", "site", "url", "domain", "官网"],
        "country": ["country", "region", "国家", "地区"],
        "contact_name": ["contact", "name", "person", "联系人", "姓名"],
        "job_title": ["title", "position", "job", "role", "职位"],
        "email": ["email", "e-mail", "邮箱"],
        "phone": ["phone", "tel", "mobile", "电话"],
        "linkedin": ["linkedin"],
        "address": ["address", "location", "地址"],
    }
    out = []
    for t in data.get("tables") or []:
        heads = t.get("heads") or []
        cmap = {}
        for i, h in enumerate(heads):
            hn = (h or "").lower()
            for field, hints in FIELD_HINTS.items():
                if field in cmap.values():
                    continue
                if any(k in hn for k in hints):
                    cmap[i] = field
                    break
        for cells in t.get("rows") or []:
            rec = {}
            for i, val in enumerate(cells):
                if i in cmap and val:
                    rec[cmap[i]] = val
            joined = " | ".join(cells)
            if not rec.get("email"):
                m = EMAIL_RE.search(joined)
                if m:
                    rec["email"] = m.group(0)
            rec["extra"] = {"cells": cells, "heads": heads}
            fp = fingerprint(rec)
            if fp:
                rec["fingerprint"] = fp
                out.append(rec)
    return out


def main():
    if len(sys.argv) < 2:
        print("usage: ingest.py <harvest.json> [db]")
        return 2
    data = load(sys.argv[1])
    db = Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_DB
    db.parent.mkdir(parents=True, exist_ok=True)
    now = datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")

    recs = from_details(data) if data.get("details") is not None else from_tables(data)
    uniq = {}
    for r in recs:
        uniq[r["fingerprint"]] = r
    recs = list(uniq.values())

    con = sqlite3.connect(db)
    con.executescript(SCHEMA)
    cur = con.cursor()

    for t in data.get("tasks") or []:
        cur.execute(
            "INSERT INTO tasks (task_id, keyword, country, created, people_count, next_search, last_seen)"
            " VALUES (?,?,?,?,?,?,?) ON CONFLICT(task_id) DO UPDATE SET people_count=excluded.people_count,"
            " next_search=excluded.next_search, last_seen=excluded.last_seen",
            (str(t.get("taskId")), t.get("keyword"), t.get("country"), t.get("created"),
             t.get("accountPeople") or t.get("peopleCount") or 0, t.get("nextSearch"), now),
        )

    new = 0
    for r in recs:
        cur.execute("SELECT id FROM leads WHERE fingerprint=?", (r["fingerprint"],))
        row = cur.fetchone()
        if row:
            cur.execute(
                "UPDATE leads SET last_seen=?, company=COALESCE(NULLIF(?,''),company), website=COALESCE(NULLIF(?,''),website),"
                " country=COALESCE(NULLIF(?,''),country), contact_name=COALESCE(NULLIF(?,''),contact_name),"
                " job_title=COALESCE(NULLIF(?,''),job_title), email=COALESCE(NULLIF(?,''),email),"
                " phone=COALESCE(NULLIF(?,''),phone), linkedin=COALESCE(NULLIF(?,''),linkedin),"
                " address=COALESCE(NULLIF(?,''),address), note=COALESCE(NULLIF(?,''),note), extra=? WHERE id=?",
                (now, r.get("company", ""), r.get("website", ""), r.get("country", ""), r.get("contact_name", ""),
                 r.get("job_title", ""), r.get("email", ""), r.get("phone", ""), r.get("linkedin", ""),
                 r.get("address", ""), r.get("note", ""), json.dumps(r["extra"], ensure_ascii=False), row[0]),
            )
        else:
            cur.execute(
                "INSERT INTO leads (fingerprint, company, website, country, contact_name, job_title, email, phone,"
                " whatsapp, linkedin, address, score, note, extra, task_id, task_keyword, first_seen, last_seen, status)"
                " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_send')",
                (r["fingerprint"], r.get("company"), r.get("website"), r.get("country"), r.get("contact_name"),
                 r.get("job_title"), r.get("email"), r.get("phone"), "", r.get("linkedin"), r.get("address"),
                 r.get("score"), r.get("note"), json.dumps(r["extra"], ensure_ascii=False), r.get("task_id"),
                 r.get("task_keyword"), now, now),
            )
            new += 1

    with_email = sum(1 for r in recs if r.get("email"))
    cur.execute(
        "INSERT INTO harvest_runs (run_at, ok, tasks, rows_seen, new_leads, with_email, errors) VALUES (?,?,?,?,?,?,?)",
        (now, 1 if data.get("ok") else 0, len(data.get("tasks") or []), len(recs), new, with_email,
         "; ".join(data.get("errors") or [])),
    )
    con.commit()
    total = cur.execute("SELECT COUNT(*) FROM leads").fetchone()[0]
    pending = cur.execute("SELECT COUNT(*) FROM leads WHERE status='pending_send'").fetchone()[0]
    emails = cur.execute("SELECT COUNT(*) FROM leads WHERE email<>'' AND email IS NOT NULL").fetchone()[0]
    con.close()
    print(json.dumps({"ok": data.get("ok"), "tasks": len(data.get("tasks") or []), "rows_seen": len(recs),
                      "new": new, "total": total, "pending_send": pending, "with_email": emails, "db": str(db)},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())

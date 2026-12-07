#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
站外外链巡检 + 新链 ping 流水线（TradeGo Fasteners）

做三件事：
  1. 发现：从各平台自动枚举我们已有的外链页面（sitemap / RSS / 站内导航 / 静态清单）
  2. 验链：逐个抓页面，判断 HTTP 状态、正文里是否还有指向官网的链接、rel 属性
  3. ping：对「我们自己能验证的域名」提交 IndexNow；第三方域名按协议无法提交，明确标注原因

为什么第三方域不能 ping：
  IndexNow 要求 key 文件可访问于「提交 URL 所属 host」。telegra.ph / wordpress.com / medium
  的页面我们无法放 key 文件，提交会被 403/422 拒绝。这是协议层的硬约束，不是实现取舍。
  这些页面只能靠被动抓取 + 平台自身 sitemap，因此本流水线对它们只做「巡检」不假装「ping」。

用法：
  python3 scripts/offsite/pipeline.py                 # 强制now跑一次，出日报
  python3 scripts/offsite/pipeline.py --dry-run       # 只发现+验链，不提交 IndexNow
  python3 scripts/offsite/pipeline.py --daily-guard   # 给 launchd 用：北京时间过 09:30 且当天没跑过才跑
"""
import argparse
import csv
import html
import json
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(ROOT, "logs", "offsite")
STATE_FILE = os.path.join(OUT_DIR, "state.json")
HISTORY_FILE = os.path.join(OUT_DIR, "history.csv")
SOURCES_FILE = os.path.join(ROOT, "scripts", "offsite", "sources.json")

CST = timezone(timedelta(hours=8))
TARGET_HOST = "tradego-fasteners.com"

BROWSER_UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
# 备用 UA：部分平台对普通 UA 返回 403，换 Googlebot 再看一次，仅用于验链取证
BOT_UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE


def now_cst():
    return datetime.now(CST)


def fetch(url, ua=BROWSER_UA, timeout=25):
    """返回 (status, body, elapsed_ms)。

    用 curl 子进程而不是 urllib：实测 urllib 的指纹会被 WordPress.com / Medium
    的 WAF 直接 403，而 curl 同 UA 可正常 200。巡检工具必须看到「爬虫看到的东西」，
    不能因为自己的 HTTP 栈被拦就误判页面已死。
    """
    import subprocess
    import tempfile
    t0 = time.time()
    with tempfile.NamedTemporaryFile(delete=False) as tf:
        path = tf.name
    try:
        p = subprocess.run(
            ["curl", "-sS", "-L", "--compressed", "--max-time", str(timeout),
             "-A", ua,
             "-H", "Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
             "-H", "Accept-Language: en-US,en;q=0.9",
             "-o", path, "-w", "%{http_code}", url],
            capture_output=True, timeout=timeout + 10,
        )
        code = (p.stdout or b"").decode().strip()
        status = int(code) if code.isdigit() else 0
        with open(path, "rb") as f:
            raw = f.read()
        return status, raw.decode("utf-8", "replace"), int((time.time() - t0) * 1000)
    except Exception:
        return 0, "", int((time.time() - t0) * 1000)
    finally:
        try:
            os.unlink(path)
        except Exception:
            pass


PLACEHOLDER_RE = re.compile(
    r"coming soon|即将推出|under construction|javascript required|not published|"
    r"this site is private|privacy settings",
    re.I,
)


def visible_text(html_text):
    """粗略取可见文本，用来识别占位页（WordPress.com 的 Coming Soon 就是这样骗过 HTTP 200 的）。"""
    body = re.sub(r"<script.*?</script>|<style.*?</style>|<!--.*?-->", " ", html_text, flags=re.S | re.I)
    txt = re.sub(r"<[^>]+>", " ", body)
    return re.sub(r"\s+", " ", html.unescape(txt)).strip()


def extract_links(html_text):
    """抽正文里指向官网的 <a>，返回 [(href, rel)]。"""
    out = []
    # <a ... href="..." ...> 允许属性任意顺序，逐个 <a 标签解析
    for m in re.finditer(r"<a\b([^>]*)>", html_text, re.I):
        attrs = m.group(1)
        href_m = re.search(r'href\s*=\s*["\']([^"\']+)["\']', attrs, re.I)
        if not href_m:
            continue
        href = html.unescape(href_m.group(1))
        if TARGET_HOST not in href:
            continue
        rel_m = re.search(r'rel\s*=\s*["\']([^"\']*)["\']', attrs, re.I)
        out.append((href, (rel_m.group(1) if rel_m else "").strip().lower()))
    return out


def discover(src):
    """按配置枚举某个平台上的页面 URL。"""
    kind = src.get("discover")
    if kind == "static":
        return list(src.get("urls", []))

    status, body, _ = fetch(src["url"])
    if status != 200 or not body:
        return []

    urls = []
    if kind == "sitemap":
        urls = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", body)
    elif kind == "rss":
        # RSS 里 <link> 与原子 feed 的 <link href> 都要覆盖
        urls = re.findall(r"<link>\s*([^<\s]+)\s*</link>", body)
        urls += re.findall(r'<link[^>]+href="([^"]+)"', body)
        urls = [u for u in urls if u.startswith("http")]
    elif kind == "site-nav":
        base = src["url"].rstrip("/")
        found = set()
        for m in re.finditer(r'href="([^"]+)"', body):
            h = html.unescape(m.group(1))
            if h.startswith(base):
                found.add(h.split("?")[0].split("#")[0])
            elif h.startswith("/") and "/view/" in src["url"]:
                found.add("https://sites.google.com" + h.split("?")[0])
        urls = sorted(found)

    # 去重、去编辑态/后台地址、去首页自身
    clean = []
    for u in urls:
        if not u.startswith("http"):
            continue
        if re.search(r"/(edit|new-story|createPage|createAccount|new)(/|$|\?)", u):
            continue
        # 非 ASCII 路径基本都是站点导航里的本地化别名（如 /首页），不是真实页面
        if any(ord(ch) > 127 for ch in u.split("://", 1)[-1]):
            continue
        if u.rstrip("/") == src["url"].rstrip("/"):
            continue
        if u not in clean:
            clean.append(u)
    return clean


def rss_link_counts(src):
    """RSS 源的兜底：文章页被 WAF 拦时，用 feed 里的 content 估计该页正文有几条官网链接。"""
    if src.get("discover") != "rss":
        return {}
    status, body, _ = fetch(src["url"])
    if status != 200 or not body:
        return {}
    out = {}
    for item in re.findall(r"<item>(.*?)</item>", body, re.S):
        lm = re.search(r"<link>\s*([^<\s]+)\s*</link>", item)
        if not lm:
            continue
        url = html.unescape(lm.group(1))
        cm = re.search(r"<content:encoded>(.*?)</content:encoded>", item, re.S)
        chunk = cm.group(1) if cm else item
        out[url] = len([1 for _ in re.finditer(re.escape("tradego-fasteners.com"), chunk)])
    return out


def load_state():
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}
    return {}


def save_state(state):
    os.makedirs(OUT_DIR, exist_ok=True)
    tmp = STATE_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=1, sort_keys=True)
    os.replace(tmp, STATE_FILE)


def indexnow_submit(cfg, urls):
    """向 api.indexnow.org 提交 URL。cfg 提供 host/key/keyLocation。"""
    payload = {
        "host": cfg["host"],
        "key": cfg["key"],
        "keyLocation": cfg["keyLocation"],
        "urlList": urls[:10000],
    }
    data = json.dumps(payload).encode()
    # 端点：indexnow.org 会把请求分发给 Bing / Yandex / Seznam
    for ep in ("https://api.indexnow.org/indexnow", "https://yandex.com/indexnow"):
        req = urllib.request.Request(ep, data=data, headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": BROWSER_UA,
        })
        try:
            with urllib.request.urlopen(req, timeout=25, context=CTX) as r:
                if r.status in (200, 202):
                    return True, f"{ep} -> {r.status}"
        except urllib.error.HTTPError as e:
            last = f"{ep} -> {e.code}"
            continue
        except Exception as e:
            last = f"{ep} -> {type(e).__name__}"
            continue
    return False, last if 'last' in dir() else "unknown"


def run(dry_run=False):
    with open(SOURCES_FILE, encoding="utf-8") as f:
        conf = json.load(f)

    state = load_state()
    stamp = now_cst()
    today = stamp.strftime("%Y-%m-%d")
    rows = []
    warnings = []
    target_urls = []  # 外链实际指向的官网 URL，交给 GSC 查索引状态

    for src in conf["sources"]:
        sid = src["id"]
        platform = src["platform"]
        try:
            feed_counts = rss_link_counts(src)
        except Exception:
            feed_counts = {}
        try:
            urls = discover(src)
        except Exception as e:
            warnings.append(f"{platform} 发现失败：{e}")
            urls = []
        if not urls:
            warnings.append(f"{platform} 未发现页面（{src.get('discover')} 源为空或抓取失败）")

        for url in urls:
            status, body, ms = fetch(url)
            ua_used = "chrome"
            if status in (403, 429, 503):
                # 可能是 WAF 拦普通 UA，用 bot UA 复验一次（只作取证，不代表收录）
                s2, b2, _ = fetch(url, ua=BOT_UA)
                if s2 == 200 and b2:
                    status, body, ua_used = s2, b2, "googlebot"

            links = extract_links(body) if body else []
            for href, _rel in links:
                if TARGET_HOST in href and href not in target_urls:
                    target_urls.append(href)
            dofollow = [h for h, rel in links if "nofollow" not in rel]
            text_len = len(visible_text(body)) if body else 0
            # 200 但不是真内容：WordPress.com 的 Coming Soon、各类 "Javascript required" 挡板
            is_placeholder = bool(body) and text_len < 600 and bool(PLACEHOLDER_RE.search(visible_text(body)))
            if status == 0:
                verdict = "unreachable"
            elif status in (404, 410):
                verdict = "dead"
            elif status in (403, 429, 401, 503):
                verdict = "blocked"
            elif status != 200:
                verdict = f"http-{status}"
            elif is_placeholder:
                verdict = "placeholder"
            elif not links:
                verdict = "no-link"
            elif dofollow:
                verdict = "ok-dofollow"
            else:
                verdict = "ok-nofollow"

            raw_verdict = verdict
            # 每条源可声明「这一页本来就不该带链」或「这一页平台侧拿不到」：
            #   expect="link"    默认，页面必须带至少一条指向官网的链接
            #   expect="index"   列表/首页/免费档展厅，天然不放链，缺链不算故障
            #   expect="blocked" 平台 WAF 拦抓取，只能用 feed/人工取证，被拦不算故障
            expect = src.get("expect_by_url", {}).get(url, src.get("expect", "link"))
            if expect == "index" and verdict == "no-link":
                verdict = "ok-nolink-by-design"
            elif expect == "blocked" and (
                verdict == "blocked" or verdict.startswith("http-4") or verdict == "unreachable"
            ):
                verdict = "ok-unverifiable"

            prev = state.get(url, {})
            is_new = "first_seen" not in prev
            first_seen = prev.get("first_seen", today)

            # 回归检测：昨天还是好的，今天链没了 / 页死了 / 被拦了
            prev_status = prev.get("status", "")
            regressed = bool(prev_status.startswith("ok") and not verdict.startswith("ok"))
            note = ""
            if raw_verdict == "blocked" and url in feed_counts:
                note = f"feed-refs={feed_counts[url]}"
            if verdict == "ok-nolink-by-design":
                note = "expect=index：该页天然不放链，缺链不计故障"
            elif verdict == "ok-unverifiable":
                note = f"expect=blocked：平台拦抓取（raw={raw_verdict}）"

            ping = "-"
            if not is_new:
                ping = "skip(seen)"
            elif src.get("indexnow") and verdict.startswith("ok"):
                if dry_run:
                    ping = "dry-run"
                else:
                    ok, detail = indexnow_submit(src["indexnow"], [url])
                    ping = "submitted(" + detail + ")" if ok else "failed(" + detail + ")"
            elif src.get("indexnow"):
                ping = f"skip({verdict})"
            else:
                ping = "n/a: 第三方域无 key 文件"

            state[url] = {
                "platform": platform,
                "first_seen": first_seen,
                "last_seen": today,
                "last_ok": today if verdict.startswith("ok") else prev.get("last_ok", ""),
                "status": verdict,
                "raw_status": raw_verdict,
                "expect": expect,
                "http": status,
                "links": len(links),
                "dofollow": len(dofollow),
                "ua": ua_used,
                "ms": ms,
            }
            rows.append({
                "platform": platform, "url": url, "http": status, "verdict": verdict,
                "links": len(links), "dofollow": len(dofollow), "new": is_new,
                "ping": ping, "ms": ms, "ua": ua_used,
                "regressed": regressed, "note": note, "raw_verdict": raw_verdict,
            })

    # ---- GSC：查这些落地页在 Google 那边到底收录没 ----
    gsc_rows = []
    gsc_note = "skipped"
    if target_urls and not dry_run:
        try:
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            import gsc as G
            # API 每天配额 2000 次/属性；这里只查外链指向的落地页，并限制在 30 条以内
            gsc_rows = G.inspect_many(target_urls[:30])
            gsc_note = "ok"
        except Exception as e:
            gsc_note = f"error: {type(e).__name__}: {e}"
    elif dry_run:
        gsc_note = "dry-run"

    # ---- 落盘 ----
    os.makedirs(OUT_DIR, exist_ok=True)
    save_state(state)

    summary = {
        "generated_at": stamp.strftime("%Y-%m-%d %H:%M:%S %z"),
        "pages": len(rows),
        "ok_dofollow": sum(1 for r in rows if r["verdict"] == "ok-dofollow"),
        "ok_nofollow": sum(1 for r in rows if r["verdict"] == "ok-nofollow"),
        "no_link": sum(1 for r in rows if r["verdict"] == "no-link"),
        "ok_nolink_by_design": sum(1 for r in rows if r["verdict"] == "ok-nolink-by-design"),
        "ok_unverifiable": sum(1 for r in rows if r["verdict"] == "ok-unverifiable"),
        "dead": sum(1 for r in rows if r["verdict"] == "dead"),
        "blocked": sum(1 for r in rows if r["verdict"] == "blocked"),
        "placeholder": sum(1 for r in rows if r["verdict"] == "placeholder"),
        "new": sum(1 for r in rows if r["new"]),
        "regressed": sum(1 for r in rows if r["regressed"]),
        "gsc": gsc_note,
        "gsc_targets": gsc_rows,
        "warnings": warnings,
        "rows": rows,
    }
    with open(os.path.join(OUT_DIR, f"{today}.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=1)

    # history.csv 追加（同日重跑则替换当天行）
    hist_rows = []
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, encoding="utf-8") as f:
            hist_rows = [r for r in csv.DictReader(f) if r.get("date") != today]
    for r in rows:
        hist_rows.append({
            "date": today, "platform": r["platform"], "url": r["url"],
            "http": r["http"], "verdict": r["verdict"], "links": r["links"],
            "dofollow": r["dofollow"], "new": "1" if r["new"] else "",
            "regressed": "1" if r["regressed"] else "", "ping": r["ping"],
        })
    with open(HISTORY_FILE, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["date", "platform", "url", "http", "verdict",
                                          "links", "dofollow", "new", "regressed", "ping"])
        w.writeheader()
        w.writerows(hist_rows)

    # 人读日报
    md = [f"# 外链巡检 · {stamp.strftime('%Y-%m-%d %H:%M')} CST", ""]
    md.append(f"共 {summary['pages']} 个页面：dofollow 正常 {summary['ok_dofollow']}，"
              f"nofollow {summary['ok_nofollow']}，缺链 {summary['no_link']}，"
              f"死链 {summary['dead']}，占位页 {summary['placeholder']}，被拦 {summary['blocked']}，"
              f"设计要求不放链 {summary['ok_nolink_by_design']}，平台拦抓取 {summary['ok_unverifiable']}，"
              f"新增 {summary['new']}，回归 {summary['regressed']}。")
    md.append("")
    md.append("| 平台 | 页面 | HTTP | 判定 | 外链 | dofollow | 新 | 回归 | ping |")
    md.append("|---|---|---|---|---|---|---|---|---|")
    for r in sorted(rows, key=lambda x: (x["verdict"] != "ok-dofollow", x["platform"])):
        short = r["url"].replace("https://", "")[:64]
        vcell = r["verdict"] if r.get("raw_verdict", r["verdict"]) == r["verdict"] \
            else f"{r['verdict']}（raw {r['raw_verdict']}）"
        md.append(f"| {r['platform']} | {short} | {r['http']} | {vcell} | "
                  f"{r['links']} | {r['dofollow']} | {'NEW' if r['new'] else ''} | "
                  f"{'⚠' if r['regressed'] else ''} | {r['ping']} |")
    notes = [r for r in rows if r["note"]]
    if notes:
        md.append("")
        for r in notes:
            md.append(f"- {r['url']} → {r['note']}")
    broken = [r for r in rows if r["verdict"] in ("no-link", "dead", "unreachable", "placeholder")]
    if broken:
        md.append("")
        md.append("**需要人工处理的页面**")
        for r in broken:
            md.append(f"- [{r['platform']}] {r['url']} → {r['verdict']}（HTTP {r['http']}）")
    if warnings:
        md.append("")
        md.append("**告警**")
        for w_ in warnings:
            md.append(f"- {w_}")
    md.append("")
    md.append("")
    md.append(f"**GSC 落地页索引状态**（{summary['gsc']}）")
    if summary["gsc_targets"]:
        md.append("")
        md.append("| 判定 | Google 口径 | 最近抓取 | 落地页 |")
        md.append("|---|---|---|---|")
        for g in summary["gsc_targets"]:
            if "error" in g:
                md.append(f"| ERR | {g['error'][:40]} | - | {g['url']} |")
            else:
                md.append(f"| {g['verdict']} | {g['coverage'][:40]} | {g['crawled'] or '-'} | {g['url']} |")
    else:
        md.append("无落地页数据（dry-run 或 API 未通过）")
    with open(os.path.join(OUT_DIR, "latest.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md) + "\n")

    print("\n".join(md))
    return summary


def daily_guard():
    """给 launchd 用：每小时被叫醒，只有「北京时间已过 09:30 且当天未跑」才真正执行。"""
    today = now_cst().strftime("%Y-%m-%d")
    marker = os.path.join(OUT_DIR, f".ran-{today}")
    if os.path.exists(marker):
        return 0
    if now_cst().hour < 9 or (now_cst().hour == 9 and now_cst().minute < 30):
        return 0
    rc = 0
    try:
        run()
    except Exception as e:
        print(f"[offsite] 运行异常：{e}", file=sys.stderr)
        rc = 1
    with open(marker, "w", encoding="utf-8") as f:
        f.write(now_cst().isoformat())
    return rc


def register_url(spec):
    """把新外链登记进 sources.json，格式 'Platform|https://url' 或 'Platform|https://url|controllable'。"""
    parts = spec.split("|")
    if len(parts) < 2:
        print("格式：--add-url 'Platform|https://example.com/page'", file=sys.stderr)
        return 2
    platform, url = parts[0].strip(), parts[1].strip()
    controllable = len(parts) > 2 and parts[2].strip().lower() in ("1", "true", "yes", "controllable")

    with open(SOURCES_FILE, encoding="utf-8") as f:
        conf = json.load(f)
    sid = re.sub(r"[^a-z0-9]+", "-", platform.lower()).strip("-")
    src = next((s for s in conf["sources"] if s["id"] == sid), None)
    if src is None:
        src = {"id": sid, "platform": platform, "discover": "static", "urls": []}
        conf["sources"].append(src)
    src.setdefault("urls", [])
    if url in src["urls"]:
        print(f"已存在：{url}")
        return 0
    src["urls"].append(url)
    if controllable:
        print("提示：可控域需要在 sources.json 里手填 indexnow 段（host/key/keyLocation）", file=sys.stderr)
    with open(SOURCES_FILE, "w", encoding="utf-8") as f:
        json.dump(conf, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"已登记：{platform} → {url}")
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--daily-guard", action="store_true")
    ap.add_argument("--add-url", metavar="PLATFORM|URL")
    a = ap.parse_args()
    if a.add_url:
        sys.exit(register_url(a.add_url))
    sys.exit(daily_guard() if a.daily_guard else (run(dry_run=a.dry_run) and 0))

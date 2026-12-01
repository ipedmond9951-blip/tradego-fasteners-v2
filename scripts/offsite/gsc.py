#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GSC（Google Search Console）抓取/索引状态查询

为什么走 API 而不是浏览器：
  GSC 后台是 Closure 组件，页面结构随版本漂移，脚本化点击非常脆；URL Inspection API
  是官方稳定接口，返回同样的 verdict / coverageState / lastCrawlTime，且能批量。

前置条件（已在本机完成）：
  1. service account tradebrain-ga4@tradebrain-analytics.iam.gserviceaccount.com
     已被加为属性 sc-domain:tradego-fasteners.com 的「完整」用户
  2. 项目 tradebrain-analytics 已启用 searchconsole.googleapis.com

用法：
  python3 scripts/offsite/gsc.py https://www.tradego-fasteners.com/en/products
  python3 scripts/offsite/gsc.py --json < urls.txt        # 每行一个 URL
"""
import base64
import json
import os
import subprocess
import sys
import time
import urllib.parse
import urllib.request

SA_PATH = "/Users/zhangming/Secure/credentials-archive/tradebrain-analytics-service-account.json"
SITE = "sc-domain:tradego-fasteners.com"
SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"


def _b64(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=")


def token():
    """用 openssl 签 JWT 换 access_token（本机没装 cryptography，不引额外依赖）。"""
    with open(SA_PATH, encoding="utf-8") as f:
        sa = json.load(f)
    key_file = os.path.join("/tmp", ".gsc_%d.pem" % os.getpid())
    fd = os.open(key_file, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(sa["private_key"])
    try:
        now = int(time.time())
        head = _b64(json.dumps({"alg": "RS256", "typ": "JWT"}).encode())
        claim = _b64(json.dumps({
            "iss": sa["client_email"], "scope": SCOPE,
            "aud": "https://oauth2.googleapis.com/token",
            "iat": now, "exp": now + 3600,
        }).encode())
        msg = head + b"." + claim
        sig = subprocess.run(["openssl", "dgst", "-sha256", "-sign", key_file],
                             input=msg, capture_output=True, check=True).stdout
        assertion = (msg + b"." + _b64(sig)).decode()
        data = urllib.parse.urlencode({
            "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
            "assertion": assertion,
        }).encode()
        r = urllib.request.urlopen(
            urllib.request.Request("https://oauth2.googleapis.com/token", data=data), timeout=30)
        return json.load(r)["access_token"]
    finally:
        try:
            os.unlink(key_file)
        except OSError:
            pass


def inspect(url, tok=None):
    """返回 indexStatusResult 精简版；失败返回 {'error': ...}。"""
    tok = tok or token()
    body = json.dumps({"inspectionUrl": url, "siteUrl": SITE}).encode()
    req = urllib.request.Request(
        "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
        data=body,
        headers={"Authorization": "Bearer " + tok, "Content-Type": "application/json"},
    )
    try:
        r = json.load(urllib.request.urlopen(req, timeout=40))
        st = r.get("inspectionResult", {}).get("indexStatusResult", {})
        return {
            "url": url,
            "verdict": st.get("verdict", "?"),
            "coverage": st.get("coverageState", "?"),
            "crawled": st.get("lastCrawlTime", "")[:19],
            "canonical": st.get("googleCanonical", ""),
            "robots": st.get("robotsTxtState", ""),
        }
    except Exception as e:
        detail = ""
        try:
            detail = e.read().decode()[:200]
        except Exception:
            pass
        return {"url": url, "error": f"{type(e).__name__} {detail}".strip()}


def inspect_many(urls, workers=6):
    """并发查询。串行时 12 个 URL 要跑两分多钟，会拖住整条流水线。"""
    from concurrent.futures import ThreadPoolExecutor
    tok = token()
    with ThreadPoolExecutor(max_workers=workers) as ex:
        return list(ex.map(lambda u: inspect(u, tok), urls))


def main():
    as_json = "--json" in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        args = [l.strip() for l in sys.stdin if l.strip()]
    tok = token()
    out = [inspect(u, tok) for u in args]
    if as_json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
    else:
        for r in out:
            if "error" in r:
                print(f"✗ {r['url']} → {r['error']}")
            else:
                print(f"{r['verdict']:8} {r['coverage'][:46]:46} crawl={r['crawled'] or '-':19} {r['url']}")


if __name__ == "__main__":
    main()

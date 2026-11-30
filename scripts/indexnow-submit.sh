#!/usr/bin/env bash
# IndexNow 提交（Bing / Yandex / Seznam 共用端点）
# 为什么需要：ChatGPT 的网页检索走 Bing 索引，Google 之外最快的一条"改完就被看到"的通道就是 IndexNow。
# 每次内容批次上线后跑一次即可，不要为催收录重复提交。
# 2026-12-01：一次塞 4,861 条整包提交被 api.indexnow.org 判 403（包太大），拆成每批 1,000 条才通。
#
# 用法：
#   bash scripts/indexnow-submit.sh                # 提交线上 sitemap 里的全部 URL
#   bash scripts/indexnow-submit.sh --limit 200    # 只提交前 200 条（改了一小批时用）
#   bash scripts/indexnow-submit.sh --dry-run      # 只打印，不发请求
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOST="www.tradego-fasteners.com"
KEY_FILE="$ROOT/scripts/.indexnow-key"
LIMIT=0
DRY=0

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY=1 ;;
  esac
done
while [[ $# -gt 0 ]]; do
  case "$1" in
    --limit) LIMIT="${2:-0}"; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    *) shift ;;
  esac
done

[[ -f "$KEY_FILE" ]] || { echo "缺少 $KEY_FILE"; exit 1; }
KEY="$(tr -d '[:space:]' < "$KEY_FILE")"
[[ -f "$ROOT/public/$KEY.txt" ]] || { echo "缺少 public/$KEY.txt，先提交 key 文件再提交 URL"; exit 1; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "== 拉取 sitemap 索引"
curl -sS --max-time 40 "https://$HOST/sitemap-index.xml" -o "$TMP/index.xml"
grep -oE '<loc>[^<]+</loc>' "$TMP/index.xml" | sed -e 's#<loc>##' -e 's#</loc>##' > "$TMP/sitemaps.txt"
echo "   子 sitemap $(wc -l < "$TMP/sitemaps.txt" | tr -d ' ') 个"

: > "$TMP/urls.txt"
while read -r sm; do
  [[ -z "$sm" ]] && continue
  curl -sS --max-time 60 "$sm" | grep -oE '<loc>[^<]+</loc>' | sed -e 's#<loc>##' -e 's#</loc>##' >> "$TMP/urls.txt"
done < "$TMP/sitemaps.txt"

sort -u "$TMP/urls.txt" > "$TMP/urls.uniq"
TOTAL=$(wc -l < "$TMP/urls.uniq" | tr -d ' ')
echo "   去重后 URL 总数：$TOTAL"
[[ "$TOTAL" -eq 0 ]] && { echo "没取到 URL，终止"; exit 1; }

if [[ "$LIMIT" -gt 0 ]]; then
  head -n "$LIMIT" "$TMP/urls.uniq" > "$TMP/urls.send"
else
  cp "$TMP/urls.uniq" "$TMP/urls.send"
fi
SEND=$(wc -l < "$TMP/urls.send" | tr -d ' ')
echo "== 本次提交 $SEND 条"

if [[ "$DRY" -eq 1 ]]; then
  head -n 5 "$TMP/urls.send"
  echo "（--dry-run，未发请求）"
  exit 0
fi

python3 - "$HOST" "$KEY" "$TMP/urls.send" "$TMP" <<'PY'
import json, sys, time, urllib.request
host, key, url_file, tmp = sys.argv[1:5]
urls = [u.strip() for u in open(url_file, encoding="utf-8") if u.strip()]
endpoint = "https://api.indexnow.org/indexnow"
sent = 0
for i in range(0, len(urls), 1000):
    chunk = urls[i:i+1000]
    body = json.dumps({
        "host": host, "key": key,
        "keyLocation": f"https://{host}/{key}.txt",
        "urlList": chunk,
    }).encode()
    req = urllib.request.Request(endpoint, data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            print(f"   批次 {i//1000+1}: HTTP {r.status}, {len(chunk)} 条")
            sent += len(chunk)
    except Exception as e:
        print(f"   批次 {i//1000+1}: 失败 {e}（已发送 {sent} 条）")
    time.sleep(2)
print(f"== 完成，成功提交 {sent}/{len(urls)} 条")
PY

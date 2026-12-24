#!/bin/bash
# TradeWind AI 试用采集：由 openclaw automation（cron 5 */2 * * *，08:00-23:30 CST）驱动
# 试用到期（2026-12-09）后自动停采并关闭 openclaw 定时任务
set -uo pipefail
ROOT="$HOME/workspace/tradego-fasteners-v2"
DIR="$ROOT/scripts/tradewind"
OUT="$ROOT/data/tradewind"
LOG="$OUT/harvest.log"
AGENT_CRON_ID="ad435681-5786-4cd0-9969-525be07324c0"
mkdir -p "$OUT"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$HOME/.local/bin:$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"

END_DATE="2026-12-09"
TODAY=$(TZ=Asia/Shanghai date +%Y-%m-%d)

if [[ "$TODAY" > "$END_DATE" ]]; then
  echo "$(TZ=Asia/Shanghai date '+%F %T') trial ended ($END_DATE), disabling automation" >> "$LOG"
  openclaw automations disable "$AGENT_CRON_ID" >> "$LOG" 2>&1
  exit 0
fi

STAMP=$(TZ=Asia/Shanghai date +%Y%m%d-%H%M%S)
RAW="$OUT/raw-$STAMP.json"
TMP="$OUT/.tmp-$STAMP.log"
echo "$(TZ=Asia/Shanghai date '+%F %T') harvest start" >> "$LOG"

ego-browser nodejs < "$DIR/harvest_ego.js" > "$TMP" 2>&1

# ego 把脚本 stdout/stderr 混在一起，取标记行后的 JSON
python3 - "$TMP" "$RAW" <<'PY' >> "$LOG" 2>&1
import sys, json
src, dst = sys.argv[1], sys.argv[2]
raw = open(src, encoding="utf-8", errors="replace").read()
marker = "===HARVEST_JSON==="
payload = raw.split(marker)[-1] if marker in raw else raw
obj = None
for l in reversed([x for x in payload.splitlines() if x.strip().startswith("{")]):
    try:
        obj = json.loads(l); break
    except Exception:
        continue
if obj is None:
    print("no harvest json parsed")
    sys.exit(3)
open(dst, "w", encoding="utf-8").write(json.dumps(obj, ensure_ascii=False))
print("parsed ok=%s tasks=%s rows=%s" % (obj.get("ok"), len(obj.get("tasks") or []),
      sum(len(v or []) for v in (obj.get("details") or {}).values())))
PY
RC=$?
rm -f "$TMP"

if [[ $RC -ne 0 ]]; then
  echo "$(TZ=Asia/Shanghai date '+%F %T') harvest parse failed rc=$RC" >> "$LOG"
  exit $RC
fi

python3 "$DIR/ingest.py" "$RAW" >> "$LOG" 2>&1
RC=$?
echo "$(TZ=Asia/Shanghai date '+%F %T') harvest done rc=$RC" >> "$LOG"

# 只保留最近 40 份原始 JSON
ls -1t "$OUT"/raw-*.json 2>/dev/null | tail -n +41 | xargs -I{} rm -f {}
exit $RC

#!/usr/bin/env bash
# ego-ai-thread-purge.sh —— 删掉 Gemini / ChatGPT 侧边栏里标题匹配的会话
# 用法：
#   bash scripts/ego-ai-thread-purge.sh gemini '^(确认收到|确认指令|简洁确认|简短确认|收到|好)$'
#   bash scripts/ego-ai-thread-purge.sh chatgpt '^(OK|收到)$'
#   DRY=1 只看命中不删
# 说明：ego 的页面走本机 ego lite 登录态；标题都是会话首句，正则按标题整体匹配。
set -uo pipefail
AI="${1:?用法: $0 <gemini|chatgpt> <标题正则>}"
TITLE_RE="${2:?缺少标题正则}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
EGO_BIN="${EGO_BIN:-$HOME/.local/bin/ego-browser}"
GEN="$(mktemp -t ego-purge-js)"
trap 'rm -f "$GEN"' EXIT

python3 - "$AI" "$TITLE_RE" "$SCRIPT_DIR/ego-ai-thread-purge.js" "$GEN" "${DRY:-0}" <<'PY'
import json, sys
ai, re_, tpl_path, out_path, dry = sys.argv[1:6]
cfg = {'ai': ai, 'titleRe': re_, 'dry': dry not in ('0', '', 'false', 'False')}
tpl = open(tpl_path, encoding='utf-8').read()
open(out_path, 'w', encoding='utf-8').write(tpl.replace('__CFG__', json.dumps(cfg, ensure_ascii=False)))
PY

"$EGO_BIN" nodejs < "$GEN" 2>&1 | grep -v '^\[ego\]'

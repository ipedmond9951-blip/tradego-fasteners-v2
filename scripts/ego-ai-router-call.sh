#!/bin/bash
# ego-ai-router-call.sh - 用 ego lite 浏览器调用 gemini / grok / chatgpt 网页版
# 用法: bash scripts/ego-ai-router-call.sh <ai> <prompt_file> [timeout_sec]
# 输出: AI 回复 (stdout)；失败时 stdout 为空、stderr 带 [ego-router] 原因、exit 3
#
# 2026-11-24 新建：把原 ai-router（Chrome 18800 + playwright connectOverCDP）搬到 ego lite。
# ego 不对外暴露 CDP 端口，所以改成"生成脚本 + ego-browser nodejs"执行，登录态复用 ego profile。

set +e
AI="$1"
PROMPT_FILE="$2"
TIMEOUT="${3:-180}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

if [ -z "$AI" ] || [ -z "$PROMPT_FILE" ]; then
  echo "[error] 用法: $0 <ai> <prompt_file> [timeout_sec]" >&2
  exit 1
fi
[ -f "$PROMPT_FILE" ] || { echo "[error] prompt file not found: $PROMPT_FILE" >&2; exit 1; }

# launchd/cron 的 PATH 很干净，ego 在 ~/.local/bin
EGO_BIN=""
for c in "$(command -v ego-browser 2>/dev/null)" "$HOME/.local/bin/ego-browser"; do
  [ -n "$c" ] && [ -x "$c" ] && { EGO_BIN="$c"; break; }
done
if [ -z "$EGO_BIN" ]; then
  echo "[ego-router] ego-browser 未安装，跳过 $AI" >&2
  exit 3
fi

# 会话复用（2026-12-28）：每个 AI 固定一条会话，问完把 URL 记下来下次继续用，
# 免得每问一次就在 Gemini / ChatGPT 侧新建一条会话来污染会话列表。
#   AI_ROUTER_THREAD=off        每问都开新会话（旧行为）
#   AI_ROUTER_THREAD_MAX=30     同一条会话用到第 N 次就换新的一条（避免上下文过长拖慢/跑偏）
#   rm ~/.cache/tg-ai-router/threads.json   手动重置
STATE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/tg-ai-router"
STATE_FILE="$STATE_DIR/threads.json"
mkdir -p "$STATE_DIR" 2>/dev/null
THREAD_MODE="${AI_ROUTER_THREAD:-on}"
THREAD_MAX="${AI_ROUTER_THREAD_MAX:-30}"

GEN="$(mktemp -t ego-router-js)"
trap 'rm -f "$GEN"' EXIT

python3 - "$AI" "$PROMPT_FILE" "$TIMEOUT" "$SCRIPT_DIR/ego-ai-router.js" "$GEN" "$STATE_FILE" "$THREAD_MODE" "$THREAD_MAX" <<'PY'
import json, sys, os
ai, pf, timeout, tpl_path, out_path, state_file, mode, tmax = sys.argv[1:9]
CFG = {
    'gemini': dict(url='https://gemini.google.com/app', host='gemini.google.com',
                   composer=['div.ql-editor', "rich-textarea div[contenteditable='true']", "div[contenteditable='true']"],
                   answer=['model-response .markdown', 'message-content .markdown',
                            '.model-response-text', '.markdown'], send='enter'),
    'chatgpt': dict(url='https://chatgpt.com/', host='chatgpt.com',
                    composer=['#prompt-textarea', "div[contenteditable='true']", 'textarea'],
                    answer=["[data-message-author-role='assistant'] .markdown",
                            "[data-message-author-role='assistant']", '.markdown'], send='enter'),
    'grok': dict(url='https://grok.com/', host='grok.com',
                 composer=['textarea', "div[contenteditable='true']", '[role="textbox"]'],
                 answer=['.message-bubble', '[class*="response"]', '[data-testid="response"]'], send='enter'),
}[ai]
prompt = open(pf, encoding='utf-8').read().strip()
CFG.update(ai=ai, prompt=prompt, timeoutMs=int(timeout) * 1000)

# 会话复用：读到既有会话地址就带上；达到轮换次数或 mode=off 时不带，开新会话
thread = ''
try:
    st = json.load(open(state_file, encoding='utf-8'))
    ent = st.get(ai) or {}
    url = (ent.get('url') or '').strip()
    uses = int(ent.get('uses') or 0)
    if mode != 'off' and url.startswith('http') and uses < int(tmax):
        thread = url
        print(f'[ego-router] {ai} 复用会话（已用 {uses}/{tmax} 次）: {url}', file=sys.stderr)
    elif url:
        print(f'[ego-router] {ai} 会话已用 {uses} 次（上限 {tmax}），本轮另开新会话', file=sys.stderr)
except Exception:
    pass
if thread:
    CFG['threadUrl'] = thread
tpl = open(tpl_path, encoding='utf-8').read()
open(out_path, 'w', encoding='utf-8').write(tpl.replace('__CFG__', json.dumps(CFG, ensure_ascii=False)))
PY

echo "[ego-router] $AI 走 ego lite (timeout ${TIMEOUT}s)" >&2
if command -v timeout >/dev/null 2>&1; then
  RAW=$(timeout --kill-after=10 "$((TIMEOUT + 30))" "$EGO_BIN" nodejs < "$GEN" 2>&1)
else
  RAW=$("$EGO_BIN" nodejs < "$GEN" 2>&1)
fi

# 既定会话被删除 / 打不开（AI 侧清过历史）：清掉记录，下一轮开新会话
if printf '%s' "$RAW" | grep -q '\[\[EGO_THREAD_INVALID\]\]'; then
  printf '%s' "$RAW" | python3 -c "
import sys, re, json, os
t = sys.stdin.read()
m = re.search(r'\[\[EGO_THREAD_INVALID\]\]([\s\S]*?)\[\[/EGO_THREAD_INVALID\]\]', t)
path = sys.argv[1]; ai = sys.argv[2]
if not m: sys.exit(0)
try: st = json.load(open(path, encoding='utf-8'))
except Exception: st = {}
if ai in st:
    st.pop(ai, None)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(st, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'[ego-router] {ai} 旧会话已失效，记录已清除', file=sys.stderr)
" "$STATE_FILE" "$AI"
fi

if printf '%s' "$RAW" | grep -q '\[\[EGO_REPLY\]\]'; then
  # 落盘本次会话地址，下一轮继续用同一条
  printf '%s' "$RAW" | python3 -c "
import sys, re, json, os
t = sys.stdin.read()
m = re.search(r'\[\[EGO_THREAD\]\]([\s\S]*?)\[\[/EGO_THREAD\]\]', t)
if not m: sys.exit(0)
url = m.group(1).strip()
if not url.startswith('http'): sys.exit(0)
path = sys.argv[1]; ai = sys.argv[2]; tmax = int(sys.argv[3])
try: st = json.load(open(path, encoding='utf-8'))
except Exception: st = {}
ent = st.get(ai) or {}
uses = (int(ent.get('uses') or 0) + 1) if ent.get('url') == url else 1
st[ai] = {'url': url, 'uses': uses, 'updated': __import__('datetime').datetime.now().isoformat(timespec='seconds')}
os.makedirs(os.path.dirname(path), exist_ok=True)
json.dump(st, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'[ego-router] {ai} 会话已记录（第 {uses}/{tmax} 次）: {url}', file=sys.stderr)
" "$STATE_FILE" "$AI" "$THREAD_MAX"
  printf '%s' "$RAW" | python3 -c "
import sys, re
t = sys.stdin.read()
m = re.search(r'\[\[EGO_REPLY\]\]([\s\S]*?)\[\[/EGO_REPLY\]\]', t)
print(m.group(1).strip() if m else '')
"
  exit 0
fi

REASON=$(printf '%s' "$RAW" | python3 -c "
import sys, re
t = sys.stdin.read()
m = re.search(r'\[\[EGO_ERROR\]\]([\s\S]*?)\[\[/EGO_ERROR\]\]', t)
print((m.group(1) if m else t.strip().replace('\n',' '))[:160])
")
echo "[ego-router] $AI 失败: $REASON" >&2
exit 3

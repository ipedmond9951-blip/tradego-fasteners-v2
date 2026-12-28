#!/bin/bash
# serp-aio-probe.sh —— 用 ego 真浏览器抓真实 SERP：AIO 是否出现、我们排第几、是否被 AIO 引用
# 用法: bash scripts/serp-aio-probe.sh [watchlist.json] [out.json]   (清单默认 scripts/serp-watchlist.json)
# 产出: data/serp-aio-<北京日期>.json + 一段可读摘要（stdout）
# 设计要点（踩过的坑）：
#   1) ego 不继承 shell 环境变量，清单必须由 python 内联进 JS，不能靠 export；
#   2) taskSpace 名字每轮唯一，否则旧空间被用户接管后抛权限错；
#   3) 结束必须 finish({keep:[]})，否则任务空间堆积。
set +e
cd "$(dirname "$0")/.." || exit 1
WL="${1:-scripts/serp-watchlist.json}"
OUT="${2:-data/serp-aio-$(TZ=Asia/Shanghai date +%F).json}"
EGO_BIN=""
for c in "$(command -v ego-browser 2>/dev/null)" "$HOME/.local/bin/ego-browser"; do
  [ -n "$c" ] && [ -x "$c" ] && { EGO_BIN="$c"; break; }
done
[ -z "$EGO_BIN" ] && { echo "[serp-aio] ego-browser 缺失" >&2; exit 3; }
[ -f "$WL" ] || { echo "[serp-aio] 清单不存在: $WL" >&2; exit 1; }

GEN="$(mktemp -t serp-aio-js)"; RAW="$(mktemp -t serp-aio-raw)"
trap 'rm -f "$GEN" "$RAW"' EXIT
python3 - "$WL" "$GEN" <<'PY'
import json, sys
wl = json.load(open(sys.argv[1], encoding='utf-8'))['queries']
js = r'''
const WL = __WL__;
const BASE = 'serp-aio-' + (Date.now() % 100000);
async function openSpace() {
  let err = null;
  for (const n of [BASE, BASE + 'a', BASE + 'b']) {
    try { return await taskSpace(n); } catch (e) { err = e; }
  }
  throw err;
}
const out = [];
try {
  const space = await openSpace();
  const page = space.page('p1');
  for (const item of WL) {
    const url = 'https://www.google.com/search?q=' + encodeURIComponent(item.q)
      + '&num=20&pws=0&hl=' + encodeURIComponent(item.hl || 'en') + '&gl=' + encodeURIComponent(item.gl || 'us');
    try {
      await page.goto(url, { timeout: 45000 });
      await page.waitForTimeout(2800);
      const r = await page.evaluate(() => {
        const body = document.body.innerText || '';
        const rso = document.querySelector('#rso');
        const all = [...document.querySelectorAll('a[href]')];
        const above = rso ? all.filter(a => (a.compareDocumentPosition(rso) & 4)) : [];
        const cites = [];
        for (const a of above) {
          try {
            const h = new URL(a.href).hostname.replace(/^www\./, '');
            if (!/google\.|gstatic|schema\.org/.test(h) && !cites.includes(h)) cites.push(h);
          } catch (e) {}
        }
        const organ = [];
        const seen = new Set();
        document.querySelectorAll('a h3').forEach(h => {
          const a = h.closest('a'); if (!a) return;
          const href = a.href || '';
          if (!/^https?:/.test(href) || href.includes('google.')) return;
          let host = ''; try { host = new URL(href).hostname.replace(/^www\./, ''); } catch (e) { return; }
          if (seen.has(href)) return; seen.add(href);
          organ.push({ rank: organ.length + 1, host, title: (h.innerText || '').trim().slice(0, 100) });
        });
        return {
          aio: /AI Overview|AI 概览|AI 摘要/i.test(body),
          cites: cites.slice(0, 15),
          ours: organ.find(o => o.host.includes('tradego-fasteners.com')) || null,
          top3: organ.slice(0, 3),
          organic: organ.slice(0, 10),
          blocked: /unusual traffic|not a robot|enablejs/i.test(body)
        };
      });
      out.push({ q: item.q, hl: item.hl, gl: item.gl, ...r });
    } catch (e) {
      out.push({ q: item.q, hl: item.hl, gl: item.gl, error: String(e && e.message || e) });
    }
  }
  await space.finish({ keep: [] });
} catch (e) {
  console.log('[[EGO_ERROR]]' + (e && e.message || e) + '[[/EGO_ERROR]]');
  process.exit(0);
}
console.log('[[EGO_REPLY]]' + JSON.stringify(out) + '[[/EGO_REPLY]]');
'''
js = js.replace('__WL__', json.dumps(wl, ensure_ascii=False))
open(sys.argv[2], 'w', encoding='utf-8').write(js)
PY

echo "[serp-aio] 抓 $(python3 -c "import json;print(len(json.load(open('$WL'))['queries']))") 条 SERP..." >&2
"$EGO_BIN" nodejs < "$GEN" > "$RAW" 2>&1
python3 - "$RAW" "$OUT" <<'PY'
import json, re, sys, datetime
raw = open(sys.argv[1], encoding='utf-8').read()
m = re.search(r'\[\[EGO_REPLY\]\]([\s\S]*?)\[\[/EGO_REPLY\]\]', raw)
if not m:
    err = re.search(r'\[\[EGO_ERROR\]\]([\s\S]*?)\[\[/EGO_ERROR\]\]', raw)
    print('[serp-aio] 失败: ' + (err.group(1)[:200] if err else raw.strip()[-300:]), file=sys.stderr)
    sys.exit(3)
rows = json.loads(m.group(1))
snap = {'date': datetime.datetime.now().strftime('%Y-%m-%d'), 'site': 'tradego-fasteners.com', 'rows': rows}
json.dump(snap, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
snap['rows'] = rows
hdr = f"{'查询':28} {'AIO':4} {'我们位次':8} {'AIO引用我们':10} 前三名"
print(hdr); print('-' * 100)
for r in rows:
    if r.get('error'):
        print(f"{r['q'][:26]:28} ERR  {r['error'][:50]}")
        continue
    ours = r.get('ours')
    pos = f"#{ours['rank']}" if ours else '-'
    cited = 'YES' if any('tradego' in c for c in r.get('cites', [])) else 'no'
    t3 = ', '.join(o['host'] for o in r.get('top3', []))
    print(f"{r['q'][:26]:28} {'YES' if r.get('aio') else 'no':4} {pos:8} {cited:10} {t3}")
aio_n = sum(1 for r in rows if r.get('aio'))
cited_n = sum(1 for r in rows if any('tradego' in c for c in r.get('cites', [])))
print(f"\nAIO 出现 {aio_n}/{len(rows)} 条；我们被 AIO 引用 {cited_n}/{len(rows)} 条；快照已存 {sys.argv[2]}")
PY

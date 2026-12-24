// 一次性：spam update（12-08~12-09）影响核查。只读 GSC API。
import { getAccessToken } from './lib/gsc-token.mjs';
import fs from 'fs';

const SITE = 'sc-domain:tradego-fasteners.com';
const token = await getAccessToken();
const H = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const URLQ = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`;

async function q(body) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 40000);
  try {
    const r = await fetch(URLQ, { method: 'POST', headers: H, body: JSON.stringify(body), signal: ctrl.signal });
    const j = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
    return j.rows || [];
  } finally { clearTimeout(t); }
}

const W = {
  pre:  ['2026-12-01', '2026-12-07'],   // spam update 前
  post: ['2026-12-10', '2026-12-16'],   // spam update 后（同长度7天）
  earlier: ['2026-11-20', '2026-11-30'],
};
const sum = (rows) => rows.reduce((a, x) => ({ clicks: a.clicks + x.clicks, impr: a.impr + x.impressions }), { clicks: 0, impr: 0 });

// 1) 逐日
const daily = await q({ startDate: '2026-10-25', endDate: '2026-12-17', dimensions: ['date'], rowLimit: 200 });
console.log('== 逐日 ==');
for (const d of daily) console.log(d.keys[0], String(d.clicks).padStart(4), String(d.impressions).padStart(7), (d.ctr * 100).toFixed(2) + '%', d.position.toFixed(1));

// 2) 三段窗口总量
const win = {};
for (const [k, [s, e]] of Object.entries(W)) {
  const rows = await q({ startDate: s, endDate: e, dimensions: [], rowLimit: 1 });
  win[k] = rows[0] ? { clicks: rows[0].clicks, impr: rows[0].impressions, pos: rows[0].position } : { clicks: 0, impr: 0, pos: 0 };
  console.log(`\n[${k}] ${s}~${e} clicks=${win[k].clicks} impr=${win[k].impr} pos=${win[k].pos.toFixed(1)}`);
}
const chg = (a, b) => `${(((b - a) / a) * 100).toFixed(1)}%`;
console.log(`\npre→post 点击 ${chg(win.pre.clicks, win.post.clicks)} / 展现 ${chg(win.pre.impr, win.post.impr)}`);

// 3) 按页面：pre vs post，找大跌与大增
const [preP, postP] = await Promise.all([
  q({ startDate: W.pre[0], endDate: W.pre[1], dimensions: ['page'], rowLimit: 25000 }),
  q({ startDate: W.post[0], endDate: W.post[1], dimensions: ['page'], rowLimit: 25000 }),
]);
const m = new Map();
const put = (rows, f) => rows.forEach(r => { const o = m.get(r.keys[0]) || { pre: 0, post: 0, preC: 0, postC: 0, prePos: 0, postPos: 0 }; o[f] = r.impressions; o[f + 'C'] = r.clicks; o[f + 'Pos'] = r.position; m.set(r.keys[0], o); });
put(preP, 'pre'); put(postP, 'post');
const arr = [...m.entries()].map(([p, v]) => ({ p, ...v, d: v.post - v.pre }));
const drops = arr.filter(x => x.pre >= 100).sort((a, b) => a.d - b.d).slice(0, 15);
const gains = arr.filter(x => x.post >= 100).sort((a, b) => b.d - a.d).slice(0, 10);
const goneZero = arr.filter(x => x.pre >= 50 && x.post === 0);
console.log(`\n== 展现≥100 的页面 ${arr.filter(x => x.pre >= 100).length} 个；累积展现：pre ${sum(preP).impr} → post ${sum(postP).impr}，独立落地页 pre ${preP.length} → post ${postP.length} ==`);
console.log(`pre≥50 且 post=0（彻底掉出）的页面：${goneZero.length} 个`);
console.log('\n-- 下跌最多 --');
drops.forEach(x => console.log(String(x.d).padStart(7), `${x.pre}→${x.post}`, x.p.replace('https://www.tradego-fasteners.com', '')));
console.log('\n-- 增长最多 --');
gains.forEach(x => console.log(String(x.d).padStart(7), `${x.pre}→${x.post}`, x.p.replace('https://www.tradego-fasteners.com', '')));

// 4) 查询维度：pre 有曝光的词在 post 是否消失（整词清零=可能被撤）
const [preQ, postQ] = await Promise.all([
  q({ startDate: W.pre[0], endDate: W.pre[1], dimensions: ['query'], rowLimit: 5000 }),
  q({ startDate: W.post[0], endDate: W.post[1], dimensions: ['query'], rowLimit: 5000 }),
]);
const qm = new Map();
postQ.forEach(r => qm.set(r.keys[0], { post: r.impressions, postPos: r.position }));
const qGone = preQ.filter(r => r.impressions >= 20 && !qm.has(r.keys[0]));
const qNew = postQ.filter(r => r.impressions >= 20 && !preQ.some(x => x.keys[0] === r.keys[0]));
console.log(`\n== 词：pre≥20曝光 ${preQ.filter(r => r.impressions >= 20).length} 个，其中 post 完全无曝光 ${qGone.length} 个；post 新增≥20曝光 ${qNew.length} 个 ==`);
console.log('-- 消失词 top --');
qGone.slice(0, 12).forEach(r => console.log(r.impressions, 'pos' + r.position.toFixed(1), r.keys[0].slice(0, 70)));

fs.mkdirSync('docs/geo-remediation-20261217', { recursive: true });
fs.writeFileSync('docs/geo-remediation-20261217/spam-update-check-20261220.json', JSON.stringify({ windows: win, daily, pages: arr, qGone, qNew }, null, 1));

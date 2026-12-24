// 一次性：spam update 核查第三段——older 批次周趋势（判断 -8% 是破位还是季节性）+ 高位页位次是否塌陷。
import { getAccessToken } from './lib/gsc-token.mjs';
import fs from 'fs';
const SITE = 'sc-domain:tradego-fasteners.com';
const token = await getAccessToken();
const H = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const URLQ = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`;
const BASE = 'https://www.tradego-fasteners.com';
async function q(body) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 40000);
  try {
    const r = await fetch(URLQ, { method: 'POST', headers: H, body: JSON.stringify(body), signal: ctrl.signal });
    const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300)); return j.rows || [];
  } finally { clearTimeout(t); }
}
const cohort = new Map();
for (const f of fs.readdirSync('content/articles').filter(f => f.endsWith('.json'))) {
  try { const j = JSON.parse(fs.readFileSync('content/articles/' + f, 'utf8')); const slug = j.slug || f.replace(/\.json$/, '');
    const d = (j.date || j.publishedAt || j.publishDate || '').slice(0, 10);
    const c = d >= '2026-12-04' ? 'batch-1204' : (d >= '2026-11-23' ? 'batch-1123' : 'older');
    for (const l of ['en','de','es','fr','pt','ru','ar','zh','ja','hi']) cohort.set(`/${l}/industry/${slug}/`, c);
  } catch {}
}
// 周趋势：按 page 取 10-01 起，本地按 ISO 周聚合
const rows = await q({ startDate: '2026-10-01', endDate: '2026-12-17', dimensions: ['page', 'date'], rowLimit: 25000 });
const weeks = new Map();
for (const r of rows) {
  const p = r.keys[0].replace(BASE, ''); const c = cohort.get(p) || 'non-article';
  const d = new Date(r.keys[1] + 'T00:00:00Z');
  const mon = new Date(d); mon.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  const k = `${c}|${mon.toISOString().slice(0, 10)}`;
  const o = weeks.get(k) || { impr: 0, clicks: 0, pages: new Set() };
  o.impr += r.impressions; o.clicks += r.clicks; o.pages.add(p); weeks.set(k, o);
}
const dates = [...new Set([...weeks.keys()].map(k => k.split('|')[1]))].sort();
console.log('周起始      older曝光(页数)  1123曝光(页数)  1204曝光(页数)  non-art曝光');
for (const d of dates) {
  const g = (c) => weeks.get(`${c}|${d}`) || { impr: 0, pages: new Set() };
  const o = g('older'), b = g('batch-1123'), n = g('batch-1204'), na = g('non-article');
  console.log(`${d}  ${String(o.impr).padStart(6)}(${o.pages.size})  ${String(b.impr).padStart(6)}(${b.pages.size})  ${String(n.impr).padStart(5)}(${n.pages.size})  ${String(na.impr).padStart(5)}`);
}
// 高位页：pre 位置<=10 且曝光>=40，看 post 位置
const [pre, post] = await Promise.all([
  q({ startDate: '2026-12-01', endDate: '2026-12-07', dimensions: ['page'], rowLimit: 25000 }),
  q({ startDate: '2026-12-10', endDate: '2026-12-16', dimensions: ['page'], rowLimit: 25000 }),
]);
const pm = new Map(post.map(r => [r.keys[0], r]));
const hi = pre.filter(r => r.position <= 10 && r.impressions >= 40);
console.log(`\n== pre 位置≤10 且曝光≥40 的页面 ${hi.length} 个 ==`);
for (const r of hi.sort((a, b) => b.impressions - a.impressions)) {
  const y = pm.get(r.keys[0]);
  console.log(`  ${r.impressions}→${y ? y.impressions : 0}  pos${r.position.toFixed(1)}→${y ? y.position.toFixed(1) : 'gone'}  ${r.keys[0].replace(BASE, '')}`);
}

// 一次性：spam update 核查第二段——按发文批次归因 + 三个大跌页取证 + 12-04 批次抽样收录状态。
import { getAccessToken } from './lib/gsc-token.mjs';
import fs from 'fs';

const SITE = 'sc-domain:tradego-fasteners.com';
const token = await getAccessToken();
const H = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const base = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}`;
const BASE = 'https://www.tradego-fasteners.com';

async function q(body) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 40000);
  try {
    const r = await fetch(`${base}/searchAnalytics/query`, { method: 'POST', headers: H, body: JSON.stringify(body), signal: ctrl.signal });
    const j = await r.json();
    if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
    return j.rows || [];
  } finally { clearTimeout(t); }
}
const PRE = ['2026-12-01', '2026-12-07'], POST = ['2026-12-10', '2026-12-16'];
const OLD = ['2026-11-01', '2026-11-14'];

// 本地文章 → 发布批次 → 路由
const dir = 'content/articles';
const cohort = new Map(); // path -> cohort
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  try {
    const j = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
    const slug = j.slug || f.replace(/\.json$/, '');
    const d = (j.date || j.publishedAt || j.publishDate || '').slice(0, 10);
    let c = 'older';
    if (d >= '2026-12-04') c = 'batch-1204';
    else if (d >= '2026-11-23' && d < '2026-12-04') c = 'batch-1123';
    for (const loc of ['en', 'de', 'es', 'fr', 'pt', 'ru', 'ar', 'zh', 'ja', 'hi']) cohort.set(`/${loc}/industry/${slug}/`, c);
  } catch {}
}
console.log('文章路由映射条数', cohort.size);

async function agg(dim) {
  const r = await q({ startDate: PRE[0], endDate: POST[1], dimensions: [dim], rowLimit: 25000 });
  return r;
}
const byPage = await agg('page');
const C = {};
for (const r of byPage) {
  const p = r.keys[0].replace(BASE, '');
  const c = cohort.get(p) || 'non-article';
  const wk = r.keys[0] && null;
  C[c] = C[c] || { pre: 0, post: 0, preC: 0, postC: 0 };
  // 需要分窗，单次拿不到；用两次查询替代
}
async function windowAgg(dim, w) {
  return q({ startDate: w[0], endDate: w[1], dimensions: [dim], rowLimit: 25000 });
}
const [prePage, postPage, oldPage] = await Promise.all([windowAgg('page', PRE), windowAgg('page', POST), windowAgg('page', OLD)]);
const build = (rows) => {
  const m = new Map();
  for (const r of rows) { const p = r.keys[0].replace(BASE, ''); const c = cohort.get(p) || 'non-article'; const o = m.get(c) || { clicks: 0, impr: 0, pages: 0 }; o.clicks += r.clicks; o.impr += r.impressions; o.pages++; m.set(c, o); }
  return m;
};
const preC = build(prePage), postC = build(postPage), oldC = build(oldPage);
console.log('\n== 批次归因（同长度7天）==');
for (const c of ['older', 'batch-1123', 'batch-1204', 'non-article']) {
  const a = preC.get(c) || { clicks: 0, impr: 0, pages: 0 }, b = postC.get(c) || { clicks: 0, impr: 0, pages: 0 };
  const pct = a.impr ? (((b.impr - a.impr) / a.impr) * 100).toFixed(0) + '%' : 'n/a';
  console.log(`${c.padEnd(12)} 展现 ${String(a.impr).padStart(6)} → ${String(b.impr).padStart(6)} (${pct})  点击 ${a.clicks} → ${b.clicks}  落地页数 ${a.pages} → ${b.pages}`);
}

// 三个大跌页：词级取证
const targets = [
  '/en/industry/fastener-galvanic-corrosion-prevention-guide/',
  '/en/industry/china-zimbabwe-fastener-shipping-container-guide/',
  '/en/industry/ibr-roofing-nails-installation-guide/',
];
console.log('\n== 大跌页词级取证（pre → post）==');
for (const tp of targets) {
  const f = [{ dimension: 'page', operator: 'equals', expression: BASE + tp }];
  const [a, b] = await Promise.all([
    q({ startDate: PRE[0], endDate: PRE[1], dimensions: ['query'], dimensionFilterGroups: [{ filters: f }], rowLimit: 8 }),
    q({ startDate: POST[0], endDate: POST[1], dimensions: ['query'], dimensionFilterGroups: [{ filters: f }], rowLimit: 8 }),
  ]);
  console.log('\n' + tp + `  合计 ${a.reduce((s, x) => s + x.impressions, 0)} → ${b.reduce((s, x) => s + x.impressions, 0)}`);
  const bm = new Map(b.map(x => [x.keys[0], x]));
  for (const x of a.slice(0, 5)) {
    const y = bm.get(x.keys[0]);
    console.log(`   ${x.keys[0].slice(0, 55).padEnd(56)} ${String(x.impressions).padStart(4)} pos${x.position.toFixed(1)} → ${y ? y.impressions + ' pos' + y.position.toFixed(1) : '0（消失）'}`);
  }
}

// 12-04 批次抽样：收录状态
const sample = [...cohort.entries()].filter(([, c]) => c === 'batch-1204').map(([p]) => p).slice(0, 12);
console.log('\n== 12-04 批次抽样（URL Inspection，n=' + sample.length + '）==');
const states = {};
for (const p of sample) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      method: 'POST', headers: H, signal: ctrl.signal,
      body: JSON.stringify({ inspectionUrl: BASE + p, siteUrl: SITE, languageCode: 'en-US' }),
    });
    const j = await r.json();
    const s = j?.inspectionResult?.indexStatusResult || {};
    const key = `${s.verdict || '?'} | ${s.coverageState || '?'} | robots=${s.robotsTxtState || '?'} | canon=${(s.googleCanonicalUrl || '').replace(BASE, '') || '?'}`;
    states[key] = (states[key] || 0) + 1;
    console.log(`  ${(s.coverageState || '?').padEnd(28)} ${p}`);
  } catch (e) { console.log('  ERR', p, String(e).slice(0, 80)); }
  finally { clearTimeout(t); }
}
console.log('\n汇总:'); Object.entries(states).forEach(([k, v]) => console.log(`  ${v}×  ${k}`));

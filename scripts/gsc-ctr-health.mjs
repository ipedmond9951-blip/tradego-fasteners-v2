// GSC CTR 体检（对应抖音"谷歌考试/CTR 试用"复盘口径）：只读 API，不写站点。
// 用法: node scripts/gsc-ctr-health.mjs [天数，默认30] [--json 输出到 docs/geo-remediation-YYYYMMDD/]
// 输出：总量 / 按发文批次拆分 CTR / 零点击页占比 / 前十位零点击词（标题+首段改写候选）。
import { getAccessToken } from './lib/gsc-token.mjs';
import fs from 'fs';
import path from 'path';

const days = Number(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 30);
const wantJson = process.argv.includes('--json');
const SITE = 'sc-domain:tradego-fasteners.com';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

const token = await getAccessToken();
const H = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const end = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
const start = new Date(Date.now() - (days + 3) * 86400000).toISOString().slice(0, 10);

async function q(dims, rowLimit = 5000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  try {
    const r = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
      method: 'POST', headers: H, body: JSON.stringify({ startDate: start, endDate: end, dimensions: dims, rowLimit }),
      signal: ctrl.signal,
    });
    const j = await r.json();
    if (j.error) throw new Error(JSON.stringify(j.error));
    return j.rows || [];
  } finally {
    clearTimeout(timer);
  }
}

// 文章发布日期映射，用于按批次归因
const dateBySlug = {};
const artDir = path.join(REPO, 'content/articles');
if (fs.existsSync(artDir)) {
  for (const f of fs.readdirSync(artDir)) {
    if (!f.endsWith('.json')) continue;
    const d = JSON.parse(fs.readFileSync(path.join(artDir, f)));
    dateBySlug[d.slug] = d.date;
  }
}

function cohortOf(url) {
  const m = url.match(/\/industry\/([^/?]+)\/?$/);
  if (!m) return 'non-article';
  const date = dateBySlug[m[1]];
  if (!date) return 'article-unmatched';
  // 同一发文日视为一个批次；其余归 older
  return date === '2026-12-04' ? 'batch-2026-12-04' : date === '2026-11-23' ? 'batch-2026-11-23' : 'older';
}

const total = (await q([], 1))[0] || { clicks: 0, impressions: 0, position: 0 };
const pages = await q(['page']);
const queries = await q(['query']);
const pairs = await q(['query', 'page']);
// 搜索外观 / 国家：判断"是不是被 SERP 特性挤压"和"哪个市场白曝光"
let appearance = [], countries = [];
try { appearance = await q(['searchAppearance'], 20); } catch (e) { appearance = []; }
try { countries = await q(['country'], 20); } catch (e) { countries = []; }

// 位置基准 CTR（业界经验曲线，用于算"本来该有几个点击"）
function benchCtr(pos) {
  if (pos <= 1.5) return 0.28; if (pos <= 2.5) return 0.15; if (pos <= 3.5) return 0.11;
  if (pos <= 4.5) return 0.08; if (pos <= 5.5) return 0.06; if (pos <= 6.5) return 0.045;
  if (pos <= 7.5) return 0.035; if (pos <= 8.5) return 0.028; if (pos <= 9.5) return 0.023;
  if (pos <= 10.5) return 0.02; if (pos <= 12.5) return 0.015; if (pos <= 15.5) return 0.01;
  return 0.005;
}
const COMMERCIAL = ['supplier', 'manufacturer', 'wholesale', 'bulk', 'price', 'buy', 'size', 'dimension',
  'spec', 'din', 'iso', 'grade', 'standard', 'chart', 'table', 'types', 'vs'];
function intent(qq) {
  const s = qq.toLowerCase();
  return COMMERCIAL.some(w => s.includes(w)) ? 'commercial' : 'informational';
}
// 可执行候选：零点击 + 有排名 + 期望点击 >= 3（低于这个量级，零点击就是统计噪声，不值得改）
const actionable = pairs
  .filter(r => r.clicks === 0 && r.position <= 15 && r.impressions * benchCtr(r.position) >= 3)
  .map(r => ({
    query: r.keys[0], url: r.keys[1].replace('https://www.tradego-fasteners.com', ''),
    impressions: r.impressions, position: +r.position.toFixed(1),
    expectedClicks: +(r.impressions * benchCtr(r.position)).toFixed(1),
    intent: intent(r.keys[0]),
  }))
  .sort((a, b) => b.expectedClicks - a.expectedClicks);

const C = {};
for (const r of pages) {
  const c = cohortOf(r.keys[0]);
  const x = C[c] || (C[c] = { n: 0, clicks: 0, impr: 0, pw: 0, zeroImpr: 0, zeroPages: 0 });
  x.n += 1; x.clicks += r.clicks; x.impr += r.impressions; x.pw += r.position * r.impressions;
  if (r.clicks === 0) { x.zeroPages += 1; x.zeroImpr += r.impressions; }
}

const cohorts = {};
for (const [k, v] of Object.entries(C).sort((a, b) => b[1].impr - a[1].impr)) {
  cohorts[k] = {
    pages: v.n, clicks: v.clicks, impressions: v.impr,
    ctr: v.impr ? +(v.clicks / v.impr * 100).toFixed(2) : 0,
    avgPosition: v.impr ? +(v.pw / v.impr).toFixed(1) : 0,
    zeroClickPages: v.zeroPages,
    zeroClickImprShare: v.impr ? +(v.zeroImpr / v.impr * 100).toFixed(1) : 0,
  };
}

const zeroPages = pages.filter(x => x.clicks === 0 && x.impressions >= 30);
const zeroImpr = zeroPages.reduce((a, x) => a + x.impressions, 0);
const top10zero = queries
  .filter(r => r.clicks === 0 && r.position <= 10 && r.impressions >= 20)
  .sort((a, b) => b.impressions - a.impressions)
  .map(r => ({ query: r.keys[0], impressions: r.impressions, position: +r.position.toFixed(1) }));

console.log(`窗口 ${start} ~ ${end}（GSC 延迟约 3 天）`);
console.log(`总量: ${total.clicks} clicks / ${total.impressions} impressions / CTR ${total.impressions ? (total.clicks / total.impressions * 100).toFixed(2) : 'n/a'}% / 位置 ${total.position.toFixed(1)}`);
console.log('\n按批次:');
for (const [k, v] of Object.entries(cohorts)) {
  console.log(`  ${k.padEnd(20)} 页数 ${String(v.pages).padStart(3)} clicks ${String(v.clicks).padStart(4)} impr ${String(v.impressions).padStart(6)} CTR ${v.ctr.toFixed(2).padStart(6)}% 位置 ${v.avgPosition.toFixed(1).padStart(5)} 零点击曝光占比 ${v.zeroClickImprShare}%`);
}
console.log(`\n零点击页(≥30 曝光): ${zeroPages.length} 个，占总曝光 ${total.impressions ? (zeroImpr / total.impressions * 100).toFixed(1) : 'n/a'}%`);
console.log('\n前十位零点击词（仅作观察，imp<100 的零点击基本是噪声，别据此改标题）:');
for (const r of top10zero) console.log(`  ${String(r.impressions).padStart(4)} impr pos${r.position}  ${r.query}`);

// 白曝光市场：曝光大、CTR 接近 0 的国家，说明"看得到不点"，是定位/品牌问题不是文案问题
if (countries.length) {
  console.log('\n按国家（曝光 TOP8，看哪个市场只给曝光不给点击）:');
  for (const c of countries.slice(0, 8)) {
    const ctr = c.impressions ? (c.clicks / c.impressions * 100) : 0;
    console.log(`  ${c.keys[0].padEnd(5)} ${String(c.impressions).padStart(6)} impr ${String(c.clicks).padStart(3)} clk  CTR ${ctr.toFixed(2).padStart(5)}%`);
  }
}
if (appearance.length) {
  console.log('\n搜索外观（SERP 特性，只统计带特性的曝光）:');
  for (const a of appearance) console.log(`  ${a.keys[0].padEnd(18)} ${String(a.impressions).padStart(5)} impr ${String(a.clicks).padStart(3)} clk`);
}

console.log(`\n可执行候选（零点击且期望点击≥3，按期望损失排序，共 ${actionable.length} 条）:`);
for (const r of actionable.slice(0, 15)) {
  console.log(`  [${r.intent}] 期望丢 ${String(r.expectedClicks).padStart(5)} 次点击 | ${String(r.impressions).padStart(4)} impr pos${String(r.position).padStart(4)} | ${r.query}  →  ${r.url}`);
}
const noopImpr = pairs.filter(r => r.clicks === 0 && r.impressions * benchCtr(r.position) < 3).reduce((a, r) => a + r.impressions, 0);
console.log(`\n噪声带（零点击但期望点击<3，改标题无意义）: 曝光 ${noopImpr}，占可归因曝光 ${pairs.reduce((a, r) => a + r.impressions, 0) ? (noopImpr / pairs.reduce((a, r) => a + r.impressions, 0) * 100).toFixed(1) : 0}%`);

if (wantJson) {
  const outDir = path.join(REPO, 'docs/geo-remediation-' + end.slice(0, 10).replace(/-/g, ''));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'ctr-health.json'), JSON.stringify({ window: { start, end }, total, cohorts, zeroClickPages: zeroPages.length, zeroClickImprShare: total.impressions ? +(zeroImpr / total.impressions * 100).toFixed(1) : 0, top10zeroQueries: top10zero, actionable, searchAppearance: appearance.map(a => ({ feature: a.keys[0], clicks: a.clicks, impressions: a.impressions })), byCountry: countries.map(c => ({ country: c.keys[0], clicks: c.clicks, impressions: c.impressions, ctr: +(c.clicks / c.impressions * 100).toFixed(2) })) }, null, 2));
  console.log(`\nJSON 已写入 ${outDir}/ctr-health.json`);
}

// GSC 周报：总量 / 页面类型 / 语种 / 零点击 / 机会词
// 用法: node scripts/gsc-insight.mjs [天数，默认31]
import { GoogleAuth } from 'google-auth-library';

const days = Number(process.argv[2] || 31);
const SITE = 'sc-domain:tradego-fasteners.com';
const auth = new GoogleAuth({ keyFile: '/Users/zhangming/.env/tradebrain-ga4.json', scopes: ['https://www.googleapis.com/auth/webmasters.readonly'] });
const token = (await (await auth.getClient()).getAccessToken()).token;
const H = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
const end = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
const start = new Date(Date.now() - (days + 3) * 86400000).toISOString().slice(0, 10);

async function q(dims, rowLimit = 2000) {
  const r = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
    method: 'POST', headers: H, body: JSON.stringify({ startDate: start, endDate: end, dimensions: dims, rowLimit })
  });
  const j = await r.json();
  if (j.error) throw new Error(JSON.stringify(j.error));
  return j.rows || [];
}

const pct = (a, b) => (b ? (a / b * 100).toFixed(2) + '%' : 'n/a');
const typeOf = (p) => {
  const path = p.replace('https://www.tradego-fasteners.com', '');
  if (/^\/[a-z]{2}\/$/.test(path) || path === '/') return 'home';
  if (/\/products\/[^/]+\/$/.test(path)) return 'product-detail';
  if (/\/products\/$/.test(path)) return 'products-index';
  if (/\/industry\/[^/]+\/$/.test(path)) return 'article';
  if (/\/industry\/category\//.test(path)) return 'category';
  if (/\/industry\/$/.test(path)) return 'industry-index';
  if (/\/markets\//.test(path)) return 'market';
  if (/\/standards\//.test(path)) return 'standards';
  return 'other';
};

const total = await q([], 1);
const pages = await q(['page']);
const queries = await q(['query']);

console.log(`窗口 ${start} ~ ${end}（GSC 数据延迟约 3 天）`);
const t = total[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
console.log(`总量: ${t.clicks} clicks / ${t.impressions} impressions / CTR ${pct(t.clicks, t.impressions)} / 平均位置 ${t.position.toFixed(1)}`);

const byType = {};
for (const r of pages) {
  const k = typeOf(r.keys[0]);
  byType[k] = byType[k] || { c: 0, i: 0, n: 0, pw: 0 };
  byType[k].c += r.clicks; byType[k].i += r.impressions; byType[k].n += 1; byType[k].pw += r.position * r.impressions;
}
console.log('\n按页面类型:');
Object.entries(byType).sort((a, b) => b[1].i - a[1].i).forEach(([k, v]) =>
  console.log(`  ${k.padEnd(15)} 页数 ${String(v.n).padStart(3)}  clicks ${String(v.c).padStart(4)}  impr ${String(v.i).padStart(6)}  CTR ${pct(v.c, v.i).padStart(6)}  位置 ${(v.pw / v.i).toFixed(1)}`));

const byLoc = {};
for (const r of pages) {
  const m = r.keys[0].match(/tradego-fasteners\.com\/([a-z]{2})\//);
  const k = m ? m[1] : 'root';
  byLoc[k] = byLoc[k] || { c: 0, i: 0, n: 0 };
  byLoc[k].c += r.clicks; byLoc[k].i += r.impressions; byLoc[k].n += 1;
}
console.log('\n按语种:');
Object.entries(byLoc).sort((a, b) => b[1].i - a[1].i).forEach(([k, v]) =>
  console.log(`  ${k}  页数 ${String(v.n).padStart(3)}  clicks ${String(v.c).padStart(4)}  impr ${String(v.i).padStart(6)}  CTR ${pct(v.c, v.i)}`));

const zero = pages.filter(x => x.clicks === 0 && x.impressions >= 30).sort((a, b) => b.impressions - a.impressions);
const zeroImpr = zero.reduce((a, x) => a + x.impressions, 0);
console.log(`\n零点击页(>=30 曝光): ${zero.length} 个，占曝光 ${pct(zeroImpr, t.impressions)}`);
zero.slice(0, 10).forEach(x => console.log(`  ${String(x.impressions).padStart(4)} impr  位置 ${x.position.toFixed(1).padStart(5)}  ${x.keys[0].replace('https://www.tradego-fasteners.com', '')}`));

const opp = queries.filter(r => r.impressions >= 40 && r.position <= 25).sort((a, b) => b.impressions - a.impressions);
console.log(`\n机会词(>=40 曝光且位置<=25): ${opp.length} 个`);
opp.slice(0, 15).forEach(r => console.log(`  ${String(r.impressions).padStart(4)} impr  ${String(r.clicks)} clicks  位置 ${r.position.toFixed(1).padStart(5)}  ${r.keys[0]}`));

#!/usr/bin/env node
/**
 * 北极星基线快照（2026-12-28 建）
 *
 * 为什么不用 CTR 做 KPI：本站在 US/ZA/DE 等主市场的头部词已被 AI Overview 占据，
 * 排 #1 也可能是 0 点击（ibr nails 实测：US 参数 #1，GSC 实际流量在南非移动端、位次 2.2、38 次展示 0 点击）。
 * 所以北极星锁「非品牌自然点击 / 28 天」，辅以观测词的「展示 + 位次」看趋势。
 *
 * 用法：node scripts/seo-baseline.mjs [--days 28] [--out data/seo-baseline-YYYY-MM-DD.json]
 * 依赖：scripts/lib/gsc-token.mjs 的 getAccessToken()（SA: /Users/zhangming/.env/tradebrain-ga4.json）
 */
import fs from 'fs';
import path from 'path';
import { getAccessToken } from './lib/gsc-token.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = encodeURIComponent('sc-domain:tradego-fasteners.com');
const ENDPOINT = `https://www.googleapis.com/webmasters/v3/sites/${SITE}/searchAnalytics/query`;

const args = process.argv.slice(2);
const argOf = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const DAYS = Number(argOf('--days', 28));

const bj = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
const OUT = argOf('--out', path.join(ROOT, 'data', `seo-baseline-${bj}.json`));

const iso = (d) => d.toISOString().slice(0, 10);
// GSC 数据有 2-3 天滞后，取到前天为止
const end = new Date(Date.now() - 3 * 864e5);
const start = new Date(end.getTime() - (DAYS - 1) * 864e5);
const RANGE = { startDate: iso(start), endDate: iso(end) };

const watchlist = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'serp-watchlist.json'), 'utf8')).queries;

async function q(token, body) {
  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`GSC ${r.status}: ${JSON.stringify(j).slice(0, 200)}`);
  return j.rows || [];
}

const token = await getAccessToken();
const flat = (r) => ({ clicks: r.clicks, impressions: r.impressions, ctr: +(r.ctr * 100).toFixed(2), position: +r.position.toFixed(1) });

// 站点整体（28 天）
const site = flat((await q(token, { ...RANGE, dimensions: [], rowLimit: 1 }))[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 });

// 全部词（按点击排序，用于看头部词结构）
const allQueries = (await q(token, { ...RANGE, dimensions: ['query'], rowLimit: 500 }))
  .map((r) => ({ q: r.keys[0], ...flat(r) }));

// 观测词逐个取（用 dimensionFilter 精确匹配，避免模糊包含）
const watched = [];
for (const w of watchlist) {
  const rows = await q(token, {
    ...RANGE,
    dimensions: ['query', 'country', 'device'],
    dimensionFilterGroups: [{ filters: [{ dimension: 'query', operator: 'equals', expression: w.q }] }],
    rowLimit: 100,
  });
  const agg = rows.reduce(
    (a, r) => ({ clicks: a.clicks + r.clicks, impressions: a.impressions + r.impressions }),
    { clicks: 0, impressions: 0 },
  );
  const byCountry = rows
    .map((r) => ({ country: r.keys[1], device: r.keys[2], ...flat(r) }))
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 4);
  watched.push({ ...w, ...agg, ctr: agg.impressions ? +((agg.clicks / agg.impressions) * 100).toFixed(2) : 0, slices: byCountry });
}

const out = {
  generatedAt: new Date().toISOString(),
  range: RANGE,
  days: DAYS,
  northStar: '非品牌自然点击 / 28 天',
  site,
  watched,
  topQueries: allQueries.slice(0, 40),
};

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(`已写 ${OUT}`);
console.log(`站点 ${RANGE.startDate}..${RANGE.endDate}: ${site.clicks} 点击 / ${site.impressions} 展示 / CTR ${site.ctr}% / 位次 ${site.position}`);
for (const w of watched) {
  const s = w.slices[0];
  const where = s ? `主流量 ${s.country}/${s.device} ${s.impressions}展示` : '无展示';
  console.log(`  ${w.q.padEnd(32)} ${String(w.clicks).padStart(3)}点击 ${String(w.impressions).padStart(5)}展示 CTR ${String(w.ctr).padStart(5)}% | ${where}`);
}

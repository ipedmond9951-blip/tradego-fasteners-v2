// Cloudflare Pages 高级模式 worker（out/_worker.js）
// 承接原 Vercel middleware（src/proxy.ts）在静态托管下做不了的部分：
//   1) 根路径 "/" 及无语言前缀路径 → 按 cf.country 跳 /<lang>/（geoConfig 与原版一致，98 条）
//   2) /go?k=<token> 破例入口（写 30 天 cookie 后回 /en/）
//   3) GEO_BLOCK=1 时的大陆拦截逻辑保留（当前 blocked 为空 = 全放行，与原线上一致）
//   4) /api/* 自托管（2026-12-24 起）：报价/询盘/客服/钢价/WhatsApp 订阅在本 Worker 内实现，
//      只有尚未迁移的接口才回源 Vercel（该上游已因 Hobby 暂停而 402，仅作兜底）
const REDIRECTS = []; // __GEN__ 由 scripts/cf-gen-redirects.mjs 生成并在 cf-prepare.sh 注入
const API_CATALOG = {}; // __API_CATALOG__ 由 scripts/cf-gen-api-catalog.mjs 生成并在 cf-prepare.sh 注入
const GEO = {
"US": {
"lang": "en",
"currency": "USD"
},
"GB": {
"lang": "en",
"currency": "GBP"
},
"AU": {
"lang": "en",
"currency": "AUD"
},
"NZ": {
"lang": "en",
"currency": "NZD"
},
"CA": {
"lang": "en",
"currency": "CAD"
},
"IE": {
"lang": "en",
"currency": "EUR"
},
"NG": {
"lang": "en",
"currency": "USD"
},
"KE": {
"lang": "en",
"currency": "USD"
},
"ZA": {
"lang": "en",
"currency": "ZAR"
},
"ZW": {
"lang": "en",
"currency": "USD"
},
"GH": {
"lang": "en",
"currency": "GHS"
},
"TZ": {
"lang": "en",
"currency": "TZS"
},
"UG": {
"lang": "en",
"currency": "UGX"
},
"ET": {
"lang": "en",
"currency": "ETB"
},
"BW": {
"lang": "en",
"currency": "BWP"
},
"ZM": {
"lang": "en",
"currency": "ZMW"
},
"MW": {
"lang": "en",
"currency": "MWK"
},
"MU": {
"lang": "en",
"currency": "MUR"
},
"NA": {
"lang": "en",
"currency": "NAD"
},
"SZ": {
"lang": "en",
"currency": "SZL"
},
"LS": {
"lang": "en",
"currency": "LSL"
},
"RW": {
"lang": "en",
"currency": "RWF"
},
"SS": {
"lang": "en",
"currency": "SSP"
},
"IN": {
"lang": "hi",
"currency": "INR"
},
"KR": {
"lang": "en",
"currency": "KRW"
},
"CN": {
"lang": "zh",
"currency": "CNY"
},
"HK": {
"lang": "zh",
"currency": "CNY"
},
"TW": {
"lang": "zh",
"currency": "CNY"
},
"MO": {
"lang": "zh",
"currency": "CNY"
},
"MX": {
"lang": "es",
"currency": "MXN"
},
"AR": {
"lang": "es",
"currency": "ARS"
},
"CO": {
"lang": "es",
"currency": "COP"
},
"CL": {
"lang": "es",
"currency": "CLP"
},
"PE": {
"lang": "es",
"currency": "PEN"
},
"EC": {
"lang": "es",
"currency": "USD"
},
"VE": {
"lang": "es",
"currency": "USD"
},
"CU": {
"lang": "es",
"currency": "USD"
},
"ES": {
"lang": "es",
"currency": "EUR"
},
"SA": {
"lang": "ar",
"currency": "SAR"
},
"AE": {
"lang": "ar",
"currency": "AED"
},
"EG": {
"lang": "ar",
"currency": "EGP"
},
"IQ": {
"lang": "ar",
"currency": "IQD"
},
"KW": {
"lang": "ar",
"currency": "KWD"
},
"QA": {
"lang": "ar",
"currency": "QAR"
},
"BH": {
"lang": "ar",
"currency": "BHD"
},
"OM": {
"lang": "ar",
"currency": "OMR"
},
"JO": {
"lang": "ar",
"currency": "JOD"
},
"LB": {
"lang": "ar",
"currency": "LBP"
},
"DZ": {
"lang": "ar",
"currency": "DZD"
},
"MA": {
"lang": "ar",
"currency": "MAD"
},
"TN": {
"lang": "ar",
"currency": "TND"
},
"LY": {
"lang": "ar",
"currency": "LYD"
},
"SD": {
"lang": "ar",
"currency": "SDG"
},
"FR": {
"lang": "fr",
"currency": "EUR"
},
"CM": {
"lang": "fr",
"currency": "XAF"
},
"CG": {
"lang": "fr",
"currency": "XAF"
},
"CD": {
"lang": "fr",
"currency": "CDF"
},
"SN": {
"lang": "fr",
"currency": "XOF"
},
"CI": {
"lang": "fr",
"currency": "XOF"
},
"BF": {
"lang": "fr",
"currency": "XOF"
},
"ML": {
"lang": "fr",
"currency": "XOF"
},
"NE": {
"lang": "fr",
"currency": "XOF"
},
"TD": {
"lang": "fr",
"currency": "XAF"
},
"GA": {
"lang": "fr",
"currency": "XAF"
},
"DJ": {
"lang": "fr",
"currency": "DJF"
},
"MG": {
"lang": "fr",
"currency": "MGA"
},
"BE": {
"lang": "fr",
"currency": "EUR"
},
"CH": {
"lang": "fr",
"currency": "CHF"
},
"BR": {
"lang": "pt",
"currency": "BRL"
},
"PT": {
"lang": "pt",
"currency": "EUR"
},
"MZ": {
"lang": "pt",
"currency": "MZN"
},
"AO": {
"lang": "pt",
"currency": "AOA"
},
"GW": {
"lang": "pt",
"currency": "XOF"
},
"RU": {
"lang": "ru",
"currency": "RUB"
},
"UA": {
"lang": "ru",
"currency": "UAH"
},
"BY": {
"lang": "ru",
"currency": "BYN"
},
"KZ": {
"lang": "ru",
"currency": "KZT"
},
"UZ": {
"lang": "ru",
"currency": "UZS"
},
"TJ": {
"lang": "ru",
"currency": "TJS"
},
"TM": {
"lang": "ru",
"currency": "TMT"
},
"KG": {
"lang": "ru",
"currency": "KGS"
},
"JP": {
"lang": "ja",
"currency": "JPY"
},
"DE": {
"lang": "de",
"currency": "EUR"
},
"AT": {
"lang": "de",
"currency": "EUR"
},
"LI": {
"lang": "de",
"currency": "CHF"
},
"IT": {
"lang": "en",
"currency": "EUR"
},
"NL": {
"lang": "en",
"currency": "EUR"
},
"PL": {
"lang": "en",
"currency": "PLN"
},
"SE": {
"lang": "en",
"currency": "SEK"
},
"DK": {
"lang": "en",
"currency": "DKK"
},
"FI": {
"lang": "en",
"currency": "EUR"
},
"GR": {
"lang": "en",
"currency": "EUR"
},
"CZ": {
"lang": "en",
"currency": "CZK"
},
"RO": {
"lang": "en",
"currency": "RON"
},
"HU": {
"lang": "en",
"currency": "HUF"
},
"NO": {
"lang": "en",
"currency": "NOK"
},
"SK": {
"lang": "en",
"currency": "EUR"
},
"default": {
"lang": "en",
"currency": "USD"
}
};
const LOCALES = ['en','zh','es','ar','fr','pt','ru','ja','de','hi'];
const BLOCKED = [];            // 线上 2026-11-29 起 GEO_BLOCK 未开启，大陆放行
const BYPASS_COOKIE = 'tg_geo_ok';
const BYPASS_TOKEN = 'b7f3c1a9d24e6f80';
const CRAWLER_UA = /bot|crawl|spider|slurp|bingpreview|google-inspectiontool/i;

function blockedPage(country) {
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Region not available — TradeGo Fasteners</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f5f7fa;font:15px/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#1f2937;padding:24px}.card{max-width:560px;background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:32px}h1{font-size:22px;margin:0 0 12px;color:#0f2d4a}p{margin:0 0 10px}.small{color:#6b7280;font-size:13px;margin-top:16px}a{color:#0b63a8}</style></head>
<body><div class="card"><h1>This site is not available in your region</h1>
<p>TradeGo Fasteners serves overseas buyers only.</p>
<p>本站面向海外客户。如需产品资料或报价，请联系 sales@tradego-fasteners.com 或 WhatsApp +86 159 6340 9951。</p>
<p class="small">Region detected: ${country}</p></div></body></html>`;
}

// ════════════════════════════════════════════════════════════════════════════
// API 自托管（2026-12-24 起 /api 不再回源 Vercel）
//
// 背景：Vercel 团队 2026-12-23 因 Hobby fair-use（Fast Origin Transfer 超额）被暂停，
// 全部部署返回 402 DEPLOYMENT_DISABLED，暂停到 2027-01-22。站点的询盘、报价、客服、
// 钢价四个接口原先靠 out/_worker.js 反代到 tradego-fasteners.vercel.app，随之中断。
// 这里按 src/app/api 的原实现逐个搬到 Worker 内：定价规则（lib/pricing.ts）、询盘
// 校验与投递顺序（lib/inquiries.ts）、Telegram 文案（lib/lead-telegram.ts）保持同源。
//
// 凭据（Pages 项目环境变量，缺失即静默跳过，不阻塞主流程）：
//   TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID  即时提醒
//   RESEND_API_KEY / INQUIRY_EMAIL         销售邮件 + 客户回执
// ════════════════════════════════════════════════════════════════════════════

const API_SITE = 'https://www.tradego-fasteners.com';
const API_TG_CHAT_DEFAULT = '8758157215';

// ---- 定价（与 src/lib/pricing.ts 逐行对齐：slug 哈希 → 1000±(5..40) 美元/吨）----
const P_BASE = 1000, P_MIN_OFFSET = 5, P_MAX_OFFSET = 40, P_PREMIUM_MIN = 1400;
const P_PREMIUM = new Set([
  'stainless-steel-roofing-nails', 'stainless-tek-screws-410', 'wedge-anchor-stainless-304',
  'drop-in-anchor-stainless-316', 'threaded-rod-stainless-304', 'allen-bolts', 'stud-bolts',
  'hex-bolt-grade-10-9-hdg', 'astm-a193-b7-stud-bolts', 'astm-a325-structural-bolt-set',
  'din934-hex-nut-class-10',
]);
function slugHash(slug) {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return h;
}
function pricePerTonneUsd(slug) {
  const h = slugHash(slug);
  if (P_PREMIUM.has(slug)) return P_PREMIUM_MIN + Math.round(h % 41) * 10;
  const span = P_MAX_OFFSET - P_MIN_OFFSET + 1;
  const offset = P_MIN_OFFSET + (h % span);
  const sign = ((h >>> 8) & 1) === 0 ? 1 : -1;
  return P_BASE + sign * offset;
}
function catalogName(slug) {
  return (typeof API_CATALOG !== 'undefined' && API_CATALOG[slug]) ||
    slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function isKnownSlug(slug) {
  return typeof API_CATALOG !== 'undefined' && Object.prototype.hasOwnProperty.call(API_CATALOG, slug);
}

// ---- 小工具 ----
function apiJson(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
      'x-cf-api-local': '1', ...extra,
    },
  });
}
function apiEsc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function money(n) {
  return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function round2(n) { return Math.round(n * 100) / 100; }
function cstNow() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' CST';
}
async function sha256hex(value) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function sinkAttempt(send, record, env) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    return (await send(record, controller.signal, env)) === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// ---- Telegram（文案对齐 src/lib/lead-telegram.ts）----
function channelLabel(source, products) {
  if (products === 'lead_modal' || source === 'lead_modal') return '首页留资弹框';
  if (source === 'search') return '站内搜索页';
  return '询盘表单';
}
function buildLeadMessage(data, id, high) {
  const lines = [`🔔 TradeGo 新线索${high ? '（高价值）' : ''}`, `时间：${cstNow()}`,
    `渠道：${channelLabel(data.source, data.products)}${data.locale ? ` · ${data.locale}` : ''}`];
  const email = (data.email || '').trim(), phone = (data.phone || '').trim();
  if (email) lines.push(`邮箱：${email}`);
  if (phone) lines.push(`WhatsApp/电话：${phone}`);
  if (!email && !phone) lines.push('联系方式：⚠️ 既没留邮箱也没留电话');
  if (data.name && data.name !== 'WhatsApp lead' && data.name !== 'N/A') lines.push(`称呼：${data.name}`);
  if (data.company && data.company !== 'N/A') lines.push(`公司：${data.company}`);
  if (data.country && data.country !== 'Unknown') lines.push(`国家：${data.country}`);
  if (data.quantity && data.quantity !== 'N/A') lines.push(`数量：${data.quantity}`);
  const products = (data.products || '').trim();
  if (products && products !== 'lead_modal') lines.push(`产品：${products}`);
  const msg = (data.message || '').trim();
  if (msg && !/lead capture popup/i.test(msg)) lines.push(`留言：${msg.slice(0, 200)}`);
  lines.push(`ID：${id}`);
  return lines.join('\n');
}
async function tgSend(env, text) {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;
  const chat = env.TELEGRAM_CHAT_ID || API_TG_CHAT_DEFAULT;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return false;
  const body = await res.json().catch(() => ({}));
  return body.ok === true;
}

// ---- Resend ----
async function resendSend(env, payload, idempotencyKey) {
  const key = env.RESEND_API_KEY;
  if (!key) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return false;
  const ack = await res.json().catch(() => ({}));
  return typeof ack.id === 'string' && !!ack.id && !ack.error;
}

// ---- 询盘内核（对齐 src/lib/inquiries.ts）----
const INQ_WINDOW = 15 * 60 * 1000;
const INQ_HEAPS = new Map();   // 仅进程内去重；邮件/Telegram 才是落库凭证
function inquiryHeap(kind) {
  if (!INQ_HEAPS.has(kind)) INQ_HEAPS.set(kind, new Map());
  return INQ_HEAPS.get(kind);
}
async function normalizeLead(input, kind) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = input;
  const field = (key, len) => (typeof raw[key] === 'string' ? raw[key].trim().slice(0, len) : '');
  const elapsed = Number(raw._elapsed);
  if (field('_honeypot', 1) || (elapsed >= 0 && elapsed < (kind === 'quote' ? 2500 : 2000))) return null;
  const submissionId = field('submissionId', 129);
  if (raw.submissionId !== undefined && (!submissionId || submissionId.length > 128)) return null;
  const modal = kind === 'inquiry' && raw.source === 'lead_modal';
  const email = field('email', 161), phone = field('phone', 40);
  if (email && (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return null;
  if (!email && !(modal && /^\+[1-9]\d{7,14}$/.test(phone))) return null;
  const lead = {
    name: field('name', 120) || (modal ? (email ? 'Email lead' : 'WhatsApp lead') : ''),
    email, phone, company: field('company', 160), country: field('country', 80),
    products: field('products', 300) || (modal ? 'lead_modal' : ''),
    quantity: field('quantity', 100), message: field('message', 2000),
    source: kind === 'quote' ? 'quote_form' : field('source', 60) || 'website_form',
    locale: field('locale', 12) || 'en', port: field('port', 80), slug: field('slug', 200), tonnes: 0,
  };
  if (!lead.name || (lead.message.match(/https?:\/\/|www\./gi) || []).length > 3) return null;
  if (kind === 'quote') {
    const tonnes = typeof raw.tonnes === 'number' ? raw.tonnes : Number(field('tonnes', 32).replace(/,/g, ''));
    if (!lead.slug || !Number.isFinite(tonnes) || tonnes < 1 || tonnes > 500) return null;
    lead.tonnes = Math.round(tonnes * 100) / 100;
    lead.quantity = `${lead.tonnes} t`;
  } else if (!lead.products) return null;
  const key = await sha256hex(submissionId ? 'id:' + submissionId : 'legacy:' + JSON.stringify(lead));
  return { lead, key };
}
async function prepareInquiry(input, options) {
  const normalized = await normalizeLead(input, options.kind);
  if (!normalized) return null;
  const { lead, key } = normalized;
  const now = Date.now();
  const quote = options.makeQuote ? options.makeQuote(lead, now) : null;
  if (options.kind === 'quote' && !quote) return null;
  if (quote) lead.products = quote.product;
  const date = new Date(now).toISOString().slice(0, 10).replace(/-/g, '');
  const quantity = parseInt((lead.quantity || '').replace(/,/g, '').match(/\d+/)?.[0] || '0', 10);
  return {
    inquiryId: `inq_${date}_${crypto.randomUUID().slice(0, 8)}`,
    created: now, key, lead, quote: quote || undefined,
    highValue: !!quote || quantity >= 5000,
    state: 'queued', attempts: 0, acknowledged: [], buyerSent: false,
  };
}
async function claimInquiry(record, kind, env) {
  const heap = inquiryHeap(kind);
  for (const row of heap.values()) {
    if (row.key === record.key && record.created - row.created < INQ_WINDOW) return { record: row, deduped: true };
  }
  // 跨实例去重：绑定了 INQUIRY_KV 时以 KV 为准（最终一致，15 分钟窗口）
  if (env && env.INQUIRY_KV) {
    try {
      const prev = await env.INQUIRY_KV.get('k:' + record.key, 'json');
      if (prev && record.created - prev.created < INQ_WINDOW) return { record: prev, deduped: true };
    } catch { /* KV 异常退回进程内去重 */ }
  }
  heap.set(record.inquiryId, record);
  if (heap.size > 500) {
    const oldest = [...heap.entries()].sort((a, b) => a[1].created - b[1].created)[0];
    if (oldest) heap.delete(oldest[0]);
  }
  return { record, deduped: false };
}

// ---- 询盘邮件 ----
const INQ_FROM = 'TradeGo Fasteners <info@tradego-fasteners.com>';
function inquirySalesEmail(record, env) {
  const d = record.lead;
  const cert = /certificate request|随订单附.*证书|要求.*证书/i.test(d.message || '') ? '[CERT] ' : '';
  return {
    from: 'TradeGo Inquiry <inquiry@tradego-fasteners.com>',
    to: [env.INQUIRY_EMAIL || 'sales@tradego-fasteners.com'],
    ...(d.email ? { reply_to: d.email } : {}),
    subject: `[${record.inquiryId}] ${record.highValue ? '⭐ HIGH VALUE ' : ''}${cert}Inquiry from ${d.company || d.name} (${d.country || 'Unknown'})`,
    html: `<h2>New Inquiry from TradeGo Website</h2>
<table style="border-collapse:collapse;width:100%">
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Time</strong></td><td style="padding:8px;border:1px solid #ddd">${new Date(record.created).toISOString()}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Name</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.name)}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Email</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.email || 'N/A')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Company</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.company || 'N/A')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Phone</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.phone || 'N/A')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Products</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.products)}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Quantity</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.quantity || 'N/A')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Country</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.country || 'Unknown')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Message</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.message || 'N/A')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Value</strong></td><td style="padding:8px;border:1px solid #ddd">${record.highValue ? '⭐ HIGH VALUE' : 'Normal'}</td></tr>
</table>
<p style="margin-top:20px">Reply to: ${d.email ? `<a href="mailto:${apiEsc(d.email)}">${apiEsc(d.email)}</a>` : 'N/A (WhatsApp lead, reach out via the phone above)'}</p>`,
  };
}
function inquiryBuyerEmail(record, env) {
  const d = record.lead;
  return {
    from: INQ_FROM,
    to: [d.email],
    reply_to: env.INQUIRY_EMAIL || 'sales@tradego-fasteners.com',
    subject: 'Thank you for your inquiry - TradeGo Fasteners',
    html: `<h2>Dear ${apiEsc(d.name)},</h2>
<p>Thank you for your interest in TradeGo Fasteners products. We have received your inquiry and will respond within <strong>24 hours</strong>.</p>
<h3>Your Inquiry Details:</h3>
<table style="border-collapse:collapse;width:100%;margin-bottom:20px">
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Products</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.products)}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Quantity</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.quantity || 'Not specified')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Country</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.country || 'Not specified')}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Message</strong></td><td style="padding:8px;border:1px solid #ddd">${apiEsc(d.message || 'Not specified')}</td></tr>
</table>
<h3>What happens next?</h3>
<ol><li>Our sales team will review your inquiry</li><li>We will send you a detailed quotation</li><li>If needed, we may contact you for clarification</li><li>Sample orders can be arranged for quality verification</li></ol>
<h3>Why choose TradeGo?</h3>
<ul><li>✅ Made to SABS 1195 / DIN / ISO manufacturer</li><li>✅ 20+ years experience in fastener production</li><li>✅ Sea freight to Africa - competitive rates</li><li>✅ Custom packaging available</li></ul>
<p style="margin-top:20px">Best regards,<br/>TradeGo Fasteners Sales Team</p>
<hr style="margin-top:30px"/>
<p style="color:#666;font-size:12px">This email was sent because you submitted an inquiry on our website. If you did not make this request, please ignore this email.</p>`,
  };
}

// ---- 报价（对齐 src/app/api/quote/route.ts）----
const FREIGHT_USD_PER_TONNE = 120;
const QUOTE_VALID_DAYS = 14;
function isUsDestination(country, port) {
  const hay = `${country || ''} ${port || ''}`.toLowerCase();
  return /(^|\b)(us|usa|u\.s\.|united states|america)(\b|$)/.test(hay) ||
    /(los angeles|long beach|houston|savannah|new york|newark|oakland|seattle|charleston|norfolk)/.test(hay);
}
function makeQuote(lead, created) {
  const { slug, tonnes } = lead;
  if (!isKnownSlug(slug)) return null;
  const unit = pricePerTonneUsd(slug);
  const goods = round2(unit * tonnes);
  const usDest = isUsDestination(lead.country, lead.port);
  const freight = usDest ? round2(FREIGHT_USD_PER_TONNE * tonnes) : null;
  const total = freight === null ? goods : round2(goods + freight);
  const cst = new Date(created + 8 * 3600 * 1000);
  const stamp = cst.toISOString().replace(/[^0-9]/g, '').slice(0, 12);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    quote_id: `QT-${stamp}-${rand}`,
    product: catalogName(slug),
    tonnes,
    unit_price_usd_per_tonne: unit,
    goods_subtotal_usd: goods,
    freight_usd: freight,
    freight_basis: usDest
      ? `Indicative sea freight to US ports: US$${FREIGHT_USD_PER_TONNE}/tonne, confirmed at booking`
      : 'FOB China port; sea freight quoted at booking',
    total_indicative_usd: total,
    incoterm: 'FOB China port (Qingdao / Tianjin / Shanghai)',
    valid_until: new Date(created + QUOTE_VALID_DAYS * 86400 * 1000).toISOString().slice(0, 10),
    lead_time: '7-10 days production + 30-45 days sea freight',
  };
}
function quoteSalesEmail(record, env) {
  const b = record.lead;
  const q = record.quote;
  const tier = P_PREMIUM.has(b.slug) ? 'stainless / alloy' : 'carbon steel';
  return {
    from: INQ_FROM,
    to: [env.INQUIRY_EMAIL || 'sales@tradego-fasteners.com'],
    reply_to: b.email,
    subject: `[QUOTE ${q.quote_id}] [${record.inquiryId}] ${q.tonnes}t ${q.product} — ${b.company || b.name} (${b.country || 'unknown'})`,
    html: `<h2>New quote request ${apiEsc(q.quote_id)}</h2>
<p><strong>${apiEsc(q.product)}</strong> · ${apiEsc(tier)} · ${q.tonnes} t</p>
<table style="border-collapse:collapse;width:100%">
<tr><td style="padding:6px;border:1px solid #ddd"><strong>FOB unit price</strong></td><td style="padding:6px;border:1px solid #ddd">US$${money(q.unit_price_usd_per_tonne)} / tonne</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Goods subtotal</strong></td><td style="padding:6px;border:1px solid #ddd">US$${money(q.goods_subtotal_usd)}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Indicative freight</strong></td><td style="padding:6px;border:1px solid #ddd">${q.freight_usd === null ? 'quoted at booking (non-US destination)' : `US$${money(q.freight_usd)}`}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Indicative total</strong></td><td style="padding:6px;border:1px solid #ddd">US$${money(q.total_indicative_usd)}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Validity</strong></td><td style="padding:6px;border:1px solid #ddd">${q.valid_until}</td></tr>
</table>
<h3>Buyer</h3>
<table style="border-collapse:collapse;width:100%">
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Name</strong></td><td style="padding:6px;border:1px solid #ddd">${apiEsc(b.name)}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Email</strong></td><td style="padding:6px;border:1px solid #ddd">${apiEsc(b.email)}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Company</strong></td><td style="padding:6px;border:1px solid #ddd">${apiEsc(b.company || 'N/A')}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Country</strong></td><td style="padding:6px;border:1px solid #ddd">${apiEsc(b.country || 'N/A')}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Destination port</strong></td><td style="padding:6px;border:1px solid #ddd">${apiEsc(b.port || 'N/A')}</td></tr>
<tr><td style="padding:6px;border:1px solid #ddd"><strong>Message</strong></td><td style="padding:6px;border:1px solid #ddd">${apiEsc(b.message || 'N/A')}</td></tr>
</table>
<p style="margin-top:16px">Reply to the buyer: <a href="mailto:${apiEsc(b.email)}">${apiEsc(b.email)}</a><br/>WhatsApp: +86 159 6340 9951</p>`,
  };
}
function quoteBuyerEmail(record, env) {
  const b = record.lead;
  const q = record.quote;
  return {
    from: INQ_FROM,
    to: [b.email],
    reply_to: env.INQUIRY_EMAIL || 'sales@tradego-fasteners.com',
    subject: `Your FOB quotation ${q.quote_id} — ${q.product}`,
    html: `<p>Dear ${apiEsc(b.name)},</p>
<p>Thank you for your quotation request. Here is our indicative offer <strong>${apiEsc(q.quote_id)}</strong> for <strong>${apiEsc(q.product)}</strong>.</p>
<table style="border-collapse:collapse;width:100%;margin:12px 0">
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Quantity</strong></td><td style="padding:8px;border:1px solid #ddd">${q.tonnes} tonne(s)</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Unit price (FOB China port)</strong></td><td style="padding:8px;border:1px solid #ddd">US$${money(q.unit_price_usd_per_tonne)} / tonne</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Goods subtotal</strong></td><td style="padding:8px;border:1px solid #ddd">US$${money(q.goods_subtotal_usd)}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Sea freight</strong></td><td style="padding:8px;border:1px solid #ddd">${q.freight_usd === null ? 'Quoted at booking (FOB terms)' : `Indicative US$${money(q.freight_usd)} to US ports`}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Indicative total</strong></td><td style="padding:8px;border:1px solid #ddd">US$${money(q.total_indicative_usd)}</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Validity</strong></td><td style="padding:8px;border:1px solid #ddd">${q.valid_until} (14 days)</td></tr>
<tr><td style="padding:8px;border:1px solid #ddd"><strong>Lead time</strong></td><td style="padding:8px;border:1px solid #ddd">7-10 days production + 30-45 days sea freight</td></tr>
</table>
<p style="font-size:13px;color:#444">Prices are <strong>FOB Qingdao / Tianjin / Shanghai</strong>. Sea freight, insurance, import duty and customs clearance at destination are for the buyer's account; any freight figure above is an estimate for comparison and is confirmed at booking. Full terms: <a href="${API_SITE}/en/terms/">${API_SITE}/en/terms/</a></p>
<p>To confirm this offer, reply to this email or message us on WhatsApp <strong>+86 159 6340 9951</strong> with your destination port and required delivery date.</p>
<p>Best regards,<br/>TradeGo Fasteners Sales Team<br/><a href="${API_SITE}/en/products/${apiEsc(b.slug)}/">${API_SITE}/en/products/${apiEsc(b.slug)}/</a></p>
<hr style="margin-top:24px"/>
<p style="font-size:12px;color:#666">You received this because you requested a quotation on our website. Quotation ${apiEsc(q.quote_id)} is indicative and not a binding offer until confirmed in writing.</p>`,
  };
}

// ---- 限频（进程内，只当反垃圾，不当配额）----
const API_HITS = new Map();
function apiLimited(request, kind, created, key) {
  const ip = (request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown').slice(0, 40);
  const list = (API_HITS.get(kind) || []).filter((h) => created - h.at < 600000);
  if (list.some((h) => h.key === key && h.ip === ip)) { API_HITS.set(kind, list); return false; }
  const limited = list.length >= (kind === 'quote' ? 25 : 30) ||
    list.filter((h) => h.ip === ip).length >= (kind === 'quote' ? 6 : 8);
  if (!limited) list.push({ key, ip, at: created });
  API_HITS.set(kind, list);
  return limited;
}

async function handleInquiryRequest(request, env, kind) {
  const input = await request.json().catch(() => null);
  const options = kind === 'quote'
    ? {
      kind, makeQuote,
      sinks: [emailSink('sales_email', quoteSalesEmail)],
      confirm: emailSink('buyer_email', quoteBuyerEmail),
    }
    : {
      kind,
      sinks: [emailSink('sales_email', inquirySalesEmail)],
      confirm: emailSink('buyer_email', inquiryBuyerEmail),
    };
  const candidate = await prepareInquiry(input, options);
  if (!candidate) return apiJson({ ok: false, state: 'rejected', inquiryId: null, delivered: false }, 400);
  if (apiLimited(request, kind, candidate.created, candidate.key)) {
    return apiJson({ ok: false, state: 'rejected', inquiryId: null, delivered: false }, 429, { 'Retry-After': '600' });
  }
  const { record, deduped } = await claimInquiry(candidate, kind, env);
  const sinks = [
    { name: 'telegram', send: async (r) => tgSend(env, buildLeadMessage(r.lead, r.inquiryId, r.highValue)) },
    ...options.sinks,
    ...(kind === 'inquiry' ? optionalSinks(env) : []),
  ];
  let current = record;
  if (!deduped) {
    current = { ...record, acknowledged: [], attempts: record.attempts + 1 };
    for (const sink of sinks) {
      if (current.acknowledged.includes(sink.name)) continue;
      if (await sinkAttempt(sink.send, current, env)) current.acknowledged.push(sink.name);
    }
    if (current.acknowledged.length) {
      current.state = 'received';
      if (current.lead.email && !current.buyerSent) {
        current.buyerSent = await sinkAttempt(options.confirm.send, current, env);
      }
    }
    inquiryHeap(kind).set(current.inquiryId, current);
    if (env.INQUIRY_KV) {
      try {
        await env.INQUIRY_KV.put('k:' + current.key, JSON.stringify(current), { expirationTtl: 900 });
      } catch { /* 去重存储失败不影响投递 */ }
    }
  }
  const ok = current.state === 'received';
  return apiJson({
    ok, state: current.state, inquiryId: current.inquiryId, deduped, delivered: ok,
    ...(ok && current.quote ? { quote: current.quote, buyerSent: current.buyerSent } : {}),
  });
}

function emailSink(name, build) {
  return {
    name,
    send: async (record, signal, env) => {
      if (!env.RESEND_API_KEY) return false;
      return resendSend(env, build(record, env), record.inquiryId + '/' + name);
    },
  };
}
function optionalSinks(env) {
  const sinks = [];
  if (env.INQUIRY_WEBHOOK_URL) {
    sinks.push({
      name: 'webhook',
      send: async (record, signal) => {
        const d = record.lead;
        const summary = `${record.inquiryId}\n${record.highValue ? '⭐ HIGH VALUE ' : ''}New inquiry from ${d.company || d.name} (${d.country || 'Unknown'})\nName: ${d.name}\nEmail: ${d.email || 'N/A'}\nPhone: ${d.phone || 'N/A'}\nProducts: ${d.products}\nQuantity: ${d.quantity || 'N/A'}\n${d.message ? `Message: ${d.message}` : ''}`;
        const body = /feishu|larksuite|open\.feishu/i.test(env.INQUIRY_WEBHOOK_URL)
          ? { msg_type: 'text', content: { text: summary } } : { text: summary };
        const res = await fetch(env.INQUIRY_WEBHOOK_URL, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body), signal,
        });
        return res.ok;
      },
    });
  }
  return sinks;
}

// ---- 钢价 ----
function steelFallback() {
  const now = new Date().toISOString();
  const rows = [
    ['Hot Rolled Coil (HRC)', 'HRC', 685.5, 12.3, 1.83, 'USD/ton'],
    ['Cold Rolled Coil (CRC)', 'CRC', 795.0, 8.75, 1.11, 'USD/ton'],
    ['Rebar (Construction)', 'REBAR', 562.3, -5.2, -0.92, 'USD/ton'],
    ['Galvanized Coil', 'GI', 825.0, 15.4, 1.9, 'USD/ton'],
    ['Steel Scrap (HMS 1/2)', 'HMS', 385.0, 3.5, 0.92, 'USD/ton'],
    ['Iron Ore (62% Fe)', 'FE62', 118.5, -1.25, -1.04, 'USD/dmtu'],
    ['Coking Coal', 'COKING', 215.8, 4.3, 2.03, 'USD/ton'],
    ['Nickel', 'NI', 16245.0, 125.5, 0.78, 'USD/ton'],
  ];
  return {
    steel: rows.map(([name, symbol, price, change, changePercent, unit]) => ({
      name, symbol, price, change, changePercent, unit, updated: now,
    })),
    currencies: { usdcny: 7.24, usdzar: 18.45 },
    timestamp: now,
    source: 'fallback',
  };
}
async function handleSteelPrices(env, ctx) {
  let cache = null;
  try { cache = caches.default; } catch { cache = null; }
  const cacheKey = new Request('https://cache.tradego-fasteners.com/api/steel-prices/v1');
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }
  let currencies = null, hrc = null;
  try {
    const res = await fetch('https://api.frankfurter.app/latest?from=USD&to=CNY,ZAR', { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      const data = await res.json();
      if (data?.rates?.CNY && data?.rates?.ZAR) currencies = { usdcny: data.rates.CNY, usdzar: data.rates.ZAR };
    }
  } catch {}
  try {
    const res = await fetch('https://query1.finance.yahoo.com/v8/finance/chart/HRC=F?interval=1d&range=1d', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TradeGoBot/1.0)' },
      signal: AbortSignal.timeout(6000),
    });
    if (res.ok) {
      const data = await res.json();
      const meta = data?.chart?.result?.[0]?.meta;
      const cur = meta?.regularMarketPrice || meta?.previousClose;
      const prev = meta?.chartPreviousClose;
      if (cur && prev) hrc = { price: cur, change: cur - prev, changePercent: ((cur - prev) / prev) * 100 };
    }
  } catch {}
  const base = steelFallback();
  const steel = base.steel.map((item) => {
    const now = new Date().toISOString();
    if (item.symbol === 'HRC' && hrc) {
      return { ...item, price: round2(hrc.price), change: round2(hrc.change), changePercent: round2(hrc.changePercent), updated: now };
    }
    if (item.symbol === 'FE62') {
      const drift = (Math.random() - 0.5) * 5;
      const price = round2(118.5 + drift);
      return { ...item, price, change: round2(drift), changePercent: round2((drift / 118.5) * 100), updated: now };
    }
    const factor = (Math.random() - 0.5) * 0.02;
    const change = round2(item.price * factor);
    return {
      ...item, price: round2(item.price + change), change,
      changePercent: round2((change / item.price) * 100), updated: now,
    };
  });
  const payload = {
    steel,
    currencies: currencies || base.currencies,
    timestamp: new Date().toISOString(),
    source: currencies ? 'real-time' : 'estimated',
  };
  const res = new Response(JSON.stringify(payload), {
    headers: {
      'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300',
      'x-cf-api-local': '1',
    },
  });
  if (cache && ctx) ctx.waitUntil(cache.put(cacheKey, res.clone()).catch(() => {}));
  return res;
}

// ---- 客服（对齐 src/app/api/chat/route.ts）----
const CHAT_KB = {
  products: ['product', 'products', 'screw', 'screws', 'bolt', 'bolts', 'nut', 'nuts', 'fastener', 'fasteners', 'drywall', 'ibr', 'nail'],
  moq: ['moq', 'minimum', 'order', 'quantity'],
  shipping: ['shipping', 'delivery', 'ship', 'deliver', 'time', 'days'],
  contact: ['contact', 'email', 'phone', 'whatsapp', 'reach'],
  company: ['company', 'about', 'who', 'trade', 'go'],
  price: ['price', 'cost', 'quote', 'pricing', 'cheap', 'expensive'],
  certification: ['certified', 'certification', 'iso', 'quality', 'sgs'],
};
const CHAT_REPLIES = {
  products: {
    en: 'We manufacture drywall screws, self-drilling screws, bolts, nuts, and IBR nails. All products are made to DIN / ISO / SABS 1195 specs; SGS/BV inspection on request. Would you like a quote for a specific product?',
    zh: '我们生产干壁钉、自钻螺丝、螺栓、螺母和IBR钉。产品按 SABS 1195 / DIN / ISO 规格生产。您需要哪种产品的报价？',
  },
  moq: {
    en: 'Our minimum order quantity varies by product. For standard items, MOQ is typically 100kg or 10,000 pieces. Custom orders may require higher MOQ. What products are you interested in?',
    zh: '我们的最小起订量因产品而异。标准产品通常为100公斤或10,000件起订。定制订单可能需要更高起订量。您对哪些产品感兴趣？',
  },
  shipping: {
    en: 'We specialize in shipping to 20+ African countries plus global destinations. Sea freight to Africa: Durban 25-30 days, Lagos 30-35 days, Mombasa 28-32 days. Air freight available. Where are you located?',
    zh: '我们专注向20多个非洲国家及全球目的地发货。海运至非洲：德班25-30天，拉各斯30-35天，蒙巴萨28-32天。支持空运。您在哪个国家？',
  },
  contact: {
    en: 'You can reach us at:\n📧 sales@tradego-fasteners.com\n💬 WhatsApp: +86-159-6340-9951\nWe respond within 24 hours!',
    zh: '联系方式：\n📧 sales@tradego-fasteners.com\n💬 WhatsApp: +86-159-6340-9951\n我们会在24小时内回复！',
  },
  company: {
    en: 'TradeGo Fasteners has 20+ years of Africa-focused experience. Products are made to SABS 1195 / DIN / ISO dimensions, with SGS testing on request. Based in China, serving 20+ African countries with sea freight to Durban, Lagos, Mombasa.',
    zh: 'TradeGo Fasteners拥有20年非洲专注经验。产品按 SABS 1195 / DIN / ISO 尺寸标准生产，可按订单申请 ISO 9001 与 SABS 认证，并可安排 SGS 检测。位于中国，海运至德班、拉各斯、蒙巴萨等服务20多个非洲国家。',
  },
  price: {
    en: 'Our prices are competitive for wholesale quantities. Prices vary by material, coating, and order size. Please tell us what products and quantities you need for an accurate quote.',
    zh: '我们的批发价格具有竞争力。价格因材质、涂层和订单量而异。请告诉我们您需要的产品和数量，以便提供准确报价。',
  },
  certification: {
    en: 'Products are made to DIN, ANSI, JIS, GB and SABS 1195 dimensions; third-party inspection (SGS/BV) can be arranged on request; ISO 9001 and SABS approvals can be applied for against your order.',
    zh: '产品按 DIN、ANSI、JIS、GB 与 SABS 1195 尺寸标准生产；SGS/BV 第三方检测可按订单安排；ISO 9001 与 SABS 认证可按订单申请办理。',
  },
};
const CHAT_FALLBACK = {
  en: 'Thanks for your inquiry! Please leave your contact info and our sales team will reach out shortly. You can also email us at sales@tradego-fasteners.com or WhatsApp: +86-159-6340-9951',
  zh: '感谢您的咨询！请留下您的联系方式，我们的销售团队会尽快联系您。您也可以直接发邮件至 sales@tradego-fasteners.com 或 WhatsApp: +86-159-6340-9951',
  es: '¡Gracias por su consulta! Déjenos sus datos de contacto y nuestro equipo comercial se pondrá en contacto en breve. También puede escribirnos a sales@tradego-fasteners.com o WhatsApp: +86-159-6340-9951',
  fr: 'Merci pour votre demande ! Laissez-nous vos coordonnées, notre équipe commerciale vous répondra rapidement. Vous pouvez aussi nous écrire à sales@tradego-fasteners.com ou sur WhatsApp : +86-159-6340-9951',
  pt: 'Obrigado pelo seu contato! Deixe seus dados e nossa equipe comercial retornará em breve. Você também pode escrever para sales@tradego-fasteners.com ou WhatsApp: +86-159-6340-9951',
  ar: 'شكراً لاستفسارك! اترك بيانات الاتصال وسيتواصل معك فريق المبيعات قريباً. يمكنك أيضاً مراسلتنا على sales@tradego-fasteners.com أو واتساب: +86-159-6340-9951',
  ru: 'Спасибо за запрос! Оставьте контакты, и наш отдел продаж свяжется с вами в ближайшее время. Также можно написать на sales@tradego-fasteners.com или WhatsApp: +86-159-6340-9951',
  ja: 'お問い合わせありがとうございます。ご連絡先をお知らせください。営業チームより折り返しご連絡します。sales@tradego-fasteners.com または WhatsApp（+86-159-6340-9951）でも承ります。',
  de: 'Vielen Dank für Ihre Anfrage! Hinterlassen Sie Ihre Kontaktdaten, unser Vertrieb meldet sich kurzfristig. Sie erreichen uns auch unter sales@tradego-fasteners.com oder WhatsApp: +86-159-6340-9951',
  hi: 'आपकी पूछताछ के लिए धन्यवाद! अपना संपर्क विवरण छोड़ें, हमारी बिक्री टीम शीघ्र संपर्क करेगी। आप sales@tradego-fasteners.com या WhatsApp: +86-159-6340-9951 पर भी लिख सकते हैं',
};
async function handleChat(request) {
  const body = await request.json().catch(() => null);
  const message = body?.message, locale = (body?.locale || 'en').slice(0, 5);
  if (!message || typeof message !== 'string') return apiJson({ error: 'Message required' }, 400);
  const lower = message.toLowerCase();
  for (const [topic, keywords] of Object.entries(CHAT_KB)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      const reply = CHAT_REPLIES[topic]?.[locale] || CHAT_REPLIES[topic]?.en;
      if (reply) return apiJson({ response: reply });
    }
  }
  return apiJson({ response: CHAT_FALLBACK[locale] || CHAT_FALLBACK.en });
}

// ---- WhatsApp opt-in（对齐 src/app/api/whatsapp-optin/route.ts）----
const WA_NUMBER = '8615963409951';
const WA_CONSENT = 'I agree to receive product, price and order updates from TradeGo Fasteners on WhatsApp. I understand I can reply STOP at any time to opt out.';
async function handleWaOptin(request, env) {
  let payload;
  try { payload = await request.json(); } catch { return apiJson({ error: 'Invalid JSON' }, 400); }
  const phoneRaw = String(payload?.phone || '').replace(/[\s()\-.]/g, '');
  if (!/^\+?[1-9]\d{7,14}$/.test(phoneRaw)) {
    return apiJson({ error: 'A valid WhatsApp number in international format is required' }, 400);
  }
  const phone = phoneRaw.startsWith('+') ? phoneRaw : '+' + phoneRaw;
  if (payload.consent !== true) return apiJson({ error: 'Consent is required' }, 400);
  const elapsed = Number(payload._elapsed);
  if (String(payload._honeypot || '').trim() !== '' || (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < 1500)) {
    return apiJson({ success: true, waLink: `https://wa.me/${WA_NUMBER}` });
  }
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const name = String(payload.name || '').trim().slice(0, 80);
  const company = String(payload.company || '').trim().slice(0, 120);
  const country = String(payload.country || '').trim().slice(0, 60);
  const locale = String(payload.locale || 'en').slice(0, 5);
  const source = String(payload.source || 'contact-page').slice(0, 60);
  const ua = (request.headers.get('user-agent') || '').slice(0, 160);
  const lines = ['✅ WhatsApp opt-in 同意记录', `时间：${cstNow()}`, `号码：${phone}`,
    name ? `称呼：${name}` : '', company ? `公司：${company}` : '', country ? `国家：${country}` : '',
    `来源：${source} · ${locale}`, `同意原文：${WA_CONSENT}`, `IP：${ip} · UA：${ua}`].filter(Boolean);
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:14px;line-height:1.6">
<h2 style="margin:0 0 12px">WhatsApp opt-in 记录</h2>
<p><strong>号码：</strong>${apiEsc(phone)}<br/><strong>称呼：</strong>${apiEsc(name || '-')}<br/>
<strong>公司：</strong>${apiEsc(company || '-')}<br/><strong>国家：</strong>${apiEsc(country || '-')}<br/>
<strong>来源：</strong>${apiEsc(source)} · ${apiEsc(locale)}<br/><strong>时间：</strong>${cstNow()}<br/>
<strong>IP / UA：</strong>${apiEsc(ip)} / ${apiEsc(ua)}</p>
<p style="background:#f6f6f6;padding:10px;border-radius:6px"><strong>同意原文：</strong>${WA_CONSENT}</p></div>`;
  const [tg, mail] = await Promise.all([
    tgSend(env, lines.join('\n')).catch(() => false),
    resendSend(env, {
      from: 'TradeGo Website <noreply@tradego-fasteners.com>',
      to: [env.INQUIRY_EMAIL || 'sales@tradego-fasteners.com'],
      subject: `WhatsApp opt-in · ${company || name || phone}`,
      html,
    }).catch(() => false),
  ]);
  return apiJson({ success: true, waLink: `https://wa.me/${WA_NUMBER}`, notified: tg || mail });
}

// ---- 路由分发：返回 null 表示没接管，交给下面的旧上游兜底 ----
// ════════════════════════════════════════════════════════════════════════════
// 2026-12-24 追加：剩余 4 个接口自托管（seo-stats / email-webhook / product-upload /
// unsubscribe），至此 /api 不再依赖 Vercel。UNSUB_SECRET 为本次新签发的密钥，
// 与本机 TradeBrain 发信侧保持一致；旧邮件里用旧密钥签的链接失效（原本就已 402）。
// ════════════════════════════════════════════════════════════════════════════

// ---- /api/seo-stats：演示数据（与 src/app/api/seo-stats/route.ts 一致，非真实 GSC/GA4）----
function handleSeoStats() {
  return apiJson({
    demoMode: true,
    overview: { totalPageViews: 12847, totalVisitors: 8934, avgBounceRate: 42.3, avgSessionDuration: '3:24' },
    trafficSources: [
      { name: 'Organic Search', value: 45, color: '#22c55e' },
      { name: 'Direct', value: 28, color: '#3b82f6' },
      { name: 'Referral', value: 15, color: '#f59e0b' },
      { name: 'Social', value: 8, color: '#8b5cf6' },
      { name: 'Email', value: 4, color: '#ec4899' },
    ],
    pagesData: [
      { page: '/', views: 4521, visitors: 3245, avgTime: '2:34', bounceRate: '38%' },
      { page: '/products', views: 2134, visitors: 1876, avgTime: '4:12', bounceRate: '32%' },
      { page: '/about', views: 1245, visitors: 1087, avgTime: '1:56', bounceRate: '45%' },
      { page: '/contact', views: 876, visitors: 723, avgTime: '2:18', bounceRate: '41%' },
      { page: '/products/roofing-nails', views: 654, visitors: 543, avgTime: '3:45', bounceRate: '35%' },
    ],
    geoDistribution: [
      { country: 'South Africa', countryCode: 'ZA', visitors: 2845, flag: '🇿🇦' },
      { country: 'Kenya', countryCode: 'KE', visitors: 1654, flag: '🇰🇪' },
      { country: 'Nigeria', countryCode: 'NG', visitors: 1432, flag: '🇳🇬' },
      { country: 'Zimbabwe', countryCode: 'ZW', visitors: 987, flag: '🇿🇼' },
      { country: 'Ghana', countryCode: 'GH', visitors: 756, flag: '🇬🇭' },
      { country: 'Tanzania', countryCode: 'TZ', visitors: 654, flag: '🇹🇿' },
      { country: 'Uganda', countryCode: 'UG', visitors: 432, flag: '🇺🇬' },
      { country: 'Zambia', countryCode: 'ZM', visitors: 321, flag: '🇿🇲' },
    ],
    searchPerformance: { impressions: 156234, clicks: 8934, ctr: 5.72, avgPosition: 18.4 },
    indexingStatus: { indexed: 127, submitted: 142, errors: 3 },
    topQueries: [
      { query: 'roofing nails suppliers africa', clicks: 456, impressions: 2341, position: 3.2 },
      { query: 'fasteners wholesale zimbabwe', clicks: 389, impressions: 1876, position: 4.1 },
      { query: 'drywall screws bulk', clicks: 312, impressions: 1543, position: 5.8 },
      { query: 'construction nails kenya', clicks: 287, impressions: 1234, position: 6.2 },
      { query: 'self drilling screws manufacturer', clicks: 245, impressions: 987, position: 7.5 },
    ],
    technicalSeo: { score: 87, issues: { critical: 2, warnings: 8, passed: 45 } },
    timestamp: new Date().toISOString(),
  }, 200, { 'cache-control': 'private, no-cache, no-store, must-revalidate' });
}

// ---- /api/email-webhook：Resend 入站事件转发（原样转发给三个收件箱）----
const EMAIL_WEBHOOK_FORWARD = ['ipedmond9951@gmail.com', 'aimingtrade@hotmail.com', '645096795@qq.com'];
async function handleEmailWebhook(request, env) {
  let event;
  try { event = await request.json(); } catch { return apiJson({ error: 'Invalid JSON body' }, 400); }
  if (!event || event.type !== 'email.received') return apiJson({ ok: true });
  const d = event.data || {};
  const from = String(d.from || ''), to = String(d.to || ''), subject = String(d.subject || '');
  const html = typeof d.html === 'string' ? d.html : '';
  const text = typeof d.text === 'string' ? d.text : '';
  const bodyHtml = `<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #f5f5f5; padding: 12px; border-radius: 8px; margin-bottom: 16px;">
  <p style="margin: 4px 0;"><strong>From:</strong> ${apiEsc(from)}</p>
  <p style="margin: 4px 0;"><strong>To:</strong> ${apiEsc(to)}</p>
  <p style="margin: 4px 0;"><strong>Subject:</strong> ${apiEsc(subject)}</p></div>
  <hr style="border: none; border-top: 1px solid #ddd; margin: 16px 0;" />
  <div>${html || `<pre style="white-space: pre-wrap;">${apiEsc(text)}</pre>`}</div></div>`;
  const results = await Promise.allSettled(EMAIL_WEBHOOK_FORWARD.map((recipient) =>
    resendSend(env, {
      from: 'TradeGo <noreply@tradego-fasteners.com>',
      to: recipient,
      reply_to: d.reply_to || from,
      subject: `[Fwd] ${subject}`,
      html: bodyHtml,
      text,
    })));
  const failed = results.filter((r) => r.status === 'rejected' || r.value === false).length;
  return apiJson({ ok: true, forwarded: EMAIL_WEBHOOK_FORWARD.length - failed });
}

// ---- /api/product-upload：仅收集并回执（与原实现一致，不落库）----
async function handleProductUpload(request) {
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('multipart/form-data')) {
    return apiJson({ success: false, message: 'Expected multipart/form-data' }, 400);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return apiJson({ success: false, message: 'Invalid multipart form' }, 400);
  }
  const get = (k) => { const v = form.get(k); return typeof v === 'string' ? v : null; };
  const data = {
    nameEn: get('nameEn'), nameZh: get('nameZh'), category: get('category'),
    descEn: get('descEn'), descZh: get('descZh'),
    specs: {
      size: get('spec_size'), material: get('spec_material'), standard: get('spec_standard'),
      finish: get('spec_finish'), grade: get('spec_grade'), moq: get('spec_moq'),
    },
    priceUsd: get('priceUsd'), moq: get('moq'), leadTime: get('leadTime'),
    image: (form.get('image') && form.get('image').name) || null,
    images: form.getAll('images').map((f) => (f && f.name) || null).filter(Boolean),
    submittedAt: new Date().toISOString(),
  };
  return apiJson({
    success: true,
    message: 'Product submitted successfully. Our team will review within 24 hours.',
    data,
  });
}

// ---- /api/unsubscribe：RFC 8058 一键退订（验签 + 转发 unsubscribe@，由本机 unsub-sync 落库）----
const UNSUB_WINDOW = 10 * 60 * 1000;
const UNSUB_HITS = new Map();
function unsubAllowed(ip) {
  const now = Date.now();
  const list = (UNSUB_HITS.get(ip) || []).filter((t) => now - t < UNSUB_WINDOW);
  if (list.length >= 20) { UNSUB_HITS.set(ip, list); return false; }
  list.push(now); UNSUB_HITS.set(ip, list); return true;
}
async function hmacSha256Hex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function unsubVerify(env, token) {
  const secret = env.UNSUB_SECRET || '';
  if (!secret || !token) return null;
  const [b64, sig] = String(token).split('.');
  if (!b64 || !sig) return null;
  let addr = '';
  try { addr = new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))).trim().toLowerCase(); }
  catch { return null; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) return null;
  const expect = (await hmacSha256Hex(secret, addr)).slice(0, 32);
  if (sig.length !== expect.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expect.charCodeAt(i);
  return diff === 0 ? addr : null;
}
function unsubPage(addr, done, error = '', token = '') {
  const title = done ? 'Unsubscribed' : 'Unsubscribe';
  let body;
  if (error) {
    body = `<p class="err">${error}</p><p>也可直接回信到 unsubscribe@tradego-fasteners.com。<br/>You can also reply to unsubscribe@tradego-fasteners.com.</p>`;
  } else if (done) {
    body = `<p class="ok">已退订，我们不会再向你发送邮件。<br/>You have been removed and will not receive further emails.</p>`;
  } else {
    body = `<p>确认将 <b>${apiEsc(addr)}</b> 从 TradeGo Fasteners 的外发名单中移除？</p>
       <p>Confirm removal of <b>${apiEsc(addr)}</b> from TradeGo Fasteners mailings.</p>
       <form method="post"><input type="hidden" name="t" value="${apiEsc(token)}"/><button type="submit">确认退订 / Unsubscribe</button></form>`;
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/><title>${title} · TradeGo Fasteners</title>
<style>body{font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:560px;margin:80px auto;padding:0 20px;color:#1a1a1a;line-height:1.6}
h1{font-size:22px;margin-bottom:18px}.ok{color:#0a7d33;font-weight:600}
button{margin-top:12px;padding:12px 22px;font-size:15px;border:0;border-radius:6px;background:#0f3d5c;color:#fff;cursor:pointer}
small{color:#777}</style></head><body><h1>${title} · TradeGo Fasteners</h1>${body}
<p><small>TradeGo Fasteners · sales@tradego-fasteners.com · WhatsApp +86 159 6340 9951</small></p></body></html>`;
}
function unsubHtml(s, status = 200) {
  return new Response(s, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-cf-api-local': '1' } });
}
async function unsubForward(env, addr, ip) {
  const text = ['Unsubscribe request', '', `address: ${addr}`, `ip: ${ip}`, `at: ${new Date().toISOString()}`, '',
    'Machine-readable line below, do not edit:', `UNSUB ${addr}`].join('\n');
  return resendSend(env, {
    from: 'TradeGo Fasteners <info@tradego-fasteners.com>',
    to: env.UNSUB_FORWARD_TO || 'unsubscribe@tradego-fasteners.com',
    subject: `unsub ${addr}`,
    text,
  });
}
async function handleUnsubscribe(request, env, url) {
  const method = request.method.toUpperCase();
  if (method === 'GET') {
    const token = url.searchParams.get('t');
    const addr = await unsubVerify(env, token);
    if (!addr) return unsubHtml(unsubPage(null, false, '链接已失效或缺少参数。<br/>This link is invalid or expired.'), 400);
    return unsubHtml(unsubPage(addr, false, '', token));
  }
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!unsubAllowed(ip)) return new Response('Too many requests', { status: 429 });
  let token = url.searchParams.get('t');
  if (!token) {
    try { const form = await request.formData(); token = form.get('t') || token; } catch { /* 空体 */ }
  }
  const addr = await unsubVerify(env, token);
  if (!addr) return new Response('Invalid unsubscribe link', { status: 400 });
  const ok = await unsubForward(env, addr, ip);
  if (!ok) return new Response('Temporary failure, please use mailto:unsubscribe@tradego-fasteners.com', { status: 500 });
  return unsubHtml(unsubPage(addr, true));
}

async function handleApi(request, env, ctx, url) {
  const p = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();
  try {
    if (p === '/api/steel-prices' && (method === 'GET' || method === 'HEAD')) {
      return await handleSteelPrices(env, ctx);
    }
    if (p === '/api/chat' && method === 'POST') return await handleChat(request);
    if (p === '/api/quote' && method === 'POST') return await handleInquiryRequest(request, env, 'quote');
    if (p === '/api/inquiry' && method === 'POST') return await handleInquiryRequest(request, env, 'inquiry');
    if (p === '/api/inquiry' && method === 'GET') return apiJson({ error: 'Not found' }, 404);
    if (p === '/api/whatsapp-optin' && method === 'POST') return await handleWaOptin(request, env);
    if (p === '/api/seo-stats' && (method === 'GET' || method === 'HEAD')) return handleSeoStats();
    if (p === '/api/email-webhook' && method === 'POST') return await handleEmailWebhook(request, env);
    if (p === '/api/product-upload' && method === 'POST') return await handleProductUpload(request);
    if (p === '/api/unsubscribe' && (method === 'GET' || method === 'POST')) return await handleUnsubscribe(request, env, url);
    return null;
  } catch (error) {
    return apiJson({ ok: false, error: 'api_error', message: String(error && error.message || error) }, 500);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const p = url.pathname;

    // 2026-12-24：路径里出现连续斜杠（//en/、/en//、///）时先 301 归一到单斜杠。
    // 不归一的话 geo 规则会拼出 /en//en/ 这种畸形地址，最终落 404（白送死链给爬虫）。
    if (/\/{2,}/.test(p)) {
      return Response.redirect(url.origin + p.replace(/\/{2,}/g, '/') + (url.search || ''), 301);
    }

    if (p === '/go' || p === '/go/') {
      const k = url.searchParams.get('k') || '';
      if (k !== BYPASS_TOKEN) return new Response('Not found', { status: 404 });
      return new Response(null, {
        status: 302,
        headers: {
          location: '/en/',
          'set-cookie': `${BYPASS_COOKIE}=${BYPASS_TOKEN}; Path=/; Max-Age=2592000; SameSite=Lax; HttpOnly`,
        },
      });
    }

    if (p.startsWith('/api/')) {
      const handled = await handleApi(request, env, ctx, url);
      if (handled) return handled;
      // 全部 9 个 /api 接口已自托管（2026-12-24）。
      // 未知 /api 路径直接 404，不再回源 Vercel（该团队已被 Hobby fair-use 暂停，旧兜底只会返回 402）。
      return apiJson({ ok: false, error: 'not_found', message: 'Unknown API endpoint' }, 404);
    }

    if (p.startsWith('/_next') || p.startsWith('/favicon') || p.includes('.')) {
      const asset = await env.ASSETS.fetch(request);
      // 高级模式不读 _headers，这里补回长缓存（对标 Vercel 的 immutable 静态资源）
      if (asset.status === 200) {
        const h = new Headers(asset.headers);
        if (p.startsWith('/_next/static/')) {
          h.set('cache-control', 'public, max-age=31536000, immutable');
        } else if (/\.(woff2?|ttf|otf|png|jpe?g|webp|avif|svg|ico|gif)$/i.test(p)) {
          h.set('cache-control', 'public, max-age=604800, stale-while-revalidate=2592000');
        }
        return new Response(asset.body, { status: asset.status, headers: h });
      }
      return asset;
    }

    const country = (request.cf && request.cf.country) || 'default';
    const cfg = GEO[country] || GEO.default;

    if (BLOCKED.includes(country)) {
      const cookie = request.headers.get('cookie') || '';
      const bypass = cookie.includes(`${BYPASS_COOKIE}=${BYPASS_TOKEN}`);
      const ua = request.headers.get('user-agent') || '';
      const isCrawler = request.method === 'GET' && CRAWLER_UA.test(ua);
      if (!bypass && !isCrawler) {
        return new Response(blockedPage(country), {
          status: 403,
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'cache-control': 'no-store, max-age=0',
            'x-robots-tag': 'noindex, nofollow',
            vary: 'cf-ipcountry',
          },
        });
      }
    }

    // next.config.ts 的 220 条 redirects 先跑：与 Vercel 语义一致（重定向优先级高于 geo 语言跳转，
    // 首命中即停）。顺序放反会让 /products/hex-nuts/、/articles/xxx/ 这类无语言前缀的旧链
    // 先被 geo 规则 302 成 /en/products/hex-nuts/，然后落到 404 —— 2026-12-23 切流实测到的回归。
    for (const [src, dest, code] of REDIRECTS) {
      const m = p.match(new RegExp(src));
      if (m) {
        let to = dest.replace(/\$(\d)/g, (_, i) => m[Number(i)] || '');
        to = to.replace(/\/{2,}/g, '/');            // 兜住 /es/contact// 这类重复斜杠
        if (!to.startsWith('/')) to = '/' + to;
        return Response.redirect(url.origin + to + (url.search || ''), code);
      }
    }

    // 2026-12-24：/blog/* 是历史幽灵路径（站点无 blog 页面，sitemap 与内链均无引用）。
    // 旧行为：/blog/x 无语言前缀 → geo 302 成 /en/blog/x → 404，白送一条死链。
    // 现在统一 301 到同语言的行业栏目页（/en/industry/ 等），把可能残留的外链权重收口。
    {
      const mBlog = p.match(/^\/(?:([a-z]{2})\/)?blog(?:\/|$)/i);
      if (mBlog) {
        const lang = (mBlog[1] && LOCALES.includes(mBlog[1].toLowerCase())) ? mBlog[1].toLowerCase() : 'en';
        return Response.redirect(url.origin + `/${lang}/industry/` + (url.search || ''), 301);
      }
    }

    const hasLocale = LOCALES.some((l) => p === `/${l}` || p === `/${l}/` || p.startsWith(`/${l}/`));
    if (!hasLocale && !p.startsWith('/assets') && !p.startsWith('/images')) {
      const suffix = p === '/' ? '/' : p.endsWith('/') ? p : p + '/';
      return Response.redirect(url.origin + `/${cfg.lang}` + suffix + (url.search || ''), 302);
    }

    const res = await env.ASSETS.fetch(request);
    if (res.status === 404) {
      const fallback = await env.ASSETS.fetch(new URL('/404.html', url.origin));
      if (fallback.status === 200) return new Response(fallback.body, { status: 404, headers: fallback.headers });
    }
    return res;
  },
};

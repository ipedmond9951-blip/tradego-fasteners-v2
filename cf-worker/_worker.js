// Cloudflare Pages 高级模式 worker（out/_worker.js）
// 承接原 Vercel middleware（src/proxy.ts）在静态托管下做不了的部分：
//   1) 根路径 "/" 及无语言前缀路径 → 按 cf.country 跳 /<lang>/（geoConfig 与原版一致，98 条）
//   2) /go?k=<token> 破例入口（写 30 天 cookie 后回 /en/）
//   3) GEO_BLOCK=1 时的大陆拦截逻辑保留（当前 blocked 为空 = 全放行，与原线上一致）
//   4) /api/* 过渡期回源到 Vercel 生产（API 未迁完前的中转，切 NS 后 48h 内必须替换为 Worker 实现）
const REDIRECTS = []; // __GEN__ 由 scripts/cf-gen-redirects.mjs 生成并在 cf-prepare.sh 注入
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
const API_UPSTREAM = 'https://tradego-fasteners.vercel.app';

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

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
      const target = API_UPSTREAM + p + (url.search || '');
      const init = {
        method: request.method,
        headers: request.headers,
        body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
        redirect: 'manual',
      };
      const res = await fetch(target, init);
      const out = new Response(res.body, res);
      out.headers.set('x-cf-api-proxy', '1');
      return out;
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

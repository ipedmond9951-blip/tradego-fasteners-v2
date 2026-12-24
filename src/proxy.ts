import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const locales = ['en', 'zh', 'es', 'ar', 'fr', 'pt', 'ru', 'ja', 'de', 'hi']

// Country code → locale + currency mapping
const geoConfig: Record<string, { lang: string; currency: string }> = {
  // === ENGLISH SPEAKING ===
  // Global English
  US: { lang: 'en', currency: 'USD' },
  GB: { lang: 'en', currency: 'GBP' },
  AU: { lang: 'en', currency: 'AUD' },
  NZ: { lang: 'en', currency: 'NZD' },
  CA: { lang: 'en', currency: 'CAD' },
  IE: { lang: 'en', currency: 'EUR' },
  // Africa - English speaking
  NG: { lang: 'en', currency: 'USD' },
  KE: { lang: 'en', currency: 'USD' },
  ZA: { lang: 'en', currency: 'ZAR' },
  ZW: { lang: 'en', currency: 'USD' },
  GH: { lang: 'en', currency: 'GHS' },
  TZ: { lang: 'en', currency: 'TZS' },
  UG: { lang: 'en', currency: 'UGX' },
  ET: { lang: 'en', currency: 'ETB' },
  BW: { lang: 'en', currency: 'BWP' },
  ZM: { lang: 'en', currency: 'ZMW' },
  MW: { lang: 'en', currency: 'MWK' },
  MU: { lang: 'en', currency: 'MUR' },
  NA: { lang: 'en', currency: 'NAD' },
  SZ: { lang: 'en', currency: 'SZL' },
  LS: { lang: 'en', currency: 'LSL' },
  RW: { lang: 'en', currency: 'RWF' },
  SS: { lang: 'en', currency: 'SSP' },
  // Other English markets
  IN: { lang: 'hi', currency: 'INR' },
  KR: { lang: 'en', currency: 'KRW' },

  // === CHINESE ===
  CN: { lang: 'zh', currency: 'CNY' },
  HK: { lang: 'zh', currency: 'CNY' },
  TW: { lang: 'zh', currency: 'CNY' },
  MO: { lang: 'zh', currency: 'CNY' },

  // === SPANISH ===
  MX: { lang: 'es', currency: 'MXN' },
  AR: { lang: 'es', currency: 'ARS' },
  CO: { lang: 'es', currency: 'COP' },
  CL: { lang: 'es', currency: 'CLP' },
  PE: { lang: 'es', currency: 'PEN' },
  EC: { lang: 'es', currency: 'USD' },
  VE: { lang: 'es', currency: 'USD' },
  CU: { lang: 'es', currency: 'USD' },
  ES: { lang: 'es', currency: 'EUR' },

  // === ARABIC ===
  SA: { lang: 'ar', currency: 'SAR' },
  AE: { lang: 'ar', currency: 'AED' },
  EG: { lang: 'ar', currency: 'EGP' },
  IQ: { lang: 'ar', currency: 'IQD' },
  KW: { lang: 'ar', currency: 'KWD' },
  QA: { lang: 'ar', currency: 'QAR' },
  BH: { lang: 'ar', currency: 'BHD' },
  OM: { lang: 'ar', currency: 'OMR' },
  JO: { lang: 'ar', currency: 'JOD' },
  LB: { lang: 'ar', currency: 'LBP' },
  DZ: { lang: 'ar', currency: 'DZD' },
  MA: { lang: 'ar', currency: 'MAD' },
  TN: { lang: 'ar', currency: 'TND' },
  LY: { lang: 'ar', currency: 'LYD' },
  SD: { lang: 'ar', currency: 'SDG' },

  // === FRENCH ===
  FR: { lang: 'fr', currency: 'EUR' },
  CM: { lang: 'fr', currency: 'XAF' },
  CG: { lang: 'fr', currency: 'XAF' },
  CD: { lang: 'fr', currency: 'CDF' },
  SN: { lang: 'fr', currency: 'XOF' },
  CI: { lang: 'fr', currency: 'XOF' },
  BF: { lang: 'fr', currency: 'XOF' },
  ML: { lang: 'fr', currency: 'XOF' },
  NE: { lang: 'fr', currency: 'XOF' },
  TD: { lang: 'fr', currency: 'XAF' },
  GA: { lang: 'fr', currency: 'XAF' },
  DJ: { lang: 'fr', currency: 'DJF' },
  MG: { lang: 'fr', currency: 'MGA' },
  BE: { lang: 'fr', currency: 'EUR' },
  CH: { lang: 'fr', currency: 'CHF' },

  // === PORTUGUESE ===
  BR: { lang: 'pt', currency: 'BRL' },
  PT: { lang: 'pt', currency: 'EUR' },
  MZ: { lang: 'pt', currency: 'MZN' },
  AO: { lang: 'pt', currency: 'AOA' },
  GW: { lang: 'pt', currency: 'XOF' },

  // === RUSSIAN ===
  RU: { lang: 'ru', currency: 'RUB' },
  UA: { lang: 'ru', currency: 'UAH' },
  BY: { lang: 'ru', currency: 'BYN' },
  KZ: { lang: 'ru', currency: 'KZT' },
  UZ: { lang: 'ru', currency: 'UZS' },
  TJ: { lang: 'ru', currency: 'TJS' },
  TM: { lang: 'ru', currency: 'TMT' },
  KG: { lang: 'ru', currency: 'KGS' },

  // === JAPANESE ===
  JP: { lang: 'ja', currency: 'JPY' },

  // === GERMAN ===
  DE: { lang: 'de', currency: 'EUR' },
  AT: { lang: 'de', currency: 'EUR' },
  LI: { lang: 'de', currency: 'CHF' },

  // === EUROPEAN DEFAULTS ===
  IT: { lang: 'en', currency: 'EUR' },
  NL: { lang: 'en', currency: 'EUR' },
  PL: { lang: 'en', currency: 'PLN' },
  SE: { lang: 'en', currency: 'SEK' },
  DK: { lang: 'en', currency: 'DKK' },
  FI: { lang: 'en', currency: 'EUR' },
  GR: { lang: 'en', currency: 'EUR' },
  CZ: { lang: 'en', currency: 'CZK' },
  RO: { lang: 'en', currency: 'RON' },
  HU: { lang: 'en', currency: 'HUF' },
  NO: { lang: 'en', currency: 'NOK' },
  SK: { lang: 'en', currency: 'EUR' },

  // === Default fallback ===
  default: { lang: 'en', currency: 'USD' },
}

// === 地区访问限制（2026-11-29 全放行）===
// 大陆（CN）访问已按老板要求全部放行：BLOCKED_COUNTRIES 置空，默认不拦任何人。
// 保留拦截代码与 GEO_BLOCK=1 开关，万一需要临时恢复拦截（例如被恶意刷量）改环境变量即可，
// 不用改代码、不用重新发版；开关只认环境变量，默认 0 = 放行。
const BLOCKED_COUNTRIES = process.env.GEO_BLOCK === '1' ? ['CN'] : []
// 破例入口：带这个 cookie 的请求放行（自家人/校验用），30 天有效。
// 通过 /go?k=<token> 设置；token 可用环境变量 GEO_BYPASS_TOKEN 覆盖，否则用内置值。
const BYPASS_COOKIE = 'tg_geo_ok'
const BYPASS_TOKEN = process.env.GEO_BYPASS_TOKEN || 'b7f3c1a9d24e6f80'

// 抓取器放行：国内 AI/搜索的爬虫多从中国大陆出口，一刀切 403 会把它们全挡在门外，
// 等于自断"国内 AI 引擎（豆包 Bytespider / 百度 / 夸克 / 360 / 搜狗）可见性"这条 GEO 通道。
// 只放爬虫 UA，真人访问仍 403；UA 可伪造，但代价低、动机低，按收益优先。
const CRAWLER_UA =
  /(bytespider|baiduspider|360spider|haosouspider|sogou\s*web\s*spider|yisouspider|bingbot|googlebot|gptbot|oai-searchbot|perplexitybot|claudebot|applebot)/i

function blockedPage(country: string) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Region not available — TradeGo Fasteners</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f5f7fa;font:15px/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans SC",sans-serif;color:#1f2937;padding:24px}
.card{max-width:560px;background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:32px}
h1{font-size:22px;margin:0 0 12px;color:#0f2d4a}
p{margin:0 0 10px}
.small{color:#6b7280;font-size:13px;margin-top:16px}
a{color:#0b63a8}
</style></head>
<body><div class="card">
<h1>This site is not available in your region</h1>
<p>TradeGo Fasteners serves overseas buyers only. Access from mainland China is closed by policy.</p>
<p>本站面向海外客户，中国大陆地区已关闭访问。如需产品资料或报价，请联系 sales@tradego-fasteners.com 或 WhatsApp +86 159 6340 9951。</p>
<p class="small">Region detected: ${country} · If you believe this is a mistake, email sales@tradego-fasteners.com.</p>
</div></body></html>`
}

// geo-routing based on x-vercel-ip-country header
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // P0-1: 连续双斜杠（如 /de//products/duplex-nails/）统一 308 到单斜杠 canonical
  let rawPathname = pathname
  try {
    rawPathname = new URL(request.url).pathname
  } catch {
    rawPathname = pathname
  }
  if (/\/{2,}/.test(rawPathname)) {
    const cleanUrl = request.nextUrl.clone()
    cleanUrl.pathname = rawPathname.replace(/\/{2,}/g, '/')
    return NextResponse.redirect(cleanUrl, 308)
  }

  // 破例入口 /go?k=<token>：给自家人在国内自查用，写入 30 天 cookie 后回首页
  if (pathname === '/go' || pathname === '/go/') {
    const k = request.nextUrl.searchParams.get('k') || ''
    if (k !== BYPASS_TOKEN) return new NextResponse('Not found', { status: 404 })
    const res = NextResponse.redirect(new URL('/en/', request.url))
    res.cookies.set(BYPASS_COOKIE, BYPASS_TOKEN, {
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
      sameSite: 'lax',
      httpOnly: true,
    })
    return res
  }

  // 2026-11-24 额度治理: apex → www 的 301 已由 Vercel 域名层直接处理
  // (PATCH /v9/projects/<id>/domains 的 redirect 字段, 实测 curl tradego-fasteners.com/en/ → 301),
  // 请求根本到不了 middleware, 这里再判 host 属死代码, 每次请求读 header 的微成本一并去掉。

  // Skip API routes, static files, and Next.js internals
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // Get country from Vercel's geo header
  const country = request.headers.get('x-vercel-ip-country') || 'default'
  const config = geoConfig[country] || geoConfig.default

  // 地区限制：命中名单且没有破例 cookie → 403（noindex + no-store，别让搜索引擎留快照）
  if (BLOCKED_COUNTRIES.includes(country)) {
    const bypass = request.cookies.get(BYPASS_COOKIE)?.value
    const ua = request.headers.get('user-agent') || ''
    // 爬虫放行（GET 才放，POST 等交互动作一律拦），保证国内 AI/搜索索引不被切断
    const isCrawler = request.method === 'GET' && CRAWLER_UA.test(ua)
    if (bypass !== BYPASS_TOKEN && !isCrawler) {
      return new NextResponse(blockedPage(country), {
        status: 403,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store, max-age=0',
          'x-robots-tag': 'noindex, nofollow',
          vary: 'x-vercel-ip-country',
        },
      })
    }
  }

  // Check if pathname already has a locale prefix (with or without trailing slash)
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}` || pathname === `/${locale}/`
  )

  // Redirect root "/" to detected locale
  if (!pathnameHasLocale) {
    const locale = config.lang
    // trailingSlash: true → always end with /
    request.nextUrl.pathname = `/${locale}${pathname === '/' ? '/' : pathname.endsWith('/') ? pathname : pathname + '/'}`
    return NextResponse.redirect(request.nextUrl)
  }

  // 2026-11-24 额度治理: geo cookie / x-geo-* 头在本仓库里没有任何消费方(grep 全仓 0 命中),
  // 但每个页面响应都带 Set-Cookie, 导致响应 Cache-Control 变成 must-revalidate、CDN 无法缓存,
  // 每次访问都要过 middleware 并回源 —— 这是 Fast Origin Transfer 19GB / ISR Reads 2.5M /
  // Fluid CPU 3h54m 三项一起越线的主因。这里只保留 www 跳转和根路径按国家跳语种, 其余直接放行。
  return NextResponse.next()
}

export const config = {
  // 2026-11-29: 大陆全放行后，语种页面不再需要过 middleware，
  // 交回 CDN 静态缓存（省 Edge 调用 / Fast Origin Transfer）。
  // 只保留三类请求：根路径 / 无语种前缀的旧路径 / /go 破例入口。
  // 静态资源、API、带点号的路径(robots/sitemap/图片)照旧不匹配。
  // P0-1: 同时兜住含连续双斜杠的 locale 路径（如 /de//products/...），避免被上面的负前瞻漏掉返回 200
  // 正常单斜杠 locale 页面仍由 CDN 静态缓存直接提供，不增加回源压力。
  matcher: [
    '/((?!en/|zh/|es/|ar/|fr/|pt/|ru/|ja/|de/|hi/|api|_next|favicon|.*\\.).*)',
    '/((?!api|_next|favicon|.*\\.).*//.*)',
  ],
}

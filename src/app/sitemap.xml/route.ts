// 2026-11-24 额度治理: 原 src/app/sitemap.ts 是 MetadataRoute, 每次抓取都跑一次函数
// (4322 条 URL 全量计算, 响应头 must-revalidate + x-vercel-cache MISS)。
// Google/Bing 一天多次抓 sitemap, 加上各种 AI 爬虫, 这是 ISR Reads / Fast Origin Transfer /
// Fluid CPU 三方一起越线的固定开销。
// 改为 route handler + force-static: 构建时就生成一份静态 XML, 之后由 CDN 直接返回,
// 内容仍是同一份逻辑(文章/产品/标准/市场/分类页全量), SEO 侧零损失。
import { locales } from '@/i18n'
import { getIndexableSlugs, getAllArticles, indexableLocales, isIndexableForLocale } from '@/lib/articles'
import { resolveArticleDates } from '@/lib/freshness'
import { allProducts } from '@/lib/products'
import { markets } from '@/lib/markets'
import { standardEntries } from '@/lib/standards'

export const dynamic = 'force-static'
export const revalidate = false

const BASE_URL = 'https://www.tradego-fasteners.com'

interface AlternateLink {
  hreflang: string
  href: string
}

interface Entry {
  url: string
  lastModified?: string
  changeFrequency: string
  priority: number
  alternates?: AlternateLink[]
}

function buildAllLocaleAlternates(buildPath: (loc: string) => string): AlternateLink[] {
  return [
    { hreflang: 'x-default', href: `${BASE_URL}${buildPath('en')}` },
    ...locales.map((l) => ({ hreflang: l, href: `${BASE_URL}${buildPath(l)}` })),
  ]
}

function buildEntries(): Entry[] {
  // 与两页正文公开的最后更新日一致。其他静态页没有维护更新日，不编造假日期。
  const staticDates: Record<string, string> = {
    '/terms': '2026-01-15',
    '/privacy-policy': '2026-01-15',
  }

  const staticPages = ['', '/contact', '/about', '/products', '/industry', '/faq', '/steel-prices', '/zimbabwe-fasteners-wholesale', '/privacy-policy', '/terms']
  const enOnlyPages = new Set(['/steel-prices', '/zimbabwe-fasteners-wholesale'])

  const articleSlugs = getIndexableSlugs()
  const articleBySlug = new Map(getAllArticles().map(a => [a.slug, a]))

  const catSlugify = (c: string) => c.toLowerCase().replace(/\s*-\s*/g, '-').replace(/\s+/g, '-')
  const categorySlugs = Array.from(new Set(
    getAllArticles().filter(a => !a.redirectTo && a.category).map(a => catSlugify(a.category))
  ))

  const entries: Entry[] = []

  // 预计算各文章的可索引语种与 alternate 组（与页面 <link rel="alternate" hreflang> 同源）
  const articleAlts = new Map<string, AlternateLink[]>()
  for (const slug of articleSlugs) {
    const article = articleBySlug.get(slug)
    if (!article) continue
    const ok = indexableLocales(article, locales)
    if (ok.length < 2) continue
    const encodedSlug = encodeURIComponent(slug)
    const alts: AlternateLink[] = []
    if (ok.includes('en')) {
      alts.push({ hreflang: 'x-default', href: `${BASE_URL}/en/industry/${encodedSlug}/` })
    }
    for (const l of ok) {
      alts.push({ hreflang: l, href: `${BASE_URL}/${l}/industry/${encodedSlug}/` })
    }
    articleAlts.set(slug, alts)
  }

  for (const locale of locales) {
    for (const page of staticPages) {
      if (locale !== 'en' && enOnlyPages.has(page)) continue
      const url = page === '' ? `${BASE_URL}/${locale}/` : `${BASE_URL}/${locale}${page}/`
      entries.push({
        url,
        lastModified: staticDates[page],
        changeFrequency: page === '' ? 'weekly' : 'monthly',
        priority: page === '' ? 1 : page === '/products' ? 1.0 : 0.7,
        alternates: enOnlyPages.has(page)
          ? undefined
          : buildAllLocaleAlternates((l) => (page === '' ? `/${l}/` : `/${l}${page}/`)),
      })
    }

    for (const product of allProducts) {
      entries.push({
        url: `${BASE_URL}/${locale}/products/${product.slug}/`,
        changeFrequency: 'monthly',
        priority: 0.9,
        alternates: buildAllLocaleAlternates((l) => `/${l}/products/${product.slug}/`),
      })
    }

    for (const slug of articleSlugs) {
      // 与页面 robots 同源判据：薄稿 / 该语种空壳一律不进 sitemap（页面同时 noindex）
      const article = articleBySlug.get(slug)
      if (article && !isIndexableForLocale(article, locale)) continue
      const encodedSlug = encodeURIComponent(slug)
      // 文章 lastmod 与页面 schema 同源（resolveArticleDates）
      const articleDate = article
        ? resolveArticleDates(slug, article.date, article.updated).modified
        : undefined
      entries.push({
        url: `${BASE_URL}/${locale}/industry/${encodedSlug}/`,
        lastModified: articleDate,
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: articleAlts.get(slug),
      })
    }

    entries.push({
      url: `${BASE_URL}/${locale}/markets/`,
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: buildAllLocaleAlternates((l) => `/${l}/markets/`),
    })
    for (const m of markets) {
      if (m.slug === 'zimbabwe') continue
      entries.push({
        url: `${BASE_URL}/${locale}/markets/${m.slug}/`,
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: buildAllLocaleAlternates((l) => `/${l}/markets/${m.slug}/`),
      })
    }

    entries.push({
      url: `${BASE_URL}/${locale}/standards/`,
      changeFrequency: 'monthly',
      priority: 0.8,
      alternates: buildAllLocaleAlternates((l) => `/${l}/standards/`),
    })
    // 2026-12-03: 贝拉走廊港页为英文独占（其余语种 301 到 /en/），只在 en 下声明且不伪造多语 alternate
    if (locale === 'en') {
      entries.push({
        url: `${BASE_URL}/en/ports/beira/`,
        changeFrequency: 'monthly',
        priority: 0.8,
      })
    }
    for (const std of standardEntries) {
      entries.push({
        url: `${BASE_URL}/${locale}/standards/${std.slug}/`,
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: buildAllLocaleAlternates((l) => `/${l}/standards/${std.slug}/`),
      })
    }

    for (const cat of categorySlugs) {
      const encodedCat = encodeURIComponent(cat)
      entries.push({
        url: `${BASE_URL}/${locale}/industry/category/${encodedCat}/`,
        changeFrequency: 'weekly',
        priority: 0.7,
        alternates: buildAllLocaleAlternates((l) => `/${l}/industry/category/${encodedCat}/`),
      })
    }
  }

  return entries
}

const xmlEscape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

export async function GET() {
  const entries = buildEntries()
  const body = entries
    .map((e) => {
      const altXml = e.alternates
        ? e.alternates
            .map((a) => `\n    <xhtml:link rel="alternate" hreflang="${xmlEscape(a.hreflang)}" href="${xmlEscape(a.href)}" />`)
            .join('')
        : ''
      return `  <url>\n    <loc>${xmlEscape(e.url)}</loc>${e.lastModified ? `\n    <lastmod>${xmlEscape(e.lastModified)}</lastmod>` : ''}\n    <changefreq>${e.changeFrequency}</changefreq>\n    <priority>${e.priority.toFixed(1)}</priority>${altXml}\n  </url>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=86400',
    },
  })
}

// 2026-11-24 额度治理: 原 src/app/sitemap.ts 是 MetadataRoute, 每次抓取都跑一次函数
// (4322 条 URL 全量计算, 响应头 must-revalidate + x-vercel-cache MISS)。
// Google/Bing 一天多次抓 sitemap, 加上各种 AI 爬虫, 这是 ISR Reads / Fast Origin Transfer /
// Fluid CPU 三方一起越线的固定开销。
// 改为 route handler + force-static: 构建时就生成一份静态 XML, 之后由 CDN 直接返回,
// 内容仍是同一份逻辑(文章/产品/标准/市场/分类页全量), SEO 侧零损失。
import { locales } from '@/i18n'
import { getIndexableSlugs, getAllArticles, isIndexableForLocale } from '@/lib/articles'
import { getFreshness } from '@/lib/freshness'
import { allProducts } from '@/lib/products'
import { markets } from '@/lib/markets'
import { standardEntries } from '@/lib/standards'

export const dynamic = 'force-static'
export const revalidate = false

const BASE_URL = 'https://www.tradego-fasteners.com'

interface Entry {
  url: string
  lastModified?: string
  changeFrequency: string
  priority: number
}

function buildEntries(): Entry[] {
  // 与两页正文公开的最后更新日一致。其他静态页没有维护更新日。
  const staticDates: Record<string, string> = {
    '/terms': '2026-01-15',
    '/privacy-policy': '2026-01-15',
  }
  const now = new Date().toISOString() // 仅保留文章原有的末级回退

  const staticPages = ['', '/contact', '/about', '/products', '/industry', '/faq', '/steel-prices', '/zimbabwe-fasteners-wholesale', '/privacy-policy', '/terms']
  const enOnlyPages = new Set(['/steel-prices', '/zimbabwe-fasteners-wholesale'])

  const articleSlugs = getIndexableSlugs()
  const articleBySlug = new Map(getAllArticles().map(a => [a.slug, a]))

  const catSlugify = (c: string) => c.toLowerCase().replace(/\s*-\s*/g, '-').replace(/\s+/g, '-')
  const categorySlugs = Array.from(new Set(
    getAllArticles().filter(a => !a.redirectTo && a.category).map(a => catSlugify(a.category))
  ))

  const entries: Entry[] = []

  for (const locale of locales) {
    for (const page of staticPages) {
      if (locale !== 'en' && enOnlyPages.has(page)) continue
      const url = page === '' ? `${BASE_URL}/${locale}/` : `${BASE_URL}/${locale}${page}/`
      entries.push({
        url,
        lastModified: staticDates[page],
        changeFrequency: page === '' ? 'weekly' : 'monthly',
        priority: page === '' ? 1 : page === '/products' ? 1.0 : 0.7,
      })
    }

    for (const product of allProducts) {
      entries.push({
        url: `${BASE_URL}/${locale}/products/${product.slug}/`,
        changeFrequency: 'monthly',
        priority: 0.9,
      })
    }

    for (const slug of articleSlugs) {
      // 与页面 robots 同源判据：薄稿 / 该语种空壳一律不进 sitemap（页面同时 noindex），
      // 避免薄内容占抓取预算，也避免 sitemap 与 hreflang 互相打架（2026-12-02 统一）
      const article = articleBySlug.get(slug)
      if (article && !isIndexableForLocale(article, locale)) continue
      const encodedSlug = encodeURIComponent(slug)
      // 文章 lastmod 用真实更新日（freshness 缓存，git 最后提交与 JSON 字段取较晚者）；
      // 不再用构建时间戳冒充。缓存缺失时回退文章 JSON 日期，最后才退到构建日。
      const articleDate = getFreshness(slug)?.modified || article?.updated || article?.date || now.slice(0, 10)
      entries.push({
        url: `${BASE_URL}/${locale}/industry/${encodedSlug}/`,
        lastModified: articleDate,
        changeFrequency: 'monthly',
        priority: 0.8,
      })
    }

    entries.push({
      url: `${BASE_URL}/${locale}/markets/`,
      changeFrequency: 'monthly',
      priority: 0.8,
    })
    for (const m of markets) {
      if (m.slug === 'zimbabwe') continue
      entries.push({
        url: `${BASE_URL}/${locale}/markets/${m.slug}/`,
        changeFrequency: 'monthly',
        priority: 0.8,
      })
    }

    entries.push({
      url: `${BASE_URL}/${locale}/standards/`,
      changeFrequency: 'monthly',
      priority: 0.8,
    })
    // 2026-12-03: 贝拉走廊港页为英文独占（其余语种 301 到 /en/），只在 en 下声明，避免 hreflang 自相矛盾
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
      })
    }

    for (const cat of categorySlugs) {
      entries.push({
        url: `${BASE_URL}/${locale}/industry/category/${encodeURIComponent(cat)}/`,
        changeFrequency: 'weekly',
        priority: 0.7,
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
    .map(
      (e) =>
        `  <url>\n    <loc>${xmlEscape(e.url)}</loc>${e.lastModified ? `\n    <lastmod>${xmlEscape(e.lastModified)}</lastmod>` : ''}\n    <changefreq>${e.changeFrequency}</changefreq>\n    <priority>${e.priority.toFixed(1)}</priority>\n  </url>`
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=86400',
    },
  })
}

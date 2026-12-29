import { Metadata } from 'next'
import { permanentRedirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { getAllSlugs, getArticleBySlug, getRelatedByCategory, getArticleTitle, humanizeSlug, indexableLocales, isIndexableForLocale, isThinArticle } from '@/lib/articles'
import { type Locale, t, locales } from '@/i18n'
import type { ArticleSection } from '@/lib/articles'
import ShareButtons from '@/components/ShareButtons'
import { clampDescription, clampTitle, visWidth, ogLocaleOf } from '@/lib/seo'
import { optImagePath } from '@/lib/optImages'
import { backToArticles, pick, articleCta, navLabels, articleSources, articleAuthor } from '@/lib/uiCopy'
import { productNames } from '@/lib/productI18n'
import { categoryLabel, categorySlug } from '@/lib/categoryLabels'
import { resolveArticleDates } from '@/lib/freshness'
import { isCorridorArticle } from '@/lib/corridorArticles'

const SITE_URL = 'https://www.tradego-fasteners.com'

// 裸 URL 的出处名：标准机构/数据源按域名给真名，其余回落到主机名，绝不编造具体条款号
const SOURCE_HOST_LABEL: Record<string, string> = {
  'iso.org': 'ISO — International Organization for Standardization',
  'astm.org': 'ASTM International',
  'din.de': 'DIN — Deutsches Institut für Normung',
  'beuth.de': 'Beuth Verlag (DIN standards)',
  'cen.eu': 'CEN — European Committee for Standardization',
  'sabs.co.za': 'SABS — South African Bureau of Standards',
  'afdb.org': 'African Development Bank',
  'worldbank.org': 'World Bank',
  'trade.gov': 'US International Trade Administration',
  'asminternational.org': 'ASM International',
  'boltscience.com': 'Bolt Science',
  'engineersedge.com': 'Engineers Edge',
  'intracen.org': 'International Trade Centre',
  'trademap.org': 'ITC Trade Map',
  'zimra.co.zw': 'ZIMRA — Zimbabwe Revenue Authority',
  'api.org': 'American Petroleum Institute',
  'news.google.com': 'Google News',
}

function normalizeSources(raw: Array<string | { name?: string; url?: string }> | undefined): Array<{ name: string; url: string }> {
  const out: Array<{ name: string; url: string }> = []
  const seen = new Set<string>()
  for (const d of raw || []) {
    const url = typeof d === 'string' ? d : d?.url
    if (typeof url !== 'string' || !url.startsWith('http') || seen.has(url)) continue
    seen.add(url)
    let host = ''
    try {
      host = new URL(url).hostname.replace(/^www\./, '')
    } catch {
      host = ''
    }
    const given = typeof d === 'object' && d ? (d.name || '').trim() : ''
    out.push({ name: given || SOURCE_HOST_LABEL[host] || host || url, url })
  }
  return out
}

// 2026-11-26 P2-3: 去掉 slug/link 首尾及内部多余斜杠，避免拼出 `/{loc}/products/x//` 双斜杠非规范变体
const cleanSlug = (s: string | undefined): string =>
  String(s ?? '').replace(/^\/+/, '').replace(/\/+$/, '').replace(/\/{2,}/g, '/')

export async function generateStaticParams() {
  // 2026-11-25 FIX: redirectTo 文章曾被排除在预生成之外，加上 dynamicParams=false,
  // 旧 slug 直接 404 —— 而页面里的 permanentRedirect 根本不会执行，改名文章丢光外链权重。
  // 现在把 redirect slug 也预生成：它只输出一个 301 跳转，几乎不占空间。
  return getAllSlugs().map(slug => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale: localeParam, slug } = await params
  const locale = (localeParam as Locale) || 'en'
  const article = getArticleBySlug(slug)
  if (!article) return { title: 'Article Not Found', robots: { index: false, follow: true } }

  // Old article slug redirected to new URL - don't index
  if (article.redirectTo) {
    return {
      title: 'Page Moved | TradeGo Fasteners',
      robots: { index: false },
    }
  }

  // 发布日与 JSON-LD / 正文 Hero 完全同源（resolveArticleDates）
  const { published: freshPublished } = resolveArticleDates(article.slug, article.date, article.updated)

  const rawTitle = (article.title as Record<string, string>)[locale] || (article.title as Record<string, string>).en
  // 2026-12-11：改成按显示宽度管标题。原来的 55 字符截断对中文是"截不到"（55 汉字 ≈ 110 宽），
  // 又完全不处理过短——中文 11–13 字标题只有 22–26 宽，SERP 一半展示位空着（体检 title-short 34 条）。
  // 现在：超 60 宽按词边界切；不足 25 宽补品牌尾缀。
  const title = visWidth(rawTitle) > 60
    ? clampTitle(rawTitle, 60)
    : visWidth(rawTitle) < 25
      ? `${rawTitle} | TradeGo Fasteners`
      : rawTitle
  // 优先本语种原生文案：metaDescription[locale] → description[locale] → 英文兜底，
  // 避免非英语页拿到英文 meta（2026-11-23 修）
  const rawDesc = article.metaDescription?.[locale] || article.description?.[locale] || article.metaDescription?.en || article.description?.en
  // Clamp to SERP length but never cut mid-sentence
  const desc = clampDescription(rawDesc)
  const fullTitle = `${rawTitle} | TradeGo Fasteners`

  return {
    title,
    description: desc,
    // 2026-11-26: 不再输出 meta keywords（Google 忽略，属噪音）；JSON-LD 的 keywords 属性保留
    // 2026-12-28 内耗合并：canonicalTo 存在时 canonical 指到主承接页，且不输出 noindex（noindex 会压掉 canonical 的合并信号）
    ...(!article.canonicalTo && !isIndexableForLocale(article, locale) ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: fullTitle,
      description: rawDesc,
      locale: ogLocaleOf(locale),
      url: `${SITE_URL}/${locale}/industry/${slug}/`,
      type: 'article',
      publishedTime: freshPublished,
      authors: ['Edmond'],
      images: [{ url: `${SITE_URL}${article.image}`, width: 1200, height: 630, alt: rawTitle }],
    },
    // 2026-12-02: hreflang 只指向真正可索引的语种。原先无条件输出 10 个语种 + x-default，
    // 会把 noindex 的空壳页（如 8 篇日语完整度 <20% 的文章）也声明成"同一内容的语言版本"，
    // 属于明确冲突；Google 遇到指向 noindex 的 hreflang 会打折整组信号。
    alternates: {
      canonical: article.canonicalTo
        ? `${SITE_URL}/${locale}/industry/${article.canonicalTo}/`
        : `${SITE_URL}/${locale}/industry/${slug}/`,
      languages: (() => {
        const ok = indexableLocales(article, locales)
        const map: Record<string, string> = {}
        if (ok.includes('en')) map['x-default'] = `${SITE_URL}/en/industry/${slug}/`
        for (const l of ok) map[l] = `${SITE_URL}/${l}/industry/${slug}/`
        return map
      })(),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: rawDesc,
      images: [`${SITE_URL}${article.image}`],
    },
  }
}

// 历史文章里有约 480 处占位段落 (如 "<p>Content coming soon.</p>", 常跟在
// "Related resources: ..." 之类的真实尾巴后面), 直接渲染会出现"内容即将上线"式空话,
// 对 SEO 和信任度都是负分。这里把开头的占位句剥掉, 只剩空壳时视为缺失并回退 en。
const PLACEHOLDER_LEAD = new RegExp(
  '^(?:<p>)?\\s*(?:content coming soon|coming soon|see frequently asked questions below|内容即将上线|敬请期待)[.。]?\\s*(?:</p>)?\\s*',
  'i'
)

function stripPlaceholder(value: string | undefined): string {
  if (!value) return ''
  return value.replace(PLACEHOLDER_LEAD, '').trim()
}

// 2026-11-25 FIX: FAQ 不能回退到英文原文。
// 非英文页面出现英文问答既违反内容契约，也浪费 FAQPage schema（语言不匹配会被忽略）。
// 判据：该语种值与 en 相同 → 视为缺失；ja/zh/ar/ru/hi 另要求命中对应书写系统。
const FAQ_SCRIPT: Record<string, RegExp> = {
  ja: /[\u3040-\u30ff\u4e00-\u9fff]/,
  zh: /[\u3040-\u30ff\u4e00-\u9fff]/,
  ar: /[\u0600-\u06FF]/,
  ru: /[\u0400-\u04FF]/,
  hi: /[\u0900-\u097F]/,
}

function nativeText(obj: Record<string, string> | undefined, locale: string): string {
  if (!obj) return ''
  const value = stripPlaceholder(obj[locale])
  if (!value) return ''
  if (locale !== 'en' && value === stripPlaceholder(obj['en'])) return ''
  const script = FAQ_SCRIPT[locale]
  if (script && !script.test(value)) return ''
  return value
}

// 2026-11-25 FIX: FAQ 小节的 body 是英文问答正文的复制（本地化缺失时还会回退英文，
// 在 es/fr/pt/de 页面上直接漏出英文整段）。FAQ 条目已由 native-only 折叠块 + FAQPage
// JSON-LD 承载，这里改为渲染一条本地化的引导语，并带上指向产品页与询价页的内链。
const FAQ_INTRO: Record<string, string> = {
  en: 'Browse the <a class="text-primary-700 underline" href="/{l}/products">fastener catalogue</a> or <a class="text-primary-700 underline" href="/{l}/contact">send your specification</a> and we will quote grades, coatings and lead time.',
  zh: '可查看<a class="text-primary-700 underline" href="/{l}/products">紧固件产品目录</a>，或<a class="text-primary-700 underline" href="/{l}/contact">提交规格清单</a>，我们会按钢级、涂层与交期报价。',
  es: 'Consulte el <a class="text-primary-700 underline" href="/{l}/products">catálogo de fijaciones</a> o <a class="text-primary-700 underline" href="/{l}/contact">envíe su especificación</a> y cotizaremos grados, recubrimientos y plazo.',
  fr: 'Consultez le <a class="text-primary-700 underline" href="/{l}/products">catalogue de fixations</a> ou <a class="text-primary-700 underline" href="/{l}/contact">envoyez votre spécification</a> : nous chiffrons nuances, revêtements et délais.',
  pt: 'Veja o <a class="text-primary-700 underline" href="/{l}/products">catálogo de fixadores</a> ou <a class="text-primary-700 underline" href="/{l}/contact">envie sua especificação</a> e cotamos graus, revestimentos e prazo.',
  de: 'Im <a class="text-primary-700 underline" href="/{l}/products">Verbindungselemente-Katalog</a> stöbern oder <a class="text-primary-700 underline" href="/{l}/contact">Spezifikation senden</a> – wir kalkulieren Festigkeitsklassen, Beschichtung und Lieferzeit.',
  ru: 'Смотрите <a class="text-primary-700 underline" href="/{l}/products">каталог крепежа</a> или <a class="text-primary-700 underline" href="/{l}/contact">пришлите спецификацию</a> — рассчитаем классы прочности, покрытие и срок.',
  ja: '「<a class="text-primary-700 underline" href="/{l}/products">ファスナー製品カタログ</a>」をご覧いただくか、<a class="text-primary-700 underline" href="/{l}/contact">仕様書をお送り</a>ください。強度区分・表面処理・納期でお見積りします。',
  ar: 'تصفّح <a class="text-primary-700 underline" href="/{l}/products">كتالوج المثبتات</a> أو <a class="text-primary-700 underline" href="/{l}/contact">أرسل مواصفاتك</a> لنقدّم عرضاً للدرجات والطلاء ومدة التسليم.',
  hi: 'फ़ासनर <a class="text-primary-700 underline" href="/{l}/products">उत्पाद सूची</a> देखें या <a class="text-primary-700 underline" href="/{l}/contact">अपनी विशिष्टता भेजें</a>, हम ग्रेड, कोटिंग और समय-सीमा का कोटेशन देंगे।',
}

function localizedText(obj: Record<string, string> | undefined, locale: string): string {
  if (!obj) return ''
  const ordered = [obj[locale], obj['en'], ...Object.values(obj)]
  for (const candidate of ordered) {
    const cleaned = stripPlaceholder(candidate)
    if (cleaned) return cleaned
  }
  return ''
}

// 2026-11-26: 站内链接统一补尾斜杠。站点 trailingSlash: true，站内任何不带 / 的链接
// 都会先吃一次 308（GSC「网页会自动重定向」1,530 条基本都是这么来的，白白消耗抓取配额）。
// 正文/FAQ 导语里 178 条内链是历史遗留的不带斜杠写法，这里在渲染层统一归一化，不必再批量改内容。
// 只处理以 / 开头的站内路径：跳过带 # 、带 ? 的锚点/查询，跳过已是 / 结尾的，跳过静态文件。
function withTrailingSlash(html: string): string {
  if (!html) return html
  return html.replace(/href="(\/[^"#?]*)"/g, (match, rawPath: string) => {
    // 跳过协议相对 URL（//example.com/...）
    if (/^\/\/[a-zA-Z0-9]/.test(rawPath)) return match
    const normalized = rawPath.replace(/\/{2,}/g, '/')
    if (normalized === '/' || normalized.endsWith('/')) return `href="${normalized}"`
    if (/\/[^/]*\.[a-zA-Z0-9]{1,8}$/.test(normalized)) return `href="${normalized}"`
    return `href="${normalized}/"`
  })
}

function renderSection(section: ArticleSection, locale: string) {
  // 2026-11-22 FIX: 文章的 table 字段有两种历史写法 —— 扁平的 {headers, rows},
  // 以及按语言分组的 {en:{headers,rows}, zh:{...}, ...}(lobito 那篇就是后者)。
  // 后者会让 section.table.headers 变成 undefined, 直接打断 /[locale]/industry/[slug] 的预渲染。
  // 这里统一归一化: 扁平直接用, 分组则按当前语言取, 都没有就回退 en。
  const rawTable = section.table as
    | ({ headers: string[]; rows: string[][] } & Record<string, { headers: string[]; rows: string[][] }>)
    | null
    | undefined
  const table = rawTable
    ? (Array.isArray(rawTable.headers) ? rawTable : (rawTable[locale] || rawTable.en || Object.values(rawTable)[0]))
    : null

  // native-only 之后的新问题：该语种没有原生问答时，条目被过滤掉，
  // 但 FAQ 小节的标题（和它的引导正文）仍然会渲染，页面上就是"有标题没问答"的空 FAQ 区。
  // FAQ 小节还可能带 body（Related resources 链接），所以不能只按 body/table 判空，
  // 必须同时认小节身份：id=faq 或标题是各语种的"常见问题"。
  const rawFaq = section.faqItems ?? []
  const nativeFaq = rawFaq
    .map(item => ({ q: nativeText(item.q, locale), a: nativeText(item.a, locale) }))
    .filter(item => item.q && item.a)
  const FAQ_HEADING = /faq|frequently asked|常见问题|常問問題|preguntas frecuentes|questions fréquentes|häufige fragen|часто задаваемые|الأسئلة|सामान्य प्रश्न|domande frequenti|perguntas frequentes/i
  const headingEn = (section.heading as Record<string, string> | undefined)?.en || ''
  const isFaqSection = section.id === 'faq' || FAQ_HEADING.test(headingEn)
  // 2026-11-25: 去掉 rawFaq.length > 0 这个前置条件 —— 有一批文章 FAQ 小节压根没有 faqItems
  // (thread-types-guide、high-strength-bolting、africa-railway 等)，小节标题照样渲染出来，
  // 页面上就是"常见问题"下面空一片。只要认得出是 FAQ 小节且该语言没有原生问答，整节都不输出。
  if (isFaqSection && nativeFaq.length === 0) return null
  // FAQ 小节原本不渲染 body（模板固定用本地语 FAQ_INTRO），导致一批补写好的本地语问答导语/要点被埋掉。
  // 只取"该语种原生、且去标签后 >=60 字"的 body，避免把英文样板句或空壳又渲染出来。
  const faqBodyRaw = ((section.body as Record<string, string> | undefined)?.[locale] || '').trim()
  const faqBodyPlain = faqBodyRaw.replace(/<[^>]+>/g, '').replace(/\s+/g, '')
  const faqBodyHtml = faqBodyPlain.length >= 60 ? faqBodyRaw : ''

  return (
    <section key={section.id} className="mb-8" id={section.id}>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">{localizedText(section.heading, locale)}</h2>
      {isFaqSection && (
        <p className="article-body text-gray-700 mb-4 leading-relaxed" dangerouslySetInnerHTML={{ __html: withTrailingSlash((FAQ_INTRO[locale] || FAQ_INTRO.en).replace(/\{l\}/g, locale)) }} />
      )}
      {isFaqSection && faqBodyHtml && (
        <div className="article-body text-gray-700 mb-4 leading-relaxed" dangerouslySetInnerHTML={{ __html: withTrailingSlash(faqBodyHtml) }} />
      )}
      {!isFaqSection && section.body && (
        <div className="article-body text-gray-700 mb-4 leading-relaxed" dangerouslySetInnerHTML={{ __html: withTrailingSlash(localizedText(section.body, locale)) }} />
      )}
      {table && Array.isArray(table.headers) && Array.isArray(table.rows) && (
        <div className="overflow-x-auto mb-4">
          <table className="w-full border-collapse border border-gray-300 text-sm">
            <thead className="bg-primary-50">
              <tr>
                {table.headers.map((h: string, i: number) => (
                  <th key={i} className="border border-gray-300 p-3 text-left font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row: string[], i: number) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  {row.map((cell: string, j: number) => (
                    <td key={j} className="border border-gray-300 p-3">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {nativeFaq.length > 0 && (
        <div className="space-y-4">
          {nativeFaq.map((item, i) => (
            <details key={i} className="bg-gray-50 rounded-lg p-4">
              <summary className="font-semibold text-gray-900 cursor-pointer">{item.q}</summary>
              <p className="mt-2 text-gray-700">{item.a}</p>
            </details>
          ))}
        </div>
      )}
    </section>
  )
}

export default async function ArticlePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: localeParam, slug } = await params
  const locale = (localeParam as Locale) || 'en'
  const article = getArticleBySlug(slug)

  // 未知 slug 必须返回真 404, 避免软 404 被收录
  if (!article) notFound()

  // Old article slug redirected to new URL
  if (article.redirectTo) {
    permanentRedirect(`/${locale}/industry/${cleanSlug(article.redirectTo)}/`)
  }

  // 新鲜度信号统一来自 freshness 缓存（scripts/content-freshness.py 生成）：
  // modified = 真实最后改动日；published = 校正后发布日；resolveArticleDates 保证 modified ≥ published。
  const { published: datePublished, modified: dateModified } = resolveArticleDates(
    article.slug,
    article.date,
    article.updated,
  )

  const title = localizedText(article.title, locale)
  const desc = localizedText(article.description, locale)
  // CTA 必须有该语种原生文案：文章 JSON 只有 en/zh 时回落本地化通用文案，
  // 不能让西语/法语页出现英文 CTA（2026-11-24 修）
  const ctaTextMap = article.cta?.text as Record<string, string> | undefined
  const ctaBtnMap = article.cta?.buttonText as Record<string, string> | undefined
  // 2026-11-26 修: 文章 CTA 里 ar/ru/hi 大面积是英文原文（"Request Quote"），
  // 以及大量文案带未替换的 {topic} 占位符，线上直接显示 "Need {topic} for your B2B project?"。
  // 口径同 FAQ：该语种值等于 en 视为缺失、残留占位符视为不可用，一律回落本地化通用 CTA。
  const ctaNative = (m?: Record<string, string>, fallback?: Record<string, string>) => {
    const v = (m?.[locale] || '').trim()
    if (!v) return pick(fallback!, locale)
    if (locale !== 'en' && v === (m?.en || '').trim()) return pick(fallback!, locale)
    if (v.includes('{topic}')) return pick(fallback!, locale)
    return v
  }
  const ctaText = ctaNative(ctaTextMap, articleCta.text)
  const ctaBtn = ctaNative(ctaBtnMap, articleCta.button)
  // 2026-12-03 重写 CTA 链接拼装。旧实现三类死链（线上实测）：
  //   cta.link = '/en#inquiry' → 输出 /en/en/#inquiry/（双语种 + 锚点后又加尾斜杠，锚点直接失效）
  //   cta.link = '/#inquiry'   → 输出 /en/#inquiry/（锚点 id 变成 "inquiry/"，跳不到表单）
  //   cta.link = '/quote'      → 输出 /en/quote/，还要多跳一次 308 才到 /contact/
  // 现按「去语种前缀 → 拆锚点 → 归一化路径 → quote 归并到 contact → 拼 locale + 单尾斜杠 + 锚点」处理。
  const buildCtaHref = (raw: string | undefined) => {
    const [pathPart, hash] = (raw || '/contact').split('#')
    let p = pathPart
      .replace(/\/{2,}/g, '/')
      .replace(/^\/+/, '')
      .replace(/^(en|zh|es|ar|fr|pt|ru|ja|de|hi)(?=\/|$)/, '')
      .replace(/^\/+/, '')
      .replace(/\/+$/, '')
    if (p === 'quote') p = 'contact'
    const base = p ? `/${locale}/${p}/` : `/${locale}/`
    return hash ? `${base}#${hash}` : base
  }
  const ctaHref = buildCtaHref(article.cta?.link)

  // JSON-LD FAQ Schema
  const faqItems = article.sections
    .filter(s => s.faqItems)
    .flatMap(s => s.faqItems!)
    .map(item => ({ q: nativeText(item.q, locale), a: nativeText(item.a, locale) }))
    .filter(item => item.q && item.a)
  const faqSchema = faqItems.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: locale === 'zh' ? 'zh-CN' : locale,
    mainEntity: faqItems.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  } : null

  // 2026-12-01 GEO: dataSource 之前只存在 JSON 里、页面与结构化数据都不体现，等于"声称有来源却拿不出来"。
  // 现在两处都落：JSON-LD citation（机器可核验）+ 文末可见来源区（读者与 AI 爬虫都读得到）。
  // 数据有两种形态：{name,url} 与裸 URL 字符串（早期 41 篇）。裸串按域名补一个可读出处名，不丢引用。
  const sources = normalizeSources(article.dataSource).slice(0, 8)

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: desc,
    inLanguage: locale === 'zh' ? 'zh-CN' : locale,
    articleSection: categoryLabel(article.category, locale),
    datePublished,
    dateModified,
    image: `https://www.tradego-fasteners.com${article.image}`,
    // GEO: 给回答引擎一个明确的实体与主题锚点，避免被当成泛泛的"某篇文章"
    url: `https://www.tradego-fasteners.com/${locale}/industry/${slug}/`,
    keywords: Array.isArray(article.keywords) ? article.keywords.slice(0, 12) : undefined,
    about: {
      '@type': 'Thing',
      name: categoryLabel(article.category, locale),
    },
    isAccessibleForFree: true,
    // 引用出处：标准原文与数据源，供回答引擎核对数值与公差
    citation: sources.length
      ? sources.map((d) => ({ '@type': 'CreativeWork', name: d.name, url: d.url }))
      : undefined,
    isBasedOn: sources.length ? sources.map((d) => d.url) : undefined,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://www.tradego-fasteners.com/${locale}/industry/${slug}/`,
    },
    // 作者是真实联系人（Person），publisher 才是机构；url/worksFor.url 按当前 locale 对齐，与正文可见作者栏一致
    author: {
      '@type': 'Person',
      name: 'Edmond',
      url: `${SITE_URL}/${locale}/about/`,
      worksFor: {
        '@type': 'Organization',
        name: 'TradeGo Fasteners',
        url: `${SITE_URL}/${locale}/`,
      },
    },
    publisher: {
      '@type': 'Organization',
      '@id': 'https://www.tradego-fasteners.com/#organization',
      name: 'TradeGo Fasteners',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.tradego-fasteners.com/images/logo.png',
        width: 512,
        height: 512,
      },
    },
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    inLanguage: locale === 'zh' ? 'zh-CN' : locale,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: pick(navLabels.home, locale), item: `https://www.tradego-fasteners.com/${locale}/` },
      { '@type': 'ListItem', position: 2, name: pick(navLabels.industry, locale), item: `https://www.tradego-fasteners.com/${locale}/industry/` },
      { '@type': 'ListItem', position: 3, name: categoryLabel(article.category, locale), item: `https://www.tradego-fasteners.com/${locale}/industry/category/${categorySlug(article.category)}/` },
      { '@type': 'ListItem', position: 4, name: title, item: `https://www.tradego-fasteners.com/${locale}/industry/${slug}/` },
    ],
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary-900 to-primary-800 text-white py-12 md:py-16 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          {/* P2-5: 去掉 fill 模式（next/image 不输出 width/height），补显式尺寸避免 CLS；绝对定位铺满与 object-cover 保留 */}
          <Image src={optImagePath(article.image, 'hero')} alt={title} width={1200} height={675} className="absolute inset-0 w-full h-full object-cover" sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1200px" priority fetchPriority="high" quality={80} />
        </div>
        <div className="container mx-auto px-4 sm:px-6 relative z-10 max-w-3xl">
          <Link href={`/${locale}/industry/`} className="inline-flex items-center gap-1 text-primary-200 hover:text-white text-sm mb-6 transition-colors">
            ← {pick(backToArticles, locale)}
          </Link>
          <span className="inline-block bg-primary-700 text-white text-xs font-semibold px-3 py-1 rounded-full mb-4">{categoryLabel(article.category, locale)}</span>
          <h1 className="text-3xl md:text-4xl font-bold mb-4 leading-tight">{title}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-primary-200">
            <span>
              {pick(articleAuthor.by, locale)}{' '}
              <Link href={`/${locale}/about/`} className="underline underline-offset-2 hover:text-white">
                Edmond
              </Link>
              {' · TradeGo Fasteners'}
            </span>
            <span>· <time dateTime={datePublished}>{datePublished}</time></span>
            {dateModified > datePublished && (
              <span>· {pick(articleAuthor.updated, locale)} <time dateTime={dateModified}>{dateModified}</time></span>
            )}
            <span>· ~{isThinArticle(article) ? 1 : article.readTime} {t(locale, 'industry.minRead')}</span>
          </div>
        </div>
      </section>

      {/* Article */}
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 md:py-16">
        <p className="text-gray-700 leading-relaxed text-base md:text-lg mb-6">{desc}</p>
        
        {/* Social Share Buttons */}
        <ShareButtons 
          label={t(locale, "industry.share")}
          url={`${SITE_URL}/${locale}/industry/${slug}/`}
          title={title}
          description={desc}
        />
        
        {article.sections.map(section => renderSection(section, locale))}

        {/* CTA */}
        <div className="mt-12 bg-primary-50 rounded-xl p-6 md:p-8 text-center">
          <p className="text-lg font-medium text-gray-900 mb-4">{ctaText}</p>
          <Link href={ctaHref} className="inline-block bg-primary-700 text-white px-8 py-3 rounded-lg font-semibold hover:bg-primary-800 transition-colors">
            {ctaBtn}
          </Link>
        </div>

        {/* Related Products */}
        {/* 2026-12-03 P3: Beira Corridor logistics —— 仅 en 且文章属于走廊集群时渲染，放在 Related Products 之前 */}
        {locale === 'en' && isCorridorArticle(article.slug) && (
          <div className="mt-8 bg-primary-50 rounded-xl p-6 border border-primary-100">
            <h3 className="text-lg font-semibold mb-3">Beira Corridor logistics</h3>
            <p className="text-gray-700 mb-3">
              This article covers the Zimbabwe / Beira corridor market. Port, transit and document guidance lives on one page:
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link href="/en/ports/beira/" className="px-4 py-2 bg-white rounded-lg text-sm text-primary-800 underline underline-offset-2 hover:text-primary-700 transition-colors">
                Beira Corridor: ports, transit and documents
              </Link>
              <Link href="/en/zimbabwe-fasteners-wholesale/" className="px-4 py-2 bg-white rounded-lg text-sm text-primary-800 underline underline-offset-2 hover:text-primary-700 transition-colors">
                Fastener wholesale for Zimbabwe
              </Link>
            </div>
          </div>
        )}
        {article.relatedProducts && article.relatedProducts.length > 0 && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-3">{t(locale, 'industry.relatedProducts')}</h3>
            <div className="flex gap-3 flex-wrap">
              {article.relatedProducts.map((p, i: number) => {
                const slug = typeof p === 'string' ? p : p.slug
                const label = typeof p === 'string' ? p : (p.title || p.slug)
                // 关联产品名优先取产品目录的十语名，避免西语/阿语页出现英文产品名
                const display = productNames[slug]?.[locale] || humanizeSlug(label)
                return (
                  <Link key={typeof p === 'string' ? p : `${slug}-${i}`} href={`/${locale}/products/${cleanSlug(slug)}/`} className="px-4 py-2 bg-gray-100 rounded-lg text-sm text-gray-700 hover:bg-primary-100 hover:text-primary-700 transition-colors">
                    {display}
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* Related Articles — hardcoded from article.relatedArticles */}
        {article.relatedArticles && article.relatedArticles.length > 0 && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold mb-3">{t(locale, 'industry.relatedArticles')}</h3>
            <div className="flex gap-3 flex-wrap">
              {article.relatedArticles.map((a, i: number) => {
                const slug = typeof a === 'string' ? a : a.slug
                // Try to resolve to actual title; fall back to humanized slug
                const linked = getArticleBySlug(slug)
                const display = linked
                  ? getArticleTitle(linked, locale)
                  : humanizeSlug(typeof a === 'string' ? a : (a.title || a.slug))
                const truncated = display.length > 60 ? display.substring(0, 60) + '…' : display
                return (
                  <Link key={`${slug}-${i}`} href={`/${locale}/industry/${cleanSlug(slug)}/`} className="px-4 py-2 bg-blue-50 rounded-lg text-sm text-blue-700 hover:bg-blue-100 transition-colors">
                    {truncated}
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* More in this Category — auto-recommendation fallback */}
        {(() => {
          const hardcodedSlugs = new Set(
            (article.relatedArticles || []).map((a) => typeof a === 'string' ? a : a.slug)
          )
          const moreInCat = getRelatedByCategory(article.category, article.slug, 4)
            .filter(a => !hardcodedSlugs.has(a.slug))
          if (moreInCat.length === 0) return null
          return (
            <div className="mt-8">
              <h3 className="text-lg font-semibold mb-3">
                {t(locale, 'industry.inThisCategory').replace('{category}', categoryLabel(article.category, locale))}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {moreInCat.map((a) => {
                  const aTitle = getArticleTitle(a, locale)
                  const truncated = aTitle.length > 70 ? aTitle.substring(0, 70) + '…' : aTitle
                  return (
                    <div
                      key={a.slug}
                      className="group block p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-colors"
                    >
                      <div className="text-sm text-primary-700 font-medium mb-1">{categoryLabel(a.category, locale)}</div>
                      {/* P2-4: 锚文本只含文章标题；类目名与日期留在锚外，避免提取成「类目名+标题+日期」粘连文本 */}
                      <Link
                        href={`/${locale}/industry/${cleanSlug(a.slug)}/`}
                        className="text-gray-900 font-medium group-hover:text-primary-700"
                      >
                        {truncated}
                      </Link>
                      <div className="text-xs text-gray-500 mt-1">{a.date}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()}
        {sources.length > 0 && (
          <section className="mt-10 border-t border-gray-200 pt-6" aria-labelledby="article-sources">
            <h2 id="article-sources" className="text-lg font-semibold mb-2">
              {pick(articleSources.heading, locale)}
            </h2>
            <p className="text-sm text-gray-600 mb-3">{pick(articleSources.note, locale)}</p>
            <ol className="space-y-1 text-sm">
              {sources.map((d) => (
                <li key={d.url} className="flex gap-2">
                  <span className="text-gray-600 shrink-0">{'·'}</span>
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="text-primary-700 hover:underline break-words"
                  >
                    {d.name}
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>

      {/* Schema */}
      {faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
    </div>
  )
}

// 2026-11-24 额度治理: 本页由 generateStaticParams 全量预生成, 显式声明纯静态,
// 让 CDN 直接返回预渲染结果, 不再每次请求都进 ISR 读缓存 (降低 ISR Reads / FoT / CPU).
export const dynamic = 'force-static'
export const revalidate = false
// 2026-11-25: content/ 已从函数包剔除(体积治理), 运行时不能再读磁盘 JSON。
// 未预生成的 slug 直接 404, 不再回源渲染。
export const dynamicParams = false

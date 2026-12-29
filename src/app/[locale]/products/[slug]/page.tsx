import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { type Locale, locales } from '@/i18n'
import { phrase } from '@/lib/productPhrases'
import { allProducts } from '@/lib/products'
import { productGeoCopy } from '@/lib/productGeoCopy'
import { productNames, productDescriptions, uiLabels, specLabels, pick } from '@/lib/productI18n'
import { clampDescription, composeTitle, ogLocaleOf } from '@/lib/seo'
import { getArticleBySlug, getArticleTitle } from '@/lib/articles'
import { productGuides, productExtraGuides } from '@/lib/productGuides'
import { siblingsOf, categoryOf } from '@/lib/productCategories'
import ProductBuyingNotes from '@/components/ProductBuyingNotes'
import QuoteForm from '@/components/QuoteForm'
import ResponsiveImg from '@/components/ResponsiveImg'
import { productAsideCopy, navLabels } from '@/lib/uiCopy'
import { specSheetFor, specSheetCopy } from '@/lib/specSheets'
import { googleCategory } from '@/lib/gCategory'

const SITE_URL = 'https://www.tradego-fasteners.com'

export function generateStaticParams() {
  return allProducts.map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale: localeParam, slug } = await params
  const locale = (localeParam as Locale) || 'en'
  const product = allProducts.find(p => p.slug === slug)
  if (!product) return { title: 'Product Not Found | TradeGo Fasteners', robots: { index: false } }

  const name = pick(productNames[slug], locale)
  const descSource = productDescriptions[slug]?.[locale] || productDescriptions[slug]?.en || ''
  // 2026-12-09 GEO：en 用千问产出的 H1 与 meta（含规格区间/标准/表面处理/采购场景），其他语种沿用原描述
  const geoSeo = locale === 'en' ? productGeoCopy[slug] : undefined
  const description = clampDescription(geoSeo?.meta || descSource)
  const titleSuffix: Record<string, string> = {
    en: 'Wholesale Supplier', zh: '批发供应商', es: 'Proveedor mayorista', fr: 'Fournisseur grossiste',
    pt: 'Fornecedor atacadista', ar: 'مورّد بالجملة', ru: 'Оптовый поставщик', ja: '卸売サプライヤー',
    de: 'Großhandelslieferant', hi: 'थोक आपूर्तिकर्ता',
  }
  const suffix = titleSuffix[locale] || titleSuffix.en
  // 2026-11-26 P2-6/P2-11: 去掉品牌尾缀以把标题压到 ≤60 字符；保留产品名（规格词）与语种限定词
  // 2026-12-09 GEO: en 用 H1（含核心名词 + 标准）+ 短品牌尾缀
  // 2026-12-11：改成按显示宽度拼标题。中文产品名短（"六角螺栓 — 批发供应商" 只有 20 宽，
  // 浪费一半 SERP 展示位，体检里 79 个中文产品页被判 title-short），阿语/葡语又常拼到 70+ 被截。
  // composeTitle 会按宽度决定保留限定词还是放弃、太短时补一个本地化补位词。
  const filler: Record<string, string> = {
    en: 'B2B Export Supply', zh: '出口批发供应', es: 'Suministro B2B', fr: 'Fourniture B2B',
    pt: 'Fornecimento B2B', ar: 'توريد جملة B2B', ru: 'Оптовые поставки', ja: 'B2B 輸出供給',
    de: 'B2B-Großhandel', hi: 'B2B थोक आपूर्ति',
  }
  const title = geoSeo?.h1
    ? composeTitle({ core: geoSeo.h1, brand: 'TradeGo', filler: filler[locale] })
    : composeTitle({ core: name, qualifier: suffix, brand: 'TradeGo', filler: filler[locale], maxW: 55 })
  const canonical = `${SITE_URL}/${locale}/products/${slug}/`

  return {
    title,
    description,
    // 2026-11-26: 不再输出 meta keywords（Google 忽略，属噪音）
    alternates: {
      canonical,
      languages: Object.fromEntries([
        ['x-default', `${SITE_URL}/en/products/${slug}/`],
        ...locales.map(l => [l, `${SITE_URL}/${l}/products/${slug}/`]),
      ]),
    },
    openGraph: {
      title,
      description,
      locale: ogLocaleOf(locale),
      url: canonical,
      type: 'website',
      images: [{ url: `${SITE_URL}${product.image}`, width: 1200, height: 900, alt: name }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [`${SITE_URL}${product.image}`] },
  }
}

export default async function ProductDetailPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: localeParam, slug } = await params
  const locale = (localeParam as Locale) || 'en'
  const product = allProducts.find(p => p.slug === slug)
  // 未知产品 slug 返回真 404
  if (!product) notFound()

  const name = pick(productNames[slug], locale)
  const desc = productDescriptions[slug]?.[locale] || productDescriptions[slug]?.en || ''
  // 2026-12-09 GEO 内容层：answer-first 摘要 + 选型对比 + 不适用工况（仅 en 有文案）
  const geo = productGeoCopy[slug]
  const geoFaq = locale === 'en' && geo ? geo.faqs : []
  const label = (key: string) => pick(uiLabels[key], locale)
  const sheet = specSheetFor(slug)
  const sheetCopy = specSheetCopy[locale] || specSheetCopy.en
  const sidebarNote = {
    en: 'FOB Qingdao / Tianjin. Sample orders and mixed containers accepted.',
    zh: 'FOB 青岛 / 天津。接受样品单与混柜装载。',
    es: 'FOB Qingdao / Tianjin. Se aceptan pedidos de muestra y contenedores mixtos.',
    fr: 'FOB Qingdao / Tianjin. Commandes d’échantillons et conteneurs mixtes acceptés.',
    pt: 'FOB Qingdao / Tianjin. Aceitamos pedidos de amostra e contêineres mistos.',
    ar: 'FOB تشينغداو / تيانجين. نقبل طلبات العينات والحاويات المختلطة.',
    ru: 'FOB Циндао / Тяньцзинь. Принимаем пробные заказы и сборные контейнеры.',
    ja: 'FOB 青島 / 天津。サンプル注文・混載コンテナも承ります。',
    de: 'FOB Qingdao / Tianjin. Musterbestellungen und Mischcontainer möglich.',
    hi: 'FOB क्विंगदाओ / तियानजिन। नमूना ऑर्डर और मिश्रित कंटेनर स्वीकार्य।',
  }
  const specLabelText = (key: string) => pick(specLabels[key], locale)

  // 同族推荐：同分类优先，取 6 个；并给出去往所属品类分区的锚点
  const related = siblingsOf(slug, 6)
    .map(s => allProducts.find(p => p.slug === s))
    .filter((p): p is (typeof allProducts)[number] => Boolean(p))
  const category = categoryOf(slug)
  const specs = Object.entries(product.specs).filter(([, value]) => value?.trim())
  // P0-3: MOQ 严格取自 products.ts 唯一事实源，缺失时不编造兜底值（避免与 FAQ 口径冲突）
  const moq = product.specs.minOrder || null

  // 2026-12-03 P1: "Where this ships" 反向内链目标 —— 仅 en 渲染，按分类分桶，数据来自本页已有 category/slug
  // 注：任务书原文给的 roofing/IBR/drywall 分桶第三个目的地是 /en/markets/malawi/，
  // 但站内从未生成过该市场页（markets.ts 无 malawi 条目），会制造新 404，这里改用真实存在的
  // /en/markets/mozambique/（同属贝拉走廊辐射国家）。津巴布韦统一链到真实的独立页
  // /en/zimbabwe-fasteners-wholesale/，而非会被 EXCLUDED 挡掉返回 404 的 /en/markets/zimbabwe/。
  const shipsMarkets: { href: string; label: string }[] = locale !== 'en' ? [] : (() => {
    const isRoofingNailScrew = category?.key === 'nails' || ['drywall-screws', 'roofing-screws', 'self-drilling-screws'].includes(slug)
    const isBoltNutAnchor = category?.key === 'bolts' || category?.key === 'nuts' || category?.key === 'anchors'
    if (isRoofingNailScrew) {
      return [
        { href: '/en/zimbabwe-fasteners-wholesale/', label: 'Fastener wholesale for Zimbabwe' },
        { href: '/en/markets/zambia/', label: 'Fastener wholesale for Zambia mining' },
        { href: '/en/markets/mozambique/', label: 'Fastener wholesale for Mozambique' },
      ]
    }
    if (isBoltNutAnchor) {
      return [
        { href: '/en/zimbabwe-fasteners-wholesale/', label: 'Fastener wholesale for Zimbabwe' },
        { href: '/en/markets/zambia/', label: 'Fastener wholesale for Zambia mining' },
      ]
    }
    return [
      { href: '/en/zimbabwe-fasteners-wholesale/', label: 'Fastener wholesale for Zimbabwe' },
      { href: '/en/markets/south-africa/', label: 'Fastener wholesale for South Africa' },
    ]
  })()
  // 2026-12-03: 同品类兄弟产品的攻略文章也一起链出来（原来只链 1 篇，产品页几乎无出站语义关联）。
  // 数据源复用 productGuides，不新增维护成本；按品类兄弟顺序取，去重后最多 4 篇。
  // P1-4: 优先使用本产品主指南 + 高相关固定指南（2–3 篇），不足再用同品类兄弟指南补齐，去重后最多 4 篇。
  const relatedGuides = Array.from(new Set([
    ...(productGuides[slug] ? [productGuides[slug]] : []),
    ...(productExtraGuides[slug] || []),
    ...siblingsOf(slug, 8).map(s => productGuides[s]).filter((g): g is string => Boolean(g)),
  ])).map(g => {
    const a = getArticleBySlug(g)
    return a ? { slug: g, title: getArticleTitle(a, locale) } : null
  }).filter((g): g is { slug: string, title: string } => Boolean(g)).slice(0, 4)
  const canonical = `${SITE_URL}/${locale}/products/${slug}/`
  const inLanguage = locale === 'zh' ? 'zh-CN' : locale
  // 2026-11-29: 主图 alt 由“只有品名”改为“品名 + 规格 + 材质 + 标准”，机器读图与无障碍都能拿到硬信息
  const imageAlt = [name, product.specs.size, product.specs.material, product.specs.standard]
    .filter(Boolean)
    .join(' — ')

  // 与可见规格表共用同一组非空参数。
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description: desc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    image: [`${SITE_URL}${product.image}`],
    url: canonical,
    sku: `TRADEGO-${slug.toUpperCase()}`,
    mpn: slug.toUpperCase(),
    brand: { '@type': 'Brand', name: 'TradeGo' },
    manufacturer: { '@type': 'Organization', name: 'TradeGo Fasteners', url: `${SITE_URL}/${locale}/` },
    category: googleCategory(slug),
    material: product.specs.material,
    inLanguage,
    additionalProperty: specs
      .filter(([key]) => key !== 'material')
      .map(([key, value]) => ({
        '@type': 'PropertyValue',
        name: key === 'minOrder' ? 'minimumOrderQuantity' : key,
        value,
      })),
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    inLanguage,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: pick(navLabels.home, locale), item: `${SITE_URL}/${locale}/` },
      { '@type': 'ListItem', position: 2, name: pick(navLabels.products, locale), item: `${SITE_URL}/${locale}/products/` },
      { '@type': 'ListItem', position: 3, name, item: canonical },
    ],
  }

  const showFaq = locale === 'en' || locale === 'zh'
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage,
    mainEntity: [...product.faq, ...geoFaq.map(f => `${f.q} ${f.a}`)].map(q => {
      const idx = q.indexOf('? ')
      const question = idx > 0 ? q.slice(0, idx + 1) : q
      const answer = idx > 0 ? q.slice(idx + 2) : ''
      return { '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer || question } }
    }),
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      {showFaq && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />}

      {/* 面包屑 */}
      <nav aria-label="Breadcrumb" className="bg-white border-b border-gray-100">
        <div className="container mx-auto px-4 sm:px-6 py-3 text-sm text-gray-500 flex flex-wrap items-center gap-1">
          <Link href={`/${locale}/`} className="text-gray-600 hover:text-primary-700">{pick(navLabels.home, locale)}</Link>
          <span>/</span>
          <Link href={`/${locale}/products/`} className="text-gray-600 hover:text-primary-700">{pick(navLabels.products, locale)}</Link>
          <span>/</span>
          <span className="text-gray-800 font-medium">{name}</span>
        </div>
      </nav>

      {/* 头部 */}
      <section className="bg-gradient-to-br from-primary-800 to-primary-900 text-white py-10 md:py-14">
        <div className="container mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{locale === 'en' && geo?.h1 ? geo.h1 : name}</h1>
            <p className="text-primary-100 leading-relaxed mb-6">{desc}</p>
            {locale === 'en' && geo && (
              <div className="bg-white/10 border border-white/20 rounded-lg p-4 mb-6 text-sm space-y-1.5">
                <p><span className="font-semibold text-white">In one line:</span> <span className="text-primary-100">{geo.summary}</span></p>
                <p><span className="font-semibold text-white">Compare with:</span> <span className="text-primary-100">{geo.contrast}</span></p>
                <p><span className="font-semibold text-white">Not suitable for:</span> <span className="text-primary-100">{geo.notSuitable}</span></p>
              </div>
            )}
            {moq && (
              <p className="inline-block bg-white/15 rounded-lg px-3 py-2 mb-6 text-sm">
                {label('moq')}: <strong className="text-white">{moq}</strong>
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <a
                href="#quote"
                className="inline-flex items-center rounded-lg bg-white text-primary-800 font-semibold px-5 py-3 hover:bg-primary-50 transition"
              >
                {label('quote')}
              </a>
              <Link
                href={`/${locale}/products/`}
                className="inline-flex items-center rounded-lg border border-white/40 px-5 py-3 hover:bg-white/10 transition"
              >
                {label('allProducts')}
              </Link>
            </div>
          </div>
          <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-white/10">
            <Image
              src={product.image}
              alt={imageAlt}
              width={800}
              height={600}
              sizes="(max-width: 768px) 100vw, 50vw"
              className="w-full h-full object-cover"
              priority
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 sm:px-6 py-10 grid lg:grid-cols-3 gap-10">
        <div className="min-w-0 lg:col-span-2 space-y-10">
          {/* 规格 */}
          <section
            dir={locale === 'ar' ? 'rtl' : undefined}
            className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 sm:p-6"
          >
            <h2 id="specifications" className="text-xl font-bold text-gray-900 mb-4">{label('specifications')}</h2>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table
                aria-labelledby="specifications"
                className="w-full table-fixed text-sm [overflow-wrap:anywhere] [&_th]:hyphens-auto [&_th]:text-start"
              >
                <thead className="bg-primary-50 text-primary-900">
                  <tr>
                    <th scope="col" className="w-[43%] sm:w-1/3 px-2 sm:px-4 py-3 font-semibold">{label('specification')}</th>
                    <th scope="col" className="px-2 sm:px-4 py-3 font-semibold">{label('value')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 border-t border-gray-200">
                  {specs.map(([key, value]) => (
                    <tr key={key} className="align-top even:bg-gray-50">
                      <th scope="row" className="px-2 sm:px-4 py-3 font-medium text-gray-700">
                        {specLabelText(key) || key}
                      </th>
                      <td className="px-2 sm:px-4 py-3 text-gray-900">
                        <bdi dir="ltr">{value}</bdi>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 特点 */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">{label('features')}</h2>
            <ul className="grid sm:grid-cols-2 gap-2">
              {product.features.map(f => (
                <li key={f} className="flex items-start gap-2 text-gray-700">
                  <span className="mt-1 text-primary-700">✓</span>
                  <span>{phrase(f, locale)}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 应用 */}
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">{label('applications')}</h2>
            <div className="flex flex-wrap gap-2">
              {product.applications.map(a => (
                <span key={a} className="rounded-full bg-primary-50 text-primary-800 text-sm px-3 py-1">{phrase(a, locale)}</span>
              ))}
            </div>
          </section>

          {/* FAQ（英文原文内容，仅在 en/zh 站展示，避免非英语页面混入英文） */}
          {showFaq && <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">{label('faq')}</h2>
            <div className="divide-y divide-gray-100">
              {product.faq.map(q => {
                const idx = q.indexOf('? ')
                const question = idx > 0 ? q.slice(0, idx + 1) : q
                const answer = idx > 0 ? q.slice(idx + 2) : ''
                return (
                  <details key={q} className="py-3 group">
                    <summary className="cursor-pointer font-medium text-gray-900 marker:content-none">
                      {question}
                    </summary>
                    {answer && <p className="mt-2 text-gray-600 leading-relaxed">{answer}</p>}
                  </details>
                )
              })}
              {geoFaq.map(f => (
                <details key={`geo-${f.q}`} className="py-3 group">
                  <summary className="cursor-pointer font-medium text-gray-900 marker:content-none">
                    {f.q}
                  </summary>
                  <p className="mt-2 text-gray-600 leading-relaxed">{f.a}</p>
                </details>
              ))}
            </div>
          </section>}

          {relatedGuides.length > 0 && (
            <section className="bg-primary-50 rounded-xl p-6 border border-primary-100">
              <h2 className="text-lg font-bold text-primary-900 mb-3">{label('guide')}</h2>
              <ul className="space-y-2">
                {relatedGuides.map(g => (
                  <li key={g.slug}>
                    <Link href={`/${locale}/industry/${g.slug}/`} className="text-primary-800 underline underline-offset-2">
                      {g.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 采购决策深化：标准、材质、包装装载、质检、单证、报价要素 */}
          <ProductBuyingNotes specs={product.specs} locale={locale} />

          {/* 出站到自有规格页（GitHub Pages）：给 AI 一条从产品页走到带完整 NAP 的规格页的路径 */}
          {sheet && (
            <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-2">{sheetCopy.heading}</h2>
              <p className="text-sm text-gray-600 mb-3">{sheetCopy.note}</p>
              <a
                href={sheet.href}
                className="text-primary-800 underline underline-offset-2"
                rel="noopener"
                target="_blank"
              >
                {sheet.title}
              </a>
            </section>
          )}
        </div>

        {/* 侧栏 */}
        <aside className="space-y-6">
          <div id="quote" className="scroll-mt-24">
            <p className="text-sm text-gray-600 mb-3">{pick(sidebarNote, locale)}</p>
            <QuoteForm slug={slug} locale={locale} />
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-3">{label('related')}</h2>
            <ul className="space-y-3">
              {related.map(r => (
                <li key={r.slug} className="flex items-center gap-3">
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                    <ResponsiveImg src={r.image} alt="" width={56} height={56} sizes="56px" group="thumb" className="w-full h-full object-cover" />
                  </div>
                  <Link
                    href={`/${locale}/products/${r.slug}/`}
                    className="text-sm font-medium text-gray-800 hover:text-primary-700"
                  >
                    {pick(productNames[r.slug], locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {category && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-3">{pick(productAsideCopy.category, locale)}</h2>
              <Link
                href={`/${locale}/#cat-${category.key}`}
                className="inline-flex items-center gap-2 rounded-lg border border-primary-200 bg-primary-50 text-primary-800 text-sm font-medium px-3 py-2 hover:bg-primary-100 transition"
              >
                {category.label[locale] || category.label.en}
                <span className="text-primary-500">→</span>
              </Link>
              <p className="text-xs text-gray-500 mt-3">
                {pick(productAsideCopy.hint, locale)}
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* 2026-12-03 P1: Where this ships —— 产品页反向内链到市场页/贝拉港页，仅 en 渲染 */}
      {locale === 'en' && (
        <div className="container mx-auto px-4 sm:px-6 pb-10">
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-3">Where this ships</h2>
            <ul className="flex flex-wrap gap-3 text-sm">
              <li>
                <Link href="/en/ports/beira/" className="text-primary-800 underline underline-offset-2">
                  Beira Corridor transit times
                </Link>
              </li>
              {shipsMarkets.map(m => (
                <li key={m.href}>
                  <Link href={m.href} className="text-primary-800 underline underline-offset-2">
                    {m.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}

// 2026-11-24 额度治理: 本页由 generateStaticParams 全量预生成, 显式声明纯静态,
// 让 CDN 直接返回预渲染结果, 不再每次请求都进 ISR 读缓存 (降低 ISR Reads / FoT / CPU).
export const dynamic = 'force-static'
export const revalidate = false
// 2026-11-25: content/ 已从函数包剔除(体积治理), 运行时不能再读磁盘 JSON。
export const dynamicParams = false

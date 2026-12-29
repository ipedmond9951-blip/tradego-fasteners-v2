import { exportCopy } from '@/lib/exportCopy'
import type { Metadata } from 'next'
import { OG_IMAGE } from '@/lib/og'
import { clampDescription, visWidth, ogLocaleOf } from '@/lib/seo'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { type Locale, locales } from '@/i18n'
import { allProducts } from '@/lib/products'
import { productNames, pick } from '@/lib/productI18n'
import { markets, getMarket } from '@/lib/markets'
import { marketText } from '@/lib/marketText'

const SITE_URL = 'https://www.tradego-fasteners.com'

// 地域页 SEO 标题与描述：十语种原生模板，{c} 为目的国本地国名
const marketTitles: Record<string, string> = {
  en: 'Fastener Wholesale for {c} | Bolts, Nails, Anchors | TradeGo',
  zh: '出口{c}的紧固件批发｜螺栓螺母屋面钉 | TradeGo',
  es: 'Mayorista de fijaciones para {c} | Pernos, tornillos, anclajes | TradeGo',
  fr: 'Grossiste en visserie pour {c} | Boulons, vis, ancrages | TradeGo',
  pt: 'Atacado de fixadores para {c} | Parafusos, pregos, chumbadores | TradeGo',
  ar: 'بيع بالجملة لمواد التثبيت إلى {c} | براغي ومسامير ومراسي | TradeGo',
  ru: 'Крепёж оптом — {c} | Болты, саморезы, анкеры | TradeGo',
  ja: '{c}向けファスナー卸売 | ボルト・ビス・アンカー | TradeGo',
  de: 'Verbindungselemente Großhandel für {c} | Schrauben, Bolzen, Anker | TradeGo',
  hi: '{c} के लिए फ़ासनर थोक | बोल्ट, स्क्रू, एंकर | TradeGo',
}

// 2026-12-11：长模板在阿语/葡语会拼到 68–75 宽被 SERP 截断（体检 title-long 49 条），
// 这里备一套"国名 + 品类 + 品牌"的短版，按显示宽度自动降级。
const marketTitlesShort: Record<string, string> = {
  en: 'Fastener Wholesale for {c} | TradeGo',
  zh: '出口{c}紧固件批发 | TradeGo',
  es: 'Fijaciones al por mayor para {c} | TradeGo',
  fr: 'Visserie en gros pour {c} | TradeGo',
  pt: 'Fixadores por atacado para {c} | TradeGo',
  ar: 'مواد تثبيت بالجملة إلى {c} | TradeGo',
  ru: 'Крепёж оптом — {c} | TradeGo',
  ja: '{c}向けファスナー卸 | TradeGo',
  de: 'Verbindungselemente Großhandel {c} | TradeGo',
  hi: '{c} के लिए फ़ासनर थोक | TradeGo',
}


// 津巴布韦已有独立落地页（/zimbabwe-fasteners-wholesale），此处不重复生成，避免自我竞争
const EXCLUDED = ['zimbabwe']
const generated = markets.filter(m => !EXCLUDED.includes(m.slug))

export function generateStaticParams() {
  return locales.flatMap(locale => generated.map(m => ({ locale, market: m.slug })))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; market: string }> }): Promise<Metadata> {
  const { locale: lp, market } = await params
  const locale = (lp as Locale) || 'en'
  const m = getMarket(market)
  if (!m || EXCLUDED.includes(market)) return { title: 'Market Not Found | TradeGo Fasteners', robots: { index: false } }

  const country = m.name[locale] || m.name.en
  // 按显示宽度选长版/短版：超 60 宽就降级，避免 SERP 截断掉品牌名
  const rawTitle = (marketTitles[locale] || marketTitles.en).replace('{c}', country)
  const title = visWidth(rawTitle) > 60
    ? (marketTitlesShort[locale] || marketTitlesShort.en).replace('{c}', country)
    : rawTitle
  const description = clampDescription(country + ' — ' + exportCopy[locale].manufacturing)
  const canonical = `${SITE_URL}/${locale}/markets/${market}/`

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: Object.fromEntries([
        ['x-default', `${SITE_URL}/en/markets/${market}/`],
        ...locales.map(l => [l, `${SITE_URL}/${l}/markets/${market}/`]),
      ]),
    },
    openGraph: { title, description, locale: ogLocaleOf(locale), url: canonical, type: 'website',
      // 2026-12-11：页面级 openGraph 浅覆盖会丢掉 layout 的 images，统一从这里补
      images: [OG_IMAGE],
    },
  }
}

type Copy = {
  home: string; markets: string; portsLabel: string; docsLabel: string; linesLabel: string
  faqLabel: string; cta: string; allMarkets: string; h1: string; seeAll: string
}

const copy: Record<string, Copy> = {
  en: {
    home: 'Home', markets: 'Markets',
    portsLabel: 'Ports and routing', docsLabel: 'Documents and clearance', linesLabel: 'What sells in this market',
    faqLabel: 'FAQ', cta: 'Request a quote', allMarkets: 'All markets',
    h1: 'Fasteners for {c}', seeAll: 'See all {n} product lines',
  },
  zh: {
    home: '首页', markets: '市场',
    portsLabel: '港口与航线', docsLabel: '单证与清关', linesLabel: '这个市场主要买什么',
    faqLabel: '常见问题', cta: '索取报价', allMarkets: '全部市场',
    h1: '{c}紧固件批发供应', seeAll: '查看全部 {n} 个品类',
  },
  es: {
    home: 'Inicio', markets: 'Mercados',
    portsLabel: 'Puertos y rutas', docsLabel: 'Documentos y despacho', linesLabel: 'Qué se vende en este mercado',
    faqLabel: 'Preguntas frecuentes', cta: 'Solicitar cotización', allMarkets: 'Todos los mercados',
    h1: 'Fijaciones para {c}', seeAll: 'Ver las {n} líneas de producto',
  },
  fr: {
    home: 'Accueil', markets: 'Marchés',
    portsLabel: 'Ports et itinéraires', docsLabel: 'Documents et dédouanement', linesLabel: 'Ce qui se vend sur ce marché',
    faqLabel: 'Questions fréquentes', cta: 'Demander un devis', allMarkets: 'Tous les marchés',
    h1: 'Visserie et fixations pour {c}', seeAll: 'Voir les {n} gammes',
  },
  pt: {
    home: 'Início', markets: 'Mercados',
    portsLabel: 'Portos e rotas', docsLabel: 'Documentos e desembaraço', linesLabel: 'O que vende neste mercado',
    faqLabel: 'Perguntas frequentes', cta: 'Pedir cotação', allMarkets: 'Todos os mercados',
    h1: 'Fixadores para {c}', seeAll: 'Ver as {n} linhas de produto',
  },
  ar: {
    home: 'الرئيسية', markets: 'الأسواق',
    portsLabel: 'الموانئ والمسارات', docsLabel: 'المستندات والتخليص', linesLabel: 'ما يُطلب في هذا السوق',
    faqLabel: 'الأسئلة الشائعة', cta: 'طلب عرض سعر', allMarkets: 'كل الأسواق',
    h1: 'مسامير ومواد تثبيت إلى {c}', seeAll: 'عرض {n} خط إنتاج',
  },
  ru: {
    home: 'Главная', markets: 'Рынки',
    portsLabel: 'Порты и маршруты', docsLabel: 'Документы и растаможка', linesLabel: 'Что покупают на этом рынке',
    faqLabel: 'Вопросы', cta: 'Запросить цену', allMarkets: 'Все рынки',
    h1: 'Крепёж — {c}', seeAll: 'Все {n} позиций',
  },
  ja: {
    home: 'ホーム', markets: '市場',
    portsLabel: '港と輸送ルート', docsLabel: '書類と通関', linesLabel: 'この市場で売れる品目',
    faqLabel: 'よくある質問', cta: '見積依頼', allMarkets: 'すべての市場',
    h1: '{c}向けファスナー卸', seeAll: '全{n}品目を見る',
  },
  de: {
    home: 'Start', markets: 'Märkte',
    portsLabel: 'Häfen und Routen', docsLabel: 'Dokumente und Zoll', linesLabel: 'Was sich in diesem Markt verkauft',
    faqLabel: 'Häufige Fragen', cta: 'Angebot anfordern', allMarkets: 'Alle Märkte',
    h1: 'Verbindungselemente für {c}', seeAll: 'Alle {n} Produktlinien',
  },
  hi: {
    home: 'होम', markets: 'बाज़ार',
    portsLabel: 'बंदरगाह और मार्ग', docsLabel: 'दस्तावेज़ और क्लीयरेंस', linesLabel: 'इस बाज़ार में क्या बिकता है',
    faqLabel: 'सामान्य प्रश्न', cta: 'कोटेशन मांगें', allMarkets: 'सभी बाज़ार',
    h1: '{c} के लिए फ़ासनर', seeAll: 'सभी {n} उत्पाद लाइन देखें',
  },
}

export default async function MarketPage({ params }: { params: Promise<{ locale: string; market: string }> }) {
  const { locale: lp, market } = await params
  const locale = (lp as Locale) || 'en'
  const c = copy[locale] || copy.en
  const m = getMarket(market)
  if (!m || EXCLUDED.includes(market)) notFound()

  const country = m.name[locale] || m.name.en
  const items = m.topSlugs.map(s => allProducts.find(p => p.slug === s)).filter((p): p is (typeof allProducts)[number] => Boolean(p))
  const text = marketText(m.slug, locale)!
  const hero = text.hero
  const ports = text.ports
  const docs = text.docs
  const lines = text.lines
  const faqs = text.faq

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    inLanguage: locale === 'zh' ? 'zh-CN' : locale,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: c.home, item: `https://www.tradego-fasteners.com/${locale}/` },
      { '@type': 'ListItem', position: 2, name: c.markets, item: `https://www.tradego-fasteners.com/${locale}/markets/` },
      { '@type': 'ListItem', position: 3, name: country, item: `https://www.tradego-fasteners.com/${locale}/markets/${m.slug}/` },
    ],
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      <nav aria-label="Breadcrumb" className="bg-white border-b border-gray-100">
        <div className="container mx-auto px-4 sm:px-6 py-3 text-sm text-gray-500 flex flex-wrap items-center gap-1">
          <Link href={`/${locale}/`} className="hover:text-primary-700">{c.home}</Link>
          <span>/</span>
          <Link href={`/${locale}/markets/`} className="hover:text-primary-700">{c.markets}</Link>
          <span>/</span>
          <span className="text-gray-800 font-medium">{country}</span>
        </div>
      </nav>

      <section className="bg-gradient-to-br from-primary-800 to-primary-900 text-white py-10 md:py-14">
        <div className="container mx-auto px-4 sm:px-6">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">
            {c.h1.replace('{c}', country)}
          </h1>
          <p className="text-primary-100 max-w-3xl leading-relaxed mb-3">{hero}</p>
          <p className="text-primary-200 text-sm mb-6">{exportCopy[locale].manufacturing}</p>
          {/* 2026-12-03 P2: 可摘取三件套 —— 仅 en；与上方 hero 段落错开信息，不复述 hero。
              品类名取 productI18n，路由句取本市场 ports 字段，不新造数字 */}
          {locale === 'en' && (
            <div className="bg-white/10 border border-white/20 rounded-lg p-4 mb-6 max-w-3xl text-sm space-y-1.5">
              <p><span className="font-semibold text-white">In one line:</span> <span className="text-primary-100">Wholesale fasteners for {country} — {items.slice(0, 3).map(p => pick(productNames[p.slug], locale)).join(', ')} and more.</span></p>
              <p><span className="font-semibold text-white">Routing:</span> <span className="text-primary-100">{ports}</span></p>
              <p><span className="font-semibold text-white">Bottom line:</span> <span className="text-primary-100">Tell us the product and tonnage for {country}; we quote FOB plus the port in writing.</span></p>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Link href={`/${locale}/contact/`} className="inline-flex items-center rounded-lg bg-white text-primary-800 font-semibold px-5 py-3 hover:bg-primary-50 transition">{c.cta}</Link>
            <Link href={`/${locale}/products/`} className="inline-flex items-center rounded-lg border border-white/40 px-5 py-3 hover:bg-white/10 transition">
              {c.seeAll.replace('{n}', String(allProducts.length))}
            </Link>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="grid md:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">{c.portsLabel}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{ports}</p>
          </section>
          <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-2">{c.docsLabel}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{docs}</p>
            {market === 'nigeria' && <p className="mt-2 text-sm">{exportCopy[locale].nigeria}</p>}
            {market === 'kenya' && <p className="mt-2 text-sm">{exportCopy[locale].eastAfrica}</p>}
            <p className="mt-2 text-sm">{exportCopy[locale].inspection} {exportCopy[locale].mill}</p>
            <p className="mt-2 text-sm">{exportCopy[locale].packing}</p>
          </section>
        </div>

        {/* 2026-12-03: 港口页入口。贝拉走廊是津巴布韦/赞比亚/马拉维/莫桑比克的主轴，目标页为英文独占 */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Port and corridor guide</h2>
          <p className="text-sm text-gray-700 leading-relaxed mb-3">
            Sea leg, border posts, documents and container loading for Beira-routed cargo:
          </p>
          <Link href="/en/ports/beira/" className="text-primary-700 underline text-sm font-medium">
            Beira Corridor transit times (English)
          </Link>
        </section>

        <section>
          <h2 className="text-xl font-bold text-gray-900 mb-2">{c.linesLabel}</h2>
          <p className="text-sm text-gray-600 mb-5 max-w-3xl">{lines}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {items.map(p => {
              const name = pick(productNames[p.slug], locale)
              return (
                <Link key={p.slug} href={`/${locale}/products/${p.slug}/`} className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition">
                  <div className="relative h-28 bg-gray-100">
                    <Image src={p.image} alt={name} width={400} height={300} sizes="(max-width:768px) 50vw, 16vw" className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div className="p-3">
                    <h3 className="text-xs md:text-sm font-semibold text-primary-900 group-hover:text-primary-700 line-clamp-2">{name}</h3>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">{c.faqLabel}</h2>
          <div className="divide-y divide-gray-100">
            {faqs.map(([q, a]) => (
              <details key={q} className="py-3">
                <summary className="cursor-pointer font-medium text-gray-900">{q}</summary>
                <p className="mt-2 text-gray-600 leading-relaxed text-sm md:text-[15px]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section>
          <Link href={`/${locale}/markets/`} className="text-sm font-medium text-primary-700 hover:underline">← {c.allMarkets}</Link>
        </section>
      </div>
    </div>
  )
}

// 2026-11-24 额度治理: 本页由 generateStaticParams 全量预生成, 显式声明纯静态,
// 让 CDN 直接返回预渲染结果, 不再每次请求都进 ISR 读缓存 (降低 ISR Reads / FoT / CPU).
export const dynamic = 'force-static'
export const revalidate = false
// 2026-11-25: content/ 已从函数包剔除(体积治理), 运行时不能再读磁盘 JSON。
export const dynamicParams = false

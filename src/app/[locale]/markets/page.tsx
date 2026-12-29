import { exportCopy } from '@/lib/exportCopy'
import type { Metadata } from 'next'
import Link from 'next/link'
import { type Locale, locales, t } from '@/i18n'
import { markets } from '@/lib/markets'
import { marketText } from '@/lib/marketText'
import { zimbabweHero } from '@/lib/marketsI18n'
import { clampDescription } from '@/lib/seo'

const SITE_URL = 'https://www.tradego-fasteners.com'

// 2026-12-11：原来标题里塞了三个国名，十语种普遍到 62–75 宽被 SERP 截断
// （体检 title-long 里 /markets 占 8 条）。改成"品类 + 区域"，国名留给描述和正文。
const mkTitles: Record<string, string> = {
  en: 'Export Markets & Routes to Southern Africa | TradeGo',
  zh: '非洲南部出口市场与物流路线 | TradeGo',
  es: 'Mercados de exportación al sur de África | TradeGo',
  fr: "Marchés d'exportation en Afrique australe | TradeGo",
  pt: 'Mercados de exportação na África Austral | TradeGo',
  ar: 'أسواق التصدير والمسارات إلى الجنوب الأفريقي | TradeGo',
  ru: 'Экспортные рынки Южной Африки — маршруты | TradeGo',
  ja: '南部アフリカ輸出市場と輸送ルート | TradeGo',
  de: 'Exportmärkte im südlichen Afrika | TradeGo',
  hi: 'दक्षिणी अफ़्रीका निर्यात बाज़ार और मार्ग | TradeGo',
}

const mkDescs: Record<string, string> = {
  en: 'Ports, clearance documents and the fastener lines that sell in each market: Zimbabwe, South Africa, Zambia, Mozambique, Botswana, Kenya and Nigeria.',
  zh: '按目的国看港口、清关单证与热销紧固件品类：津巴布韦、南非、赞比亚、莫桑比克、博茨瓦纳、肯尼亚、尼日利亚。',
  es: 'Puertos, documentos de despacho y las líneas de fijaciones que se venden en cada mercado: Zimbabue, Sudáfrica, Zambia, Mozambique, Botsuana, Kenia y Nigeria.',
  fr: "Ports, documents de dédouanement et gammes de visserie qui se vendent sur chaque marché : Zimbabwe, Afrique du Sud, Zambie, Mozambique, Botswana, Kenya et Nigeria.",
  pt: 'Portos, documentos de desembaraço e as linhas de fixadores que vendem em cada mercado: Zimbábue, África do Sul, Zâmbia, Moçambique, Botsuana, Quênia e Nigéria.',
  ar: 'الموانئ ومستندات التخليص وخطوط مواد التثبيت التي تُطلب في كل سوق: زيمبابوي وجنوب أفريقيا وزامبيا وموزمبيق وبوتسوانا وكينيا ونيجيريا.',
  ru: 'Порты, документы для таможни и позиции крепежа, которые продаются на каждом рынке: Зимбабве, ЮАР, Замбия, Мозамбик, Ботсвана, Кения и Нигерия.',
  ja: '各国の港・通関書類・実際に売れるファスナー品目：ジンバブエ、南アフリカ、ザンビア、モザンビーク、ボツワナ、ケニア、ナイジェリア。',
  de: 'Häfen, Zolldokumente und die Verbindungselemente, die sich in jedem Markt verkaufen: Simbabwe, Südafrika, Sambia, Mosambik, Botswana, Kenia und Nigeria.',
  hi: 'प्रत्येक बाज़ार के बंदरगाह, क्लीयरेंस दस्तावेज़ और बिकने वाली फ़ासनर लाइनें: ज़िम्बाब्वे, दक्षिण अफ़्रीका, ज़ाम्बिया, मोज़ाम्बिक, बोत्सवाना, केन्या और नाइजीरिया।',
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: lp } = await params
  const locale = (lp as Locale) || 'en'
  const title = mkTitles[locale] || mkTitles.en
  const description = clampDescription(mkDescs[locale] || mkDescs.en)
  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/markets/`,
      languages: Object.fromEntries([
        ['x-default', `${SITE_URL}/en/markets/`],
        ...locales.map(l => [l, `${SITE_URL}/${l}/markets/`]),
      ]),
    },
  }
}

const mkCopy = {
  en: {
    h1: 'Export markets and routes',
    intro: 'Each market page sets out the port and inland leg, the documents needed, the local standards buyers ask for, and the lines that actually move. Pick the country first, then the goods.',
    cta: 'Ports and documents →',
  },
  zh: {
    h1: '出口市场与物流',
    intro: '每个市场页写清港口与内陆段、清关单证、当地常用标准，以及这个市场真正下单的品类。先选国家，再看货。',
    cta: '查看港口与单证 →',
  },
  es: {
    h1: 'Mercados de exportación y rutas',
    intro: 'Cada página de mercado detalla el puerto y el tramo interior, los documentos necesarios, las normas locales que piden los compradores y las líneas que realmente se mueven. Elija primero el país y luego la mercancía.',
    cta: 'Puertos y documentos →',
  },
  fr: {
    h1: "Marchés d'exportation et itinéraires",
    intro: "Chaque page marché précise le port et le tronçon intérieur, les documents requis, les normes locales demandées et les gammes qui bougent vraiment. Choisissez d'abord le pays, puis la marchandise.",
    cta: 'Ports et documents →',
  },
  pt: {
    h1: 'Mercados de exportação e rotas',
    intro: 'Cada página de mercado detalha o porto e o trecho interno, os documentos exigidos, as normas locais pedidas pelos compradores e as linhas que realmente movimentam. Escolha primeiro o país, depois a mercadoria.',
    cta: 'Portos e documentos →',
  },
  ar: {
    h1: 'أسواق التصدير والمسارات',
    intro: 'كل صفحة سوق توضح الميناء والمقطع الداخلي والمستندات المطلوبة والمعايير المحلية التي يسأل عنها المشترون والخطوط التي تتحرك فعلاً. اختر البلد أولاً ثم البضاعة.',
    cta: 'الموانئ والمستندات →',
  },
  ru: {
    h1: 'Экспортные рынки и маршруты',
    intro: 'На каждой странице рынка указаны порт и внутренний участок, необходимые документы, местные стандарты, о которых спрашивает покупатель, и позиции, которые реально уходят. Сначала страна, потом товар.',
    cta: 'Порты и документы →',
  },
  ja: {
    h1: '輸出市場と物流ルート',
    intro: '各市場ページには港と内陸区間、必要書類、現地で求められる規格、実際に動く品目を記載しています。まず国を選び、次に商品を選んでください。',
    cta: '港と書類を見る →',
  },
  de: {
    h1: 'Exportmärkte und Routen',
    intro: 'Jede Marktseite nennt Hafen und Inlandsstrecke, die nötigen Dokumente, die vor Ort gefragten Normen und die Linien, die tatsächlich laufen. Erst das Land, dann die Ware.',
    cta: 'Häfen und Dokumente →',
  },
  hi: {
    h1: 'निर्यात बाज़ार और मार्ग',
    intro: 'हर बाज़ार पृष्ठ में बंदरगाह और अंतर्देशीय हिस्सा, आवश्यक दस्तावेज़, स्थानीय मानक और वे श्रेणियाँ जो वास्तव में चलती हैं। पहले देश चुनें, फिर माल।',
    cta: 'बंदरगाह और दस्तावेज़ →',
  },
} as const

export default async function MarketsIndexPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: lp } = await params
  const locale = (lp as Locale) || 'en'
  const mc = (mkCopy as unknown as Record<string, typeof mkCopy.en>)[locale] ?? mkCopy.en

  return (
    <div className="min-h-screen bg-white">
      <section className="bg-gradient-to-br from-primary-800 to-primary-900 text-white py-12 md:py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">{mc.h1}</h1>
          <p className="text-primary-100 max-w-3xl leading-relaxed">
            {exportCopy[locale].manufacturing} {mc.intro}
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {markets.map(m => {
          const country = m.name[locale] || m.name.en
          const href = m.slug === 'zimbabwe' ? `/${locale}/zimbabwe-fasteners-wholesale/` : `/${locale}/markets/${m.slug}/`
          return (
            <Link key={m.slug} href={href} className="group bg-white border border-gray-200 rounded-xl p-5 hover:border-primary-500 hover:shadow-md transition">
              <h2 className="text-lg font-bold text-primary-900 group-hover:text-primary-700 mb-2">{country}</h2>
              <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">{m.slug === 'zimbabwe' ? (zimbabweHero[locale] || zimbabweHero.en) : (marketText(m.slug, locale)?.hero || m.hero.en)}</p>
              <p className="text-xs text-primary-700 font-medium mt-3">{mc.cta}</p>
            </Link>
          )
        })}
      </div>

      <section className="container mx-auto px-4 sm:px-6 pb-10">
        <div className="max-w-3xl space-y-3 text-gray-700">
          <h2 className="text-xl font-bold text-primary-900">
            <Link className="underline" href={`/${locale}/documents/`}>{t(locale, 'nav.documents')}</Link>
          </h2>
          <p>{exportCopy[locale].nigeria}</p>
          <p>{exportCopy[locale].eastAfrica}</p>
          <p>{exportCopy[locale].inspection} {exportCopy[locale].mill}</p>
          <p>{exportCopy[locale].packing}</p>
        </div>
      </section>

      {/* 2026-12-03: 走廊入口。贝拉走廊是津巴布韦/赞比亚/马拉维/莫桑比克主轴，目标页英文独占 */}
      {locale === 'en' && (
        <section className="container mx-auto px-4 sm:px-6 pb-14">
          <div className="bg-primary-50 border border-primary-100 rounded-xl p-6">
            <h2 className="text-lg font-bold text-primary-900 mb-2">Beira Corridor</h2>
            <p className="text-sm text-gray-700 mb-3">
              Zimbabwe, Zambia, Malawi and central Mozambique are served through Beira. Border posts, transit ranges and the document set are on one page.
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
        </section>
      )}
    </div>
  )
}

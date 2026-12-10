import type { Metadata, Viewport } from 'next'
import dynamic from 'next/dynamic'
import '../globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { GeoProvider } from '@/contexts/GeoContext'
import { CurrencyProvider } from '@/contexts/CurrencyContext'
import { locales, type Locale } from '@/i18n'
import { clampDescription } from '@/lib/seo'
const AIChatWidget = dynamic(() => import('@/components/AIChatWidget'))
import Analytics from '@/components/Analytics'
import { SpeedInsights } from '@vercel/speed-insights/next'
const CookieConsent = dynamic(() => import('@/components/CookieConsent') )
const WhatsAppCTA = dynamic(() => import('@/components/WhatsAppCTA') )
const LeadCaptureModal = dynamic(() => import('@/components/LeadCaptureModal'))
import OrganizationSchema from '@/components/OrganizationSchema'
import NavigationSchema from '@/components/NavigationSchema'
import WebSiteSchema from '@/components/WebSiteSchema'
import ImageObjectSchema from '@/components/ImageObjectSchema'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0A3D62',
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

// 2026-11-30: 只有 10 个已知语种是一等公民。关掉动态兜底后，/sitemap-1.xml、
// /anything.html 这类"带点号但不在代理 matcher 白名单"的路径不再被当成 locale
// 渲染成 200 首页（软 404），改为落到真正的 404。
export const dynamicParams = false

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const loc = (locale as Locale) || 'en'
  const siteUrl = 'https://www.tradego-fasteners.com'
  
  // 首页标题压到 55-60 字符（搜索结果页不截断），保留品类 + 认证 + 核心市场，
  // 但地域不再写成“只做津巴布韦/南部非洲”，改成“非洲与全球”口径，避免把其他市场挡在门外
  const titles: Record<string, string> = {
    zh: '紧固件批发厂家｜按 SABS 1195 规格生产｜非洲与全球直供',
    en: 'Wholesale Fastener Manufacturer | Zimbabwe & Worldwide',
    es: 'Fabricante mayorista de fijaciones | África y todo el mundo',
    fr: 'Fabricant grossiste de fixations | Afrique et monde entier',
    pt: 'Fabricante atacadista de fixadores | África e mundo',
    ar: 'مصنع مثبتات بالجملة لأفريقيا والعالم',
    ru: 'Производитель крепежа оптом | Африка и мир',
    ja: 'ファスナー卸売メーカー｜アフリカ・世界向け',
    de: 'Großhandel Verbindungselemente | Afrika und weltweit',
    hi: 'फास्टनर थोक निर्माता | अफ्रीका और दुनिया',
  }
  const descriptions: Record<string, string> = {
    zh: '按 SABS 1195 / DIN / ISO 尺寸规格生产的中国紧固件制造商，20 年生产、出口津巴布韦、南非、赞比亚、莫桑比克、博茨瓦纳。干壁钉、六角螺栓、IBR 瓦钉、自钻螺丝，工厂直采价；ISO 9001 与 SABS 证书按订单要求提供。发货至德班、贝拉、哈拉雷。',
    en: 'Made to SABS 1195 / DIN / ISO China fastener manufacturer with 20+ years manufacturing, exporting to Zimbabwe, South Africa, Zambia, Mozambique, Botswana. Drywall screws, hex bolts, IBR nails, self-drilling screws at mill-level prices. Shipping to Durban, Beira, Harare.',
    es: 'Fabricante chino de fijaciones según SABS 1195 / DIN / ISO, con más de 20 años de fabricación, exportando a Zimbabue, Sudáfrica, Zambia, Mozambique y Botswana. Tornillos para pladur, pernos hexagonales, clavos IBR y tornillos autotaladrantes a precio de origen. Envíos a Durban, Beira y Harare.',
    fr: 'Fabricant chinois de fixations produisant selon SABS 1195 / DIN / ISO, plus de 20 ans de fabrication, export vers le Zimbabwe, l’Afrique du Sud, la Zambie, le Mozambique et le Botswana. Vis à plaque de plâtre, boulons hexagonaux, clous IBR et vis autoperceuses au prix de production. Expéditions vers Durban, Beira et Harare.',
    pt: 'Fabricante chinês de fixadores conforme SABS 1195 / DIN / ISO, com mais de 20 anos de fabricação, exportando para Zimbabué, África do Sul, Zâmbia, Moçambique e Botswana. Parafusos para gesso acartonado, parafusos sextavados, pregos IBR e parafusos autoperfurantes a preço de origem. Envios para Durban, Beira e Harare.',
    ar: 'مصنع صيني للمثبتات يعمل وفق أبعاد SABS 1195 / DIN / ISO، يصنّع منذ أكثر من 20 عامًا ويصدّر إلى زيمبابوي وجنوب أفريقيا وزامبيا وموزمبيق وبوتسوانا. براغي الجبس والبراغي السداسية ومسامير IBR والبراغي ذاتية الحفر بأسعار المنشأ. شحن إلى ديربان وبيرا وهاراري.',
    ru: 'Китайский производитель крепежа по SABS 1195 / DIN / ISO, более 20 лет производства, поставки в Зимбабве, ЮАР, Замбию, Мозамбик и Ботсвану. Саморезы для гипсокартона, шестигранные болты, гвозди IBR и саморезы по металлу по ценам производителя. Отгрузка в Дурбан, Бейру и Хараре.',
    ja: 'SABS 1195 / DIN / ISO 規格で製造する中国ファスナーメーカー。20 年以上の製造実績があり、ジンバブエ、南アフリカ、ザンビア、モザンビーク、ボツワナへ輸出。石膏ボードねじ、六角ボルト、IBR 屋根釘、自穿孔ねじをメーカー価格で供給。ダーバン、ベイラ、ハラレへ出荷。',
    de: 'Chinesischer Hersteller, der nach SABS 1195 / DIN / ISO fertigt von Verbindungselementen, seit über 20 Jahren Fertigung, Export nach Simbabwe, Südafrika, Sambia, Mosambik und Botswana. Trockenbau-Schrauben, Sechskantschrauben, IBR-Dachnägel und Bohrschrauben zu Herstellerpreisen. Versand nach Durban, Beira und Harare.',
    hi: 'SABS 1195 / DIN / ISO मानक पर उत्पादन करने वाला चीनी फास्टनर निर्माता, 20 से अधिक वर्षों से उत्पादन, ज़िम्बाब्वे, दक्षिण अफ्रीका, ज़ाम्बिया, मोज़ाम्बिक और बोत्सवाना को निर्यात। ड्राईवॉल स्क्रू, हेक्स बोल्ट, IBR नेल और सेल्फ-ड्रिलिंग स्क्रू निर्माता मूल्य पर। डरबन, बेरा और हरारे तक शिपिंग।',
  }
  
  return {
    title: {
      default: titles[loc] || titles.en,
      template: '%s',  // No brand suffix in template — children handle full title
    },
    description: clampDescription(descriptions[loc] || descriptions.en),
    // Meta keywords removed per modern SEO best practice
    // 2026-11-26: 放开大图预览与长摘要（Google 官方 robots 指令），googlebot 同步
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      type: 'website',
      locale: ({ en: 'en_US', zh: 'zh_CN', es: 'es_ES', fr: 'fr_FR', pt: 'pt_PT', ar: 'ar_AR', ru: 'ru_RU', ja: 'ja_JP', de: 'de_DE', hi: 'hi_IN' } as Record<string, string>)[loc] || 'en_US',
      url: `${siteUrl}/${loc}/`,
      siteName: 'TradeGo Fasteners',
      title: titles[loc] || titles.en,
      description: clampDescription(descriptions[loc] || descriptions.en),
      images: [{ url: `${siteUrl}/images/og-image.webp`, width: 1200, height: 630, alt: 'TradeGo Fasteners' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: titles[loc] || titles.en,
      description: clampDescription(descriptions[loc] || descriptions.en),
      images: [`${siteUrl}/images/og-image.webp`],
    },
    alternates: {
      canonical: `${siteUrl}/${loc}/`,
      languages: Object.fromEntries([
        ['x-default', `${siteUrl}/en/`],
        ...locales.map(l => [l, `${siteUrl}/${l}/`])
      ]),
    },
    verification: {
      google: 'B8o4b_2zfT64y2bbOMBlBLBpyMsc01wKJKcB8HlUYTg',
    },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const loc = (locale as Locale) || 'en'

  return (
    <html lang={loc}>
      <head>
        {/* GSC 已 DNS 验证, 不需要 HTML meta tag */}

        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="TradeGo" />
        <meta name="theme-color" content="#0A3D62" />
        {/* 全站只输出一次 Organization；LocalBusiness 仅在首页/联系页挂载（见对应页面） */}
        <OrganizationSchema locale={loc} />
        <NavigationSchema locale={loc} />
        <WebSiteSchema locale={loc} />
        <ImageObjectSchema locale={loc} />
      </head>
      <body className="antialiased">
        <GeoProvider>
          <CurrencyProvider>
            <Header locale={loc} />
            <main>{children}</main>
            <Footer locale={loc} />
            <AIChatWidget locale={loc} />
            <WhatsAppCTA locale={loc} />
            <LeadCaptureModal locale={loc} />
            <Analytics />
            <SpeedInsights />
            <CookieConsent locale={locale} />
          </CurrencyProvider>
        </GeoProvider>
      </body>
    </html>
  )
}

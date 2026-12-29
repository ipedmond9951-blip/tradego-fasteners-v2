import { exportCopy } from '@/lib/exportCopy'
import type { Metadata, Viewport } from 'next'
import dynamic from 'next/dynamic'
import '../globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { GeoProvider } from '@/contexts/GeoContext'
import { CurrencyProvider } from '@/contexts/CurrencyContext'
import { locales, type Locale } from '@/i18n'
import { clampDescription, ogLocaleOf } from '@/lib/seo'
const AIChatWidget = dynamic(() => import('@/components/AIChatWidget'))
import Analytics from '@/components/Analytics'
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
    zh: '中国紧固件制造商｜非洲与全球直供',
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
  
  return {
    title: {
      default: titles[loc] || titles.en,
      template: '%s',  // No brand suffix in template — children handle full title
    },
    description: clampDescription(exportCopy[loc].manufacturing),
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
      locale: ogLocaleOf(loc),
      url: `${siteUrl}/${loc}/`,
      siteName: 'TradeGo Fasteners',
      title: titles[loc] || titles.en,
      description: clampDescription(exportCopy[loc].manufacturing),
      images: [{ url: `${siteUrl}/images/og-image.webp`, width: 1200, height: 630, alt: 'TradeGo Fasteners' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: titles[loc] || titles.en,
      description: clampDescription(exportCopy[loc].manufacturing),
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

        {/* 2026-12-29 PageSpeed：首屏 h1 用 Inter，字体文件 48KB 原来要等 CSS 解析才发现，
            预加载后 LCP 文本能提前一轮拿到字体（PSI 移动端 LCP 3.6s，h1 就是 LCP 元素）。 */}
        <link
          rel="preload"
          href="/fonts/Inter-variable-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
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
            <CookieConsent locale={locale} />
          </CurrencyProvider>
        </GeoProvider>
      </body>
    </html>
  )
}

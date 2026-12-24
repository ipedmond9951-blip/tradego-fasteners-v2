import { type Locale } from '@/i18n'

interface LocalBusinessSchemaProps {
  locale?: Locale
}

// P2-2: 与 OrganizationSchema 去重，保留差异化的营业时段、贸易接待与联系渠道，避免逐字重复实体描述
const localDesc: Record<string, string> = {
  en: 'TradeGo Fasteners Shouguang export office — sales inquiries, sample coordination, and pre-shipment inspection booking (Mon–Sat, 09:00–18:00 CST).',
  zh: 'TradeGo 紧固件寿光出口业务点——负责外贸询盘、样品安排与出货前检验预约（周一至周六 09:00–18:00 CST）。',
  es: 'Oficina de exportación de TradeGo Fasteners en Shouguang: consultas comerciales, muestras e inspección previa al embarque (lun–sáb, 09:00–18:00 CST).',
  fr: 'Bureau export TradeGo Fasteners à Shouguang : demandes commerciales, échantillons et inspection avant expédition (lun–sam, 09:00–18:00 CST).',
  pt: 'Escritório de exportação TradeGo Fasteners em Shouguang: cotações, amostras e inspeção pré-embarque (seg–sáb, 09:00–18:00 CST).',
  ar: 'مكتب تصدير TradeGo Fasteners في شوغوانغ: الاستفسارات التجارية والعينات وحجز الفحص قبل الشحن (الإثنين–السبت 09:00–18:00 بتوقيت الصين).',
  ru: 'Экспортный офис TradeGo Fasteners в Шоугуане: запросы, образцы и предотгрузочная инспекция (пн–сб, 09:00–18:00 CST).',
  ja: 'TradeGo Fasteners 寿光輸出拠点：見積相談・サンプル手配・出荷前検査予約（月〜土 09:00–18:00 CST）。',
  de: 'Exportbüro von TradeGo Fasteners in Shouguang: Angebotsanfragen, Muster und Inspektion vor dem Versand (Mo–Sa, 09:00–18:00 CST).',
  hi: 'TradeGo Fasteners शोउगुआंग निर्यात कार्यालय: पूछताछ, नमूने और शिपमेंट से पहले निरीक्षण बुकिंग (सोम–शनि, 09:00–18:00 CST)।',
}

export default function LocalBusinessSchema({ locale = 'en' }: LocalBusinessSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': 'https://www.tradego-fasteners.com/#localbusiness',
    name: 'TradeGo Fasteners',
    description: localDesc[locale] || localDesc.en,
    image: {
      '@type': 'ImageObject',
      url: 'https://www.tradego-fasteners.com/images/logo.png',
      width: 512,
      height: 512,
    },
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'West side of Beiyangtou Village, Taitou Town, Shouguang',
      addressLocality: 'Weifang',
      addressRegion: 'Shandong',
      postalCode: '262735',
      addressCountry: 'CN',
    },
    telephone: '+86-159-6340-9951',
    whatsapp: '+8615963409951',
    email: 'sales@tradego-fasteners.com',
    url: `https://www.tradego-fasteners.com/${locale}/`,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:00',
        closes: '18:00',
        timeZone: 'Asia/Shanghai',
      },
    ],
    paymentAccepted: 'Bank Transfer, L/C',
    currenciesAccepted: 'USD, CNY, EUR',
    parentOrganization: { '@id': 'https://www.tradego-fasteners.com/#organization' },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

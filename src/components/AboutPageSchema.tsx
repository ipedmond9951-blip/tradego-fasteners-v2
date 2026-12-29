import { exportCopy } from '@/lib/exportCopy'
import { type Locale } from '@/i18n'

interface AboutPageSchemaProps {
  locale?: Locale
}

export default function AboutPageSchema({ locale = 'en' }: AboutPageSchemaProps) {
  const aboutData = {
    en: {
      name: 'TradeGo Fasteners',
      description: exportCopy.en.manufacturing,
      url: 'https://www.tradego-fasteners.com/en/about/',
      foundingDate: '2022',
      numberOfEmployees: '50-100',
      slogan: 'Your Trusted Fastener Partner in Africa',
    },
    zh: {
      name: 'TradeGo 紧固件',
      description: exportCopy.zh.manufacturing,

      url: 'https://www.tradego-fasteners.com/zh/about/',
      foundingDate: '2022',
      numberOfEmployees: '50-100',
      slogan: '您值得信赖的非洲紧固件合作伙伴',
    },
  }

  const data = aboutData[locale as keyof typeof aboutData] || aboutData.en

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': `${data.url}#webpage`,
    url: data.url,
    name: data.name,
    description: data.description,
    about: {
      '@type': 'Organization',
      '@id': 'https://www.tradego-fasteners.com/#organization',
      name: data.name,
      foundingDate: data.foundingDate,
      numberOfEmployees: {
        '@type': 'QuantitativeValue',
        value: data.numberOfEmployees,
      },
      slogan: data.slogan,
      areaServed: {
        '@type': 'Place',
        name: '20+ African countries (South Africa, Nigeria, Kenya, Ghana, Tanzania, Zimbabwe)',
      },
      knowsAbout: [
        'Fasteners',
        'Construction Hardware',
        'IBR Roofing Nails',
        'Drywall Screws',
        'Self-Drilling Screws',
        'Hex Bolts',
      ],
    },
    publisher: {
      '@type': 'Organization',
      '@id': 'https://www.tradego-fasteners.com/#organization',
    },
    inLanguage: locale === 'zh' ? 'zh-CN' : locale,
  }

  // Remove undefined values
  const cleanSchema = JSON.parse(JSON.stringify(schema))

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(cleanSchema) }}
    />
  )
}

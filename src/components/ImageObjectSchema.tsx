import { type Locale } from '@/i18n'
import { imageSchemaCopy, pick } from '@/lib/uiCopy'

interface ImageObjectSchemaProps {
  locale: Locale
}

// Product images to include in ImageObject schema
const productImages = [
  {
    url: '/images/products/drywall-screws-2.webp',
    caption: 'Drywall Screws - Bugle Head Fine Thread',
  },
  {
    url: '/images/products/self-drilling-screws-1.webp',
    caption: 'Self-Drilling TEK Screws',
  },
  {
    url: '/images/products/bolts-nuts-2.webp',
    caption: 'Hex Bolts and Nuts',
  },
  {
    url: '/images/products/ibr-nails-1.webp',
    caption: 'IBR Roofing Nails - made to SABS 1195 spec',
  },
  {
    url: '/images/products/anchor-bolts.webp',
    caption: 'Anchor Bolts for Construction',
  },
  {
    url: '/images/products/washers.webp',
    caption: 'Flat and Spring Washers',
  },
]

// GEO article images
const articleImages = [
  {
    url: '/images/zimbabwe-warehouse.webp',
    caption: 'Zimbabwe-bound fastener consignment at the warehouse',
  },
  {
    url: '/images/sa-city.webp',
    caption: 'Sea freight delivery for Southern African ports',
  },
]

export default function ImageObjectSchema({ locale }: ImageObjectSchemaProps) {
  const siteUrl = 'https://www.tradego-fasteners.com'
  const currentDate = new Date().toISOString().split('T')[0]
  
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      // Main organization logo
      {
        '@type': 'ImageObject',
        '@id': `${siteUrl}/#logo`,
        url: `${siteUrl}/images/logo.png`,
        width: 512,
        height: 512,
        caption: pick(imageSchemaCopy.logoCaption, locale),
        contentUrl: `${siteUrl}/images/logo.png`,
        encodingFormat: 'image/png',
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
      },
      // Product images
      ...productImages.map((img) => ({
        '@type': 'ImageObject',
        '@id': `${siteUrl}${img.url}#primary`,
        url: `${siteUrl}${img.url}`,
        width: 800,
        height: 600,
        caption: img.caption,
        contentUrl: `${siteUrl}${img.url}`,
        encodingFormat: 'image/webp',
        description: pick(imageSchemaCopy.productDesc, locale)(img.caption),
        creator: {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: 'TradeGo Fasteners',
        },
        copyrightHolder: {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
        },
        datePublished: currentDate,
        // 2026-12-10 修：/terms/ 在根上会 307 跳到 /{locale}/terms/，每个图片实体都多一跳。
        license: `${siteUrl}/${locale}/terms/`,
      })),
      // GEO article images
      ...articleImages.map((img) => ({
        '@type': 'ImageObject',
        '@id': `${siteUrl}${img.url}#article`,
        url: `${siteUrl}${img.url}`,
        width: 1200,
        height: 630,
        caption: img.caption,
        contentUrl: `${siteUrl}${img.url}`,
        encodingFormat: 'image/jpeg',
        description: pick(imageSchemaCopy.articleDesc, locale)(img.caption),
        creator: {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: 'TradeGo Fasteners',
        },
        datePublished: currentDate,
        inLanguage: locale === 'zh' ? 'zh' : locale,
      })),
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

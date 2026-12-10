import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { type Locale } from '@/i18n'
import { permanentRedirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Zimbabwe Fasteners Wholesale | Bulk Bolts & Screws Supplier | TradeGo',
  description: 'Professional Zimbabwe fastener wholesale supplier. Mill-level prices for drywall screws, hex bolts, IBR nails, self-drilling screws. Shipping to Harare, Bulawayo, Mutare. Made to SABS 1195 / DIN / ISO.',
  // 2026-11-26: 不再输出 meta keywords（Google 忽略，属噪音）
  // 2026-07-16 23:30 GSC 修复: 加 canonical + 10-lang hreflang
  alternates: {
    canonical: 'https://www.tradego-fasteners.com/en/zimbabwe-fasteners-wholesale/',
    // 该落地页只有英文正文（津巴布韦官方语言为英语），故只声明 en，避免 hreflang 声称存在 9 个译版
    languages: { 'x-default': 'https://www.tradego-fasteners.com/en/zimbabwe-fasteners-wholesale/', en: 'https://www.tradego-fasteners.com/en/zimbabwe-fasteners-wholesale/' },
  },
}

export default async function ZimbabweFastenersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params
  const locale = (localeParam as Locale) || 'en'
  // 2026-11-24: 此前 10 个语种路径都返回同一份英文正文，与 hreflang 自相矛盾；
  // 改为英语独占，其余语种 301 到 /en/，页面内容与声明一致。
  if (locale !== 'en') permanentRedirect('/en/zimbabwe-fasteners-wholesale/')

  // 2026-12-03: 补 FAQPage + BreadcrumbList，与 markets 模板对齐。
  // 问答文本必须与本页可见 <details> 内容逐字一致，否则会被判结构化数据不一致。
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is the minimum order quantity for Zimbabwe wholesale?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'MOQ is 500 pieces for standard items and 1,000-5,000 pieces for OEM, private label or custom packing. Mixed containers are accepted, and 5-10 free samples go out within 3 business days so you can check the finish before committing to a container.',
        },
      },
      {
        '@type': 'Question',
        name: 'How long does shipping to Zimbabwe take?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sea freight from China to Durban (South Africa) takes 25-30 days, then overland to Harare takes 5-7 days. Total lead time: 35-45 days. Air freight available for urgent orders (7-10 days) at higher cost.',
        },
      },
      {
        '@type': 'Question',
        name: 'Do you have made to SABS 1195 spec products?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, we make fasteners to SABS 1195 dimensions for the South African and Zimbabwean market, and supply mill test certificates and dimensional inspection reports per order.',
        },
      },
      {
        '@type': 'Question',
        name: 'What payment methods do you accept?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'We accept T/T (30% deposit, 70% before shipment), L/C at sight, and O/A for established customers. USD, CNY, and ZAR payments accepted.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can you supply fasteners for Zimbabwe mining industry?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: "Yes, we supply mining fasteners including rock bolts, mine support fasteners and corrosion-resistant coatings for Zimbabwe's mining sector, quoted against your drawing or sample.",
        },
      },
    ],
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://www.tradego-fasteners.com/en/',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Zimbabwe',
        item: 'https://www.tradego-fasteners.com/en/zimbabwe-fasteners-wholesale/',
      },
    ],
  }

  return (
    <div className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* 可见面包屑：与 BreadcrumbList 一致，避免结构化数据与可见内容不符 */}
      <nav aria-label="Breadcrumb" className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-3 text-sm text-gray-500 flex flex-wrap items-center gap-1">
          <Link href="/en/" className="hover:text-[#0A3D62]">Home</Link>
          <span>/</span>
          <span className="text-gray-800 font-medium">Zimbabwe</span>
        </div>
      </nav>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-[#0A3D62] to-[#1A5F7A] text-white py-16 px-4 min-h-[400px] flex items-center">
        {/* Background image */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/zimbabwe-warehouse.webp"
            alt="Zimbabwe warehouse"
            fill
            sizes="100vw"
            className="object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A3D62]/90 to-[#1A5F7A]/80"></div>
        </div>
        <div className="max-w-6xl mx-auto relative z-10">
          <h1 className="text-4xl font-bold mb-4">
            Your Trusted Zimbabwe Fasteners Wholesale Partner
          </h1>
          <p className="text-xl mb-6">
            20+ years supplying drywall screws, hex bolts, IBR nails, and self-drilling screws to Zimbabwe, South Africa, and Southern Africa at mill-level prices.
          </p>
          <div className="flex flex-wrap gap-4">
            <a href={`/${locale}/products/`} className="bg-white text-[#0A3D62] px-6 py-3 rounded font-semibold hover:bg-gray-100">
              View Products
            </a>
            <a href="https://wa.me/8615963409951" className="bg-green-500 text-white px-6 py-3 rounded font-semibold hover:bg-green-600 flex items-center gap-2">
              WhatsApp: +86-159-6340-9951
            </a>
          </div>
        </div>
      </section>

      {/* Service Areas */}
      <section className="py-12 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">We Deliver To All Major Zimbabwe Cities</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {['Harare', 'Bulawayo', 'Mutare', 'Gweru', 'Kwekwe', 'Masvingo', 'Zvishavane', 'Chinhoyi'].map(city => (
              <div key={city} className="bg-white p-4 rounded shadow text-center">
                <span className="font-semibold">{city}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Popular Fasteners For Zimbabwe Market</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border rounded p-6">
              <h3 className="font-bold text-lg mb-2">Drywall Screws</h3>
              <p className="text-gray-600 mb-4">Coarse thread, fine thread, black phosphate. Perfect for Zimbabwe construction projects.</p>
              <ul className="text-sm text-gray-500 space-y-1">
                <li>• #6, #8, #10 gauges</li>
                <li>• 1&quot; to 3&quot; lengths</li>
                <li>• Bulk pricing available</li>
              </ul>
            </div>
            <div className="border rounded p-6">
              <h3 className="font-bold text-lg mb-2">Hex Bolts (DIN 931)</h3>
              <p className="text-gray-600 mb-4">High tensile steel, hot-dip galvanized. For mining and construction.</p>
              <ul className="text-sm text-gray-500 space-y-1">
                <li>• M10 to M24 sizes</li>
                <li>• Grade 8.8 / 10.9</li>
                <li>• Zinc plating available</li>
              </ul>
            </div>
            <div className="border rounded p-6">
              <h3 className="font-bold text-lg mb-2">IBR Roof Nails</h3>
              <p className="text-gray-600 mb-4">Cladding nails, stitch rivets. Essential for IBR roofing in Zimbabwe.</p>
              <ul className="text-sm text-gray-500 space-y-1">
                <li>• Galvanized finish</li>
                <li>• Various head styles</li>
                <li>• Pre-drilled holes available</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 可被直接引用的事实块（2026-11-29 补，供 AI 与采购直接摘取） */}
      <section className="py-12 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-2">Zimbabwe Order Facts, In One Table</h2>
          <p className="text-gray-600 mb-6">The numbers a Zimbabwe buyer actually asks for — ports, transit, MOQ, payment, standards and documents. No rounding up, no marketing numbers.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-3 border-b border-gray-200 w-1/4">Item</th>
                  <th className="text-left p-3 border-b border-gray-200">What we quote</th>
                </tr>
              </thead>
              <tbody className="text-gray-700">
                <tr><td className="p-3 border-b border-gray-100 font-semibold">Shipping route</td><td className="p-3 border-b border-gray-100">Beira (Mozambique) then road to Harare / Bulawayo: 30-35 days door to door. Durban (South Africa) then road: 35-40 days. Air freight: 5-7 days.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">Incoterm</td><td className="p-3 border-b border-gray-100">FOB Qingdao or Tianjin as standard. CIF Beira / Durban quoted in writing against your carton list, so freight is a real number and not an estimate.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">Production lead time</td><td className="p-3 border-b border-gray-100">15-20 days for stocked sizes, 20-30 days for made-to-order items, plus 2-4 working weeks if certificates or third-party inspection are added.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">MOQ</td><td className="p-3 border-b border-gray-100">500 pieces for standard items; 1,000-5,000 pieces for OEM, private label or custom packing. Free samples: 5-10 pieces, out within 3 business days.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">Payment</td><td className="p-3 border-b border-gray-100">T/T 30% deposit and 70% before shipment; L/C at sight; Alibaba Trade Assurance. USD, ZAR or CNY.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">Standards we make to</td><td className="p-3 border-b border-gray-100">SABS 1195 dimensions for roofing nails and drywall screws; DIN 931 / 933 / 934 / 125 for bolts, nuts and washers; ISO 4014 / 4032 where the drawing is ISO.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">Documents per shipment</td><td className="p-3 border-b border-gray-100">Commercial invoice, packing list with carton weights, bill of lading, CCPIT certificate of origin, mill test certificate per heat number, dimensional and visual inspection report.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">Container loading</td><td className="p-3 border-b border-gray-100">A 20ft container takes roughly 25-28 tonnes of fasteners depending on item; mixed loads are packed so the heavy cartons sit at the bottom and the count matches the packing list.</td></tr>
                <tr><td className="p-3 border-b border-gray-100 font-semibold">What moves the landed cost</td><td className="p-3 border-b border-gray-100">Four things, in order: coating (HDG vs zinc), packing weight, inspection level, and freight to Beira vs Durban. Ask for the CIF number against your own carton list rather than a per-kilo average.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 港口页内链：贝拉走廊是津巴布韦的主出海通道 */}
      <section className="px-4 pb-4 bg-white">
        <div className="max-w-6xl mx-auto text-sm text-gray-600">
          Shipping through Beira? See the corridor guide for sea transit, the Forbes/Mutare border and documents:{' '}
          <Link href="/en/ports/beira/" className="text-[#0A3D62] underline font-medium">
            Beira Corridor transit times
          </Link>
          .
        </div>
      </section>

      {/* FAQ - AI Loves This Section */}
      <section className="py-12 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions (Zimbabwe Market)</h2>
          <div className="space-y-4">
            <details className="bg-white rounded p-4 shadow">
              <summary className="font-semibold cursor-pointer">What is the minimum order quantity for Zimbabwe wholesale?</summary>
              <p className="mt-2 text-gray-600">MOQ is 500 pieces for standard items and 1,000-5,000 pieces for OEM, private label or custom packing. Mixed containers are accepted, and 5-10 free samples go out within 3 business days so you can check the finish before committing to a container.</p>
            </details>
            <details className="bg-white rounded p-4 shadow">
              <summary className="font-semibold cursor-pointer">How long does shipping to Zimbabwe take?</summary>
              <p className="mt-2 text-gray-600">Sea freight from China to Durban (South Africa) takes 25-30 days, then overland to Harare takes 5-7 days. Total lead time: 35-45 days. Air freight available for urgent orders (7-10 days) at higher cost.</p>
            </details>
            <details className="bg-white rounded p-4 shadow">
              <summary className="font-semibold cursor-pointer">Do you have made to SABS 1195 spec products?</summary>
              <p className="mt-2 text-gray-600">Yes, we make fasteners to SABS 1195 dimensions for the South African and Zimbabwean market, and supply mill test certificates and dimensional inspection reports per order.</p>
            </details>
            <details className="bg-white rounded p-4 shadow">
              <summary className="font-semibold cursor-pointer">What payment methods do you accept?</summary>
              <p className="mt-2 text-gray-600">We accept T/T (30% deposit, 70% before shipment), L/C at sight, and O/A for established customers. USD, CNY, and ZAR payments accepted.</p>
            </details>
            <details className="bg-white rounded p-4 shadow">
              <summary className="font-semibold cursor-pointer">Can you supply fasteners for Zimbabwe mining industry?</summary>
              <p className="mt-2 text-gray-600">Yes, we supply mining fasteners including rock bolts, mine support fasteners and corrosion-resistant coatings for Zimbabwe&apos;s mining sector, quoted against your drawing or sample.</p>
            </details>
          </div>
        </div>
      </section>

      {/* Trust Signals */}
      <section className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Why Choose TradeGo for Zimbabwe Fasteners?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex gap-4">
              <div className="text-3xl">🏭</div>
              <div>
                <h3 className="font-bold">20+ Years Manufacturing</h3>
                <p className="text-gray-600">Mill-direct pricing, one margin covering sourcing, QC and export documents</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="text-3xl">✅</div>
              <div>
                <h3 className="font-bold">Made to SABS 1195 / DIN / ISO</h3>
                <p className="text-gray-600">Quality guaranteed with certification documents</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="text-3xl">🚢</div>
              <div>
                <h3 className="font-bold">Sea Freight to Durban & Beira</h3>
                <p className="text-gray-600">Cost-effective shipping, 35-45 day lead time</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="text-3xl">📦</div>
              <div>
                <h3 className="font-bold">20ft Container = 25-28 Tons</h3>
                <p className="text-gray-600">Optimized packaging for sea freight cost savings</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* JSON-LD Schema for this page */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WholesaleStore",
        "name": "TradeGo Fasteners - Zimbabwe Wholesale",
        "description": "Professional fastener wholesale supplier for Zimbabwe market. Mill-direct prices for drywall screws, hex bolts, IBR nails, self-drilling screws. Shipping to Harare, Bulawayo, Mutare.",
        "url": "https://www.tradego-fasteners.com/en/zimbabwe-fasteners-wholesale/",
        "telephone": "+86-159-6340-9951",
        "image": "https://www.tradego-fasteners.com/images/zimbabwe-warehouse.jpg",
        "priceRange": "$$",
        "whatsApp": "+8615963409951",
        "areaServed": [
          { "@type": "Country", "name": "Zimbabwe" },
          { "@type": "City", "name": "Harare" },
          { "@type": "City", "name": "Bulawayo" },
          { "@type": "City", "name": "Mutare" },
          { "@type": "Country", "name": "South Africa" },
          { "@type": "Country", "name": "Zambia" }
        ],
"shippingDetails": {
          "@type": "OfferShippingDetails",
          "shippingDestination": [
            { "@type": "Country", "name": "Zimbabwe" },
            { "@type": "Country", "name": "Zambia" },
            { "@type": "Country", "name": "South Africa" }
          ],
          "shippingRate": {
            "@type": "MonetaryAmount",
            "value": "35-45",
            "currency": "USD"
          },
          "deliveryTime": {
            "@type": "QuantitativeValue",
            "minValue": "35",
            "maxValue": "45",
            "unitCode": "DAY"
          }
        }
      }) }} />
    </div>
  )
}

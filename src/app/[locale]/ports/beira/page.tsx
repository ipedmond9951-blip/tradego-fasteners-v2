import type { Metadata } from 'next'
import Link from 'next/link'
import { type Locale } from '@/i18n'
import { permanentRedirect } from 'next/navigation'

const SITE_URL = 'https://www.tradego-fasteners.com'

export const metadata: Metadata = {
  title: 'Beira Corridor Port Guide | Transit Times for Zimbabwe, Zambia, Malawi | TradeGo',
  description:
    'Beira is the shortest sea route into Zimbabwe, Zambia, Malawi and south-eastern DRC. Sea transit, border posts (Forbes/Mutare, Beitbridge), documents and 20GP loading for fastener importers.',
  alternates: {
    canonical: `${SITE_URL}/en/ports/beira/`,
    languages: {
      en: `${SITE_URL}/en/ports/beira/`,
      'x-default': `${SITE_URL}/en/ports/beira/`,
    },
  },
}

// 贝拉走廊页：英文独占（与 /en/zimbabwe-fasteners-wholesale/ 同一策略），其余语种 301 到 /en/
export default async function BeiraCorridorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params
  const locale = (localeParam as Locale) || 'en'
  if (locale !== 'en') permanentRedirect('/en/ports/beira/')

  const faq = [
    {
      q: 'Which port is closest to Harare?',
      a: 'Beira, Mozambique. Sea freight from Qingdao or Tianjin to Beira is typically 20-30 days, then the road leg through Forbes or Mutare adds 1-3 days depending on border queues. Plan 30-35 days door to door.',
    },
    {
      q: 'Is Beira or Durban better for Zimbabwe?',
      a: 'Beira is shorter on both sea and inland distance; Durban has more sailings and steadier schedules but adds 5 days or more door to door. We quote CIF against both ports so you can compare landed cost.',
    },
    {
      q: 'Does the rainy season affect Beira shipments?',
      a: 'Yes. The November to March rainy season slows port handling and the road leg, and border queues get longer. Build that buffer into the delivery date instead of adding it after a delay.',
    },
    {
      q: 'Which countries does the Beira corridor serve?',
      a: 'Zimbabwe, Zambia, Malawi, Mozambique and south-eastern DRC. Zambia and Malawi can also be served through Dar es Salaam, and Botswana through Durban or Walvis Bay.',
    },
    {
      q: 'How much fits in one 20GP container?',
      a: 'Roughly 25-28 tonnes of fasteners depending on the item mix and coating. Mixed sizes are loaded with the heavy cartons at the bottom, and the count must match the packing list.',
    },
  ]

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/en/` },
      { '@type': 'ListItem', position: 2, name: 'Beira Corridor', item: `${SITE_URL}/en/ports/beira/` },
    ],
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  const corridorRows = [
    ['Beira port (Mozambique)', 'Main discharge port for central Mozambique and transit cargo to Zimbabwe, Zambia, Malawi and south-eastern DRC', 'Sea 20-30 days from Qingdao / Tianjin'],
    ['Forbes / Mutare border (Zimbabwe)', 'Road entry from Beira into Zimbabwe', '1-3 days in the dry season; longer in the rains'],
    ['Beitbridge border (South Africa-Zimbabwe)', 'Alternative route when cargo lands in Durban', 'Chronically busy, 1-3 days of queueing'],
    ['Durban (South Africa)', 'More sailings, steadier schedule, longer door to door', 'Sea plus road: 35-40 days to Harare'],
    ['20GP container', 'Loading reference for fastener orders', 'Roughly 25-28 tonnes, item and coating dependent'],
  ]

  return (
    <div className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <nav aria-label="Breadcrumb" className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-3 text-sm text-gray-500 flex flex-wrap items-center gap-1">
          <Link href="/en/" className="hover:text-[#0A3D62]">Home</Link>
          <span>/</span>
          <span className="text-gray-800 font-medium">Beira Corridor</span>
        </div>
      </nav>

      <section className="bg-gradient-to-r from-[#0A3D62] to-[#1A5F7A] text-white py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">
            Beira Corridor: Port, Borders and Transit Times for Southern Africa
          </h1>
          <p className="text-xl max-w-3xl">
            Beira is the shortest sea route into Zimbabwe, Zambia, Malawi and south-eastern DRC. This page puts the sea leg,
            the border posts, the documents and the container maths in one place, so an inland buyer can price a delivery
            date instead of guessing one.
          </p>
        </div>
      </section>

      {/* 可摘取摘要块：定义句 + 数字 + 结论 */}
      <section className="py-12 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-4">The corridor in one paragraph</h2>
          <div className="bg-white border-l-4 border-[#0A3D62] p-6 rounded">
            <p className="text-lg text-gray-800 mb-3">
              <strong>The Beira Corridor is the shortest sea-to-inland route for landlocked southern Africa.</strong> Cargo
              lands at Beira in Mozambique and moves by road into Zimbabwe through Forbes or Mutare, then on to Zambia,
              Malawi and south-eastern DRC.
            </p>
            <p className="text-gray-700 mb-3">
              From Qingdao or Tianjin, sea transit to Beira is typically 20-30 days. The road leg to Harare or Bulawayo adds
              1-3 days in the dry season depending on border queues, so a Beira-routed fastener order is usually 30-35 days
              door to door. Production is 15-20 days for stocked sizes and 20-30 days for made-to-order items before that.
            </p>
            <p className="text-gray-700">
              <strong>Plan the November-March rainy season into the delivery date, not on top of it.</strong> Port handling
              and the road leg both slow down, and border queues get longer in that window.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-2">Corridor nodes, side by side</h2>
          <p className="text-gray-600 mb-6">
            Typical ranges, not a sailing schedule. We confirm the exact routing and the CIF number in writing against your
            carton list.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-3 border-b border-gray-200 w-1/4">Node</th>
                  <th className="text-left p-3 border-b border-gray-200 w-2/5">What it does</th>
                  <th className="text-left p-3 border-b border-gray-200">Typical timing</th>
                </tr>
              </thead>
              <tbody className="text-gray-700">
                {corridorRows.map(([node, role, timing]) => (
                  <tr key={node}>
                    <td className="p-3 border-b border-gray-100 font-semibold">{node}</td>
                    <td className="p-3 border-b border-gray-100">{role}</td>
                    <td className="p-3 border-b border-gray-100">{timing}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="py-12 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-2xl font-bold mb-4">Documents per Beira shipment</h2>
            <ul className="space-y-2 text-gray-700">
              <li>• Commercial invoice and packing list with carton weights</li>
              <li>• Bill of lading (to Beira, or through B/L to Harare / Lusaka where agreed)</li>
              <li>• CCPIT certificate of origin</li>
              <li>• Mill test certificate per heat number</li>
              <li>• Dimensional and visual inspection report</li>
            </ul>
            <p className="mt-4 text-sm text-gray-500">
              Clearance at Beira and the inland border is handled by your clearing agent; we supply the document set and
              correct it if anything is queried.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-bold mb-4">Where this ships from and to</h2>
            <ul className="space-y-3 text-gray-700">
              <li>
                <Link href="/en/zimbabwe-fasteners-wholesale/" className="text-[#0A3D62] underline">
                  Fastener wholesale for Zimbabwe (Harare, Bulawayo, Mutare)
                </Link>
              </li>
              <li>
                <Link href="/en/markets/zambia/" className="text-[#0A3D62] underline">
                  Fastener wholesale for Zambia (Lusaka, Copperbelt)
                </Link>
              </li>
              <li>
                <Link href="/en/markets/mozambique/" className="text-[#0A3D62] underline">
                  Fastener wholesale for Mozambique (Beira, Nampula)
                </Link>
              </li>
              <li>
                <Link href="/en/products/ibr-nails/" className="text-[#0A3D62] underline">
                  IBR roofing nails: length by sheet and purlin spacing
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 2026-12-03 P3: Corridor field notes —— en 独占页，5 条链接指向真实存在的走廊文章 */}
      <section className="py-12 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-4">Corridor field notes</h2>
          <ul className="space-y-3 text-gray-700">
            <li>
              <Link href="/en/industry/china-zimbabwe-fastener-shipping-container-guide/" className="text-[#0A3D62] underline">
                Fasteners to Zimbabwe: the Beira Corridor route
              </Link>
            </li>
            <li>
              <Link href="/en/industry/fastener-supply-chain-africa-beira-corridor/" className="text-[#0A3D62] underline">
                Beira Corridor fastener supply chain
              </Link>
            </li>
            <li>
              <Link href="/en/industry/zimbabwe-import-duty-fastener-tariff-2026/" className="text-[#0A3D62] underline">
                Zimbabwe fastener import duty: 2026 tariff codes
              </Link>
            </li>
            <li>
              <Link href="/en/industry/drc-mining-concession-fastener-logistics/" className="text-[#0A3D62] underline">
                DRC mining fastener logistics via Beira
              </Link>
            </li>
            <li>
              <Link href="/en/industry/harare-fastener-distributor-supplier-guide/" className="text-[#0A3D62] underline">
                Harare fastener distributors and lead times
              </Link>
            </li>
          </ul>
        </div>
      </section>

      <section className="py-12 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-6">Beira corridor questions</h2>
          <div className="space-y-4">
            {faq.map(item => (
              <details key={item.q} className="bg-gray-50 rounded p-4 shadow-sm">
                <summary className="font-semibold cursor-pointer">{item.q}</summary>
                <p className="mt-2 text-gray-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 px-4 bg-[#0A3D62] text-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold mb-3">Price a Beira-routed order</h2>
          <p className="mb-6 max-w-3xl">
            Send the item, size, quantity and destination city. We answer with the FOB price, the indicative freight to
            Beira, and a delivery window that already includes the corridor buffer.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/en/products/" className="bg-white text-[#0A3D62] px-6 py-3 rounded font-semibold hover:bg-gray-100">
              Browse products
            </Link>
            <a
              href="https://wa.me/8615963409951"
              className="bg-green-500 text-white px-6 py-3 rounded font-semibold hover:bg-green-600"
            >
              WhatsApp: +86-159-6340-9951
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}

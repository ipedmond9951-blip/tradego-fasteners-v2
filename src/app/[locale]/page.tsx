import type { Metadata } from 'next'
import { locales, t, type Locale } from '@/i18n'
import HeroSection from '@/components/HeroSection'
import AboutSection from '@/components/AboutSection'
import WhyChooseUs from '@/components/WhyChooseUs'
import ProductGrid from '@/components/ProductGrid'
import CertificationsSection from '@/components/CertificationsSection'
import FAQSection from '@/components/FAQSection'
import TestimonialsSection from '@/components/TestimonialsSection'
import InquiryForm from '@/components/InquiryForm'
import { GeoPromotion } from '@/components/GeoContent'
import HomeLocalizedGuides from '@/components/HomeLocalizedGuides'
import ShareButtons from '@/components/ShareButtons'
import VideoSection from '@/components/VideoSection'
import SocialLinksSection from '@/components/SocialLinksSection'
import StatisticsSection from '@/components/StatisticsSection'
import SourcesSection from '@/components/SourcesSection'
import LocalBusinessSchema from '@/components/LocalBusinessSchema'
import HomeVideoSchema from '@/components/HomeVideoSchema'
import { navLabels, pick, schemaCopy, shareCopy } from '@/lib/uiCopy'
import { productNames, productDescriptions, pick as pickPd } from '@/lib/productI18n'
import { featuredSlugs } from '@/lib/productCategories'
import { allProducts } from '@/lib/products'
import { getFaq } from '@/lib/faqI18n'
import { clampDescription } from '@/lib/seo'

// 首页：canonical 必须按语种自指，否则 9 个非英语首页被 /en 吸收
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: lp } = await params
  const loc = (lp as Locale) || 'en'
  const site = 'https://www.tradego-fasteners.com'
  return {
    alternates: {
      canonical: `${site}/${loc}/`,
      languages: Object.fromEntries([
        ['x-default', `${site}/en/`],
        ...locales.map(l => [l, `${site}/${l}/`])
      ]),
    },
  }
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export default async function LocalePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: localeParam } = await params
  const locale = (localeParam as Locale) || 'en'
  const site = 'https://www.tradego-fasteners.com'
  // ItemList 用本地化的产品名与描述，并给出本语种产品页 URL（原先是硬编码英文、且 URL 缺语种）
  const itemListElement = featuredSlugs
    .map(slug => allProducts.find(p => p.slug === slug))
    .filter((p): p is (typeof allProducts)[number] => Boolean(p))
    .map((product, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Product',
        name: pickPd(productNames[product.slug], locale),
        description: clampDescription(pickPd(productDescriptions[product.slug], locale), 90),
        url: `${site}/${locale}/products/${product.slug}/`,
        brand: { '@type': 'Brand', name: 'TradeGo' },
        // 2026-11-26 GSC「产品摘要缺 offers/review/aggregateRating」修复：
        // ItemList 里的 Product 也是独立实体，没有 offers 会被判为严重问题（8 个语种首页共 8 条 URL）。
        // 价格口径与 ProductSchema.tsx 一致（USD / 每件），不做促销语义。
        offers: {
          '@type': 'Offer',
          url: `${site}/${locale}/products/${product.slug}/`,
          priceCurrency: 'USD',
          price: product.pricePerPiece.toFixed(3),
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      },
    }))

  return (
    <>
      <script
        id="product-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: pick(schemaCopy.itemListName, locale),
            inLanguage: locale === 'zh' ? 'zh-CN' : locale,
            itemListElement,
          }),
        }}
      />

      {/* FAQPage Structured Data for Google Rich Results */}
      <script
        id="faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            inLanguage: locale === 'zh' ? 'zh-CN' : locale,
            mainEntity: getFaq(locale).map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }),
        }}
      />

      {/* BreadcrumbList Structured Data */}
      <script
        id="breadcrumb-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            inLanguage: locale === 'zh' ? 'zh-CN' : locale,
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: pick(navLabels.home, locale), item: `${site}/${locale}/` },
              { '@type': 'ListItem', position: 2, name: pick(navLabels.products, locale), item: `${site}/${locale}/products/` },
            ],
          }),
        }}
      />

      {/* LocalBusiness 仅在首页与联系页输出；Organization 由布局全站注入一次 */}
      <LocalBusinessSchema locale={locale} />
      {/* VideoObject 仅首页输出，与 VideoSection 三条真实视频一一对应；其它页面零 VideoObject */}
      <HomeVideoSchema locale={locale} />

      <HeroSection locale={locale} />

      {/* Products first: mobile buyers should reach the grid in one swipe */}
      <ProductGrid locale={locale} />

            <div className="container mx-auto px-4">
        <GeoPromotion />
        
        {/* Social Share Buttons */}
        <div className="max-w-3xl mx-auto py-4">
          <ShareButtons 
            label={t(locale, 'industry.share')}
            url={`https://www.tradego-fasteners.com/${locale}/`}
            title={pick(shareCopy.title, locale)}
            description={pick(shareCopy.desc, locale)}
          />
        </div>
      </div>
      <AboutSection locale={locale} />
      <WhyChooseUs locale={locale} />

      {/* 英文技术深内容仅英文站保留；非英语站改为展示本语种的同主题文章卡片（零英文泄漏） */}
      {locale === 'en' ? (
        <>
      {/* Application Scenarios - content depth for SEO */}
      <section className="py-12 md:py-16 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-6">Fastener Applications & Industries</h2>
          <p className="text-gray-600 text-center max-w-3xl mx-auto mb-10 text-sm md:text-base">Our fasteners serve African construction and industrial projects. From residential buildings to commercial developments, TradeGo supplies fasteners for projects across the region with sea freight options.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-bold text-primary-900 mb-2">🏗️ Construction & Building</h3>
              <p className="text-gray-600 text-sm">Drywall screws for interior framing, IBR nails for roofing installations, and structural bolts for steel connections. Meeting DIN, ANSI, and SABS standards for African construction projects.</p>
              <a href={`/${locale}/industry/timber-construction-fasteners-africa/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600 text-sm mt-2 inline-block">→ Learn more: Timber Construction Fasteners</a>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-bold text-primary-900 mb-2">⚙️ Manufacturing & Assembly</h3>
              <p className="text-gray-600 text-sm">Self-drilling screws for metal-to-metal fastening, hex bolts and nuts for machinery assembly. Available in carbon steel, stainless steel, and zinc-plated finishes with custom specifications.</p>
              <a href={`/${locale}/industry/high-tensile-structural-bolts-guide/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600 text-sm mt-2 inline-block">→ Learn more: High-Tensile Bolts</a>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-bold text-primary-900 mb-2">🏠 Roofing & Cladding</h3>
              <p className="text-gray-600 text-sm">IBR nails with umbrella heads for corrugated roofing, self-drilling screws with EPDM washers for metal roof installations.</p>
              <a href={`/${locale}/industry/ibr-roofing-nails-installation-guide/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600 text-sm mt-2 inline-block">→ Learn more: IBR Roofing Installation</a>
            </div>
          </div>
        </div>
      </section>

      {/* Technical Product Guide - comprehensive content for SEO */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-6">Complete Fastener Technical Guide</h2>
          <p className="text-gray-600 text-center mb-12 text-sm md:text-base">Expert reference for selecting the right fasteners for your application. Understand specifications, standards, and best practices (factory manufacturing since 2004; export entity established 2022).</p>

          {/* Drywall Screws Guide */}
          <div className="mb-10">
            <h3 className="text-xl md:text-2xl font-bold text-primary-900 mb-4">Drywall Screws: Complete Technical Specifications</h3>
            <p className="text-gray-700 mb-4 text-sm md:text-base leading-relaxed">
              Drywall screws are essential fasteners for interior construction, specifically designed for attaching gypsum board to wood or metal studs. At TradeGo Fasteners, we manufacture two primary thread types: coarse thread (W-type) for wood studs and fine thread (S-type) for metal studs. Our drywall screws feature bugle head design that prevents damage to the gypsum paper surface while providing excellent holding power. <a href={`/${locale}/industry/drywall-screws-complete-guide/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">Read our complete drywall screws guide</a> for more detailed technical specifications.
            </p>
            <div className="bg-primary-50 rounded-lg p-4 md:p-6 mb-4">
              <h4 className="font-semibold text-primary-900 mb-3">Standard Specifications</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div><strong>Sizes:</strong> 3.5mm, 3.9mm, 4.2mm, 4.8mm diameters; 25mm to 100mm lengths</div>
                <div><strong>Standards:</strong> DIN 7505, GB/T 15856, ANSI/ASME B18.6.1</div>
                <div><strong>Materials:</strong> Carbon steel (C1022), Stainless steel 304/410</div>
                <div><strong>Finishes:</strong> Zinc plated, black phosphate, galvanized</div>
                <div><strong>Head Type:</strong> Bugle head (countersunk)</div>
                <div><strong>Drive Type:</strong> Phillips #2, Square drive available</div>
              </div>
            </div>
            <p className="text-gray-700 text-sm md:text-base leading-relaxed">
              For optimal performance, select screw length that penetrates at least 19mm (3/4&quot;) into the stud. Common applications include residential interior walls, commercial office partitions, and ceiling installations. Our black phosphate finish provides superior holding power in wood studs, while zinc plating offers corrosion resistance for metal stud applications. <a href={`/${locale}/#inquiry`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">Contact our team</a> for custom thread patterns and specialized coatings for humid environments.
            </p>
          </div>

          {/* Self-Drilling Screws Guide */}
          <div className="mb-10">
            <h3 className="text-xl md:text-2xl font-bold text-primary-900 mb-4">Self-Drilling Screws (TEK Screws): Metal-to-Metal Solutions</h3>
            <p className="text-gray-700 mb-4 text-sm md:text-base leading-relaxed">
              Self-drilling screws, commonly known as TEK screws, eliminate the need for pre-drilling in metal-to-metal applications. The integrated drill point (TEK point) creates the pilot hole and threads in a single operation, significantly reducing installation time and labor costs. TradeGo manufactures self-drilling screws with drill points rated for different metal thicknesses, from TEK 2 (up to 0.8mm steel) to TEK 5 (up to 12.5mm steel). <a href={`/${locale}/industry/roofing-screws-epdm-washer-guide/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">Learn more about EPDM washers for roofing applications</a>.
            </p>
            <div className="bg-primary-50 rounded-lg p-4 md:p-6 mb-4">
              <h4 className="font-semibold text-primary-900 mb-3">Drill Point Selection Guide</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-primary-100">
                    <tr><th className="p-2 text-left">Point Type</th><th className="p-2 text-left">Metal Thickness</th><th className="p-2 text-left">Application</th></tr>
                  </thead>
                  <tbody className="bg-white">
                    <tr><td className="p-2 border">TEK 2</td><td className="p-2 border">Up to 0.8mm</td><td className="p-2 border">Light gauge steel, HVAC ductwork</td></tr>
                    <tr><td className="p-2 border">TEK 3</td><td className="p-2 border">0.8mm - 2.5mm</td><td className="p-2 border">Metal roofing, wall cladding</td></tr>
                    <tr><td className="p-2 border">TEK 4</td><td className="p-2 border">2.5mm - 5.0mm</td><td className="p-2 border">Structural steel, heavy framing</td></tr>
                    <tr><td className="p-2 border">TEK 5</td><td className="p-2 border">5.0mm - 12.5mm</td><td className="p-2 border">Heavy steel sections, bridge work</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-gray-700 text-sm md:text-base leading-relaxed">
              For roofing applications, we recommend self-drilling screws with EPDM washers for superior waterproofing. The washer compresses against the metal surface to create a watertight seal. Available in hex washer head (most common for power tool driving) and pan head (for applications requiring flush or low-profile finish). All our self-drilling screws comply with DIN 7504 and are tested for drill point hardness (HRC 50-55) to ensure consistent drilling performance. Request <a href={`/${locale}/#inquiry`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">custom drill point specifications</a> for your specific material thickness.
            </p>
          </div>

          {/* Bolts & Nuts Guide */}
          <div className="mb-10">
            <h3 className="text-xl md:text-2xl font-bold text-primary-900 mb-4">Industrial Bolts & Nuts: Grade Selection & Applications</h3>
            <p className="text-gray-700 mb-4 text-sm md:text-base leading-relaxed">
              Hex bolts and nuts form the backbone of structural and mechanical connections across industries. Understanding strength grades is essential for selecting the right fastener. TradeGo manufactures and stocks bolts from Grade 4.8 (general purpose) through Grade 12.9 (high-strength structural applications). Each grade indicates the bolt&apos;s tensile strength and yield point ratio, critical for safety-critical applications. <a href={`/${locale}/industry/high-tensile-structural-bolts-guide/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">Read our guide on high-tensile structural bolts</a> for applications requiring superior strength.
            </p>
            <div className="bg-primary-50 rounded-lg p-4 md:p-6 mb-4">
              <h4 className="font-semibold text-primary-900 mb-3">Bolt Grade Comparison Chart</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-primary-100">
                    <tr><th className="p-2 text-left">Grade</th><th className="p-2 text-left">Tensile Strength</th><th className="p-2 text-left">Yield Strength</th><th className="p-2 text-left">Typical Applications</th></tr>
                  </thead>
                  <tbody className="bg-white">
                    <tr><td className="p-2 border">4.8</td><td className="p-2 border">400 MPa</td><td className="p-2 border">320 MPa</td><td className="p-2 border">Light machinery, furniture, general construction</td></tr>
                    <tr><td className="p-2 border">8.8</td><td className="p-2 border">800 MPa</td><td className="p-2 border">640 MPa</td><td className="p-2 border">Automotive, heavy equipment, structural steel</td></tr>
                    <tr><td className="p-2 border">10.9</td><td className="p-2 border">1000 MPa</td><td className="p-2 border">900 MPa</td><td className="p-2 border">Bridge construction, cranes, high-stress applications</td></tr>
                    <tr><td className="p-2 border">12.9</td><td className="p-2 border">1200 MPa</td><td className="p-2 border">1080 MPa</td><td className="p-2 border">Racing components, aerospace, extreme loads</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-gray-700 text-sm md:text-base leading-relaxed">
              All TradeGo bolts are manufactured to international standards: DIN 933 (full thread hex bolts), DIN 931 (partial thread hex bolts), ISO 4014/4017 (metric hex bolts), and ANSI/ASME B18.2.1 (imperial hex bolts). Matching nuts are available in DIN 934 (standard hex nuts) and DIN 6915 (structural nuts for high-strength applications). We offer hot-dip galvanized finish for outdoor and marine environments, with zinc thickness of 45-85 microns per ISO 1461. <a href={`/${locale}/#inquiry`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">Request mill certificates</a> and test reports with your order.
            </p>
          </div>

          {/* IBR Nails Guide */}
          <div className="mb-10">
            <h3 className="text-xl md:text-2xl font-bold text-primary-900 mb-4">IBR Nails: Roofing Fasteners for Corrugated Steel</h3>
            <p className="text-gray-700 mb-4 text-sm md:text-base leading-relaxed">
              IBR (Inverted Box Rib) nails are specialized roofing fasteners designed for securing corrugated steel roofing sheets to wooden or steel purlins. The distinctive umbrella head (also called dome head or button head) provides a broad bearing surface on the roofing sheet. <a href={`/${locale}/industry/ibr-roofing-nails-installation-guide/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">See our detailed IBR roofing installation guide</a> for best practices.
            </p>
            <div className="bg-primary-50 rounded-lg p-4 md:p-6 mb-4">
              <h4 className="font-semibold text-primary-900 mb-3">IBR Nail Specifications</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div><strong>Diameter:</strong> 2.5mm, 3.1mm, 3.5mm, 4.0mm</div>
                <div><strong>Length:</strong> 30mm to 100mm</div>
                <div><strong>Head Diameter:</strong> 10mm to 14mm (umbrella/dome)</div>
                <div><strong>Shank Types:</strong> Smooth, ring shank, screw shank</div>
                <div><strong>Finish:</strong> Hot-dip galvanized (HDG), sherardized</div>
              </div>
            </div>
            <p className="text-gray-700 text-sm md:text-base leading-relaxed">
              For maximum pull-out resistance, we recommend ring shank IBR nails. The annular rings create a mechanical lock with the wood fibers, providing up to 40% greater withdrawal resistance compared to smooth shank nails. Hot-dip galvanized finish ensures corrosion protection for 20+ years in most environments. For coastal or industrial areas with high salt/chemical exposure, consider sherardized finish (zinc flake coating) for enhanced corrosion resistance. <a href={`/${locale}/#inquiry`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">Get a quote for your roofing project</a> with quantity discounts for bulk orders.
            </p>
          </div>

          {/* Material Selection Guide */}
          <div className="mb-6">
            <h3 className="text-xl md:text-2xl font-bold text-primary-900 mb-4">Material Selection Guide: Choosing the Right Steel</h3>
            <p className="text-gray-700 mb-4 text-sm md:text-base leading-relaxed">
              Selecting the appropriate material for your fasteners is critical for performance and longevity. TradeGo offers fasteners in multiple steel grades, each suited to specific environmental conditions and load requirements. Carbon steel fasteners offer excellent strength-to-cost ratio for indoor applications. For outdoor use, zinc plating or hot-dip galvanizing provides necessary corrosion protection. Stainless steel fasteners (304 and 316 grades) are recommended for food processing, chemical plants, and marine applications where corrosion resistance is paramount. <a href={`/${locale}/industry/fastener-corrosion-resistance-guide/`} className="text-primary-700 underline underline-offset-2 decoration-primary-600/40 hover:decoration-primary-600">Learn more about fastener corrosion resistance</a>.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <h4 className="font-semibold mb-2">Carbon Steel</h4>
                <p className="text-sm text-gray-600">Cost-effective for indoor use. Requires surface treatment (zinc, black oxide) for corrosion resistance. Available in all strength grades.</p>
              </div>
              <div className="bg-white border rounded-lg p-4">
                <h4 className="font-semibold mb-2">Stainless Steel 304</h4>
                <p className="text-sm text-gray-600">Excellent corrosion resistance for most environments. Food-safe. Lower strength than carbon steel (typically A2-70/A2-80 grade).</p>
              </div>
              <div className="bg-white border rounded-lg p-4">
                <h4 className="font-semibold mb-2">Stainless Steel 316</h4>
                <p className="text-sm text-gray-600">Marine grade. Superior resistance to salt water and chloride environments. Essential for coastal and offshore applications.</p>
              </div>
            </div>

            {/* Related Resources Section - Internal Links */}
            <div className="mt-10 pt-8 border-t border-gray-200">
              <h3 className="text-xl md:text-2xl font-bold text-primary-900 mb-6">📚 Related Resources</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <a href={`/${locale}/industry/construction-fastener-standards-comparison/`} className="block bg-white border rounded-lg p-4 hover:border-primary-500 hover:shadow-md transition-all">
                  <h4 className="font-semibold text-primary-900 mb-1">Construction Standards Comparison</h4>
                  <p className="text-sm text-gray-600">Compare DIN, ANSI, and SABS fastener standards for construction projects.</p>
                </a>
                <a href={`/${locale}/industry/anchor-bolts-selection-guide/`} className="block bg-white border rounded-lg p-4 hover:border-primary-500 hover:shadow-md transition-all">
                  <h4 className="font-semibold text-primary-900 mb-1">Anchor Bolts Selection Guide</h4>
                  <p className="text-sm text-gray-600">Choose the right anchor bolts for foundation and structural applications.</p>
                </a>
                <a href={`/${locale}/industry/bolt-grade-markings-guide/`} className="block bg-white border rounded-lg p-4 hover:border-primary-500 hover:shadow-md transition-all">
                  <h4 className="font-semibold text-primary-900 mb-1">Bolt Grade Markings</h4>
                  <p className="text-sm text-gray-600">Understand bolt grade markings to ensure proper strength selection.</p>
                </a>
                <a href={`/${locale}/industry/stainless-steel-bolts-africa-guide/`} className="block bg-white border rounded-lg p-4 hover:border-primary-500 hover:shadow-md transition-all">
                  <h4 className="font-semibold text-primary-900 mb-1">Stainless Steel for Africa</h4>
                  <p className="text-sm text-gray-600">Guide to stainless steel fasteners for African environments.</p>
                </a>
              </div>
            </div>

          </div>
        </div>
      </section>
        </>
      ) : (
        <HomeLocalizedGuides locale={locale} />
      )}
      {/* Statistics Section - trust numbers */}
      <StatisticsSection locale={locale} />

      {/* Sources & References Section - E-E-A-T signals */}
      <SourcesSection locale={locale} />

      {/* Video Content Section - factory tour, product showcase, testimonials */}
      <VideoSection locale={locale} />

      <SocialLinksSection locale={locale} />

      <FAQSection locale={locale} />
      <TestimonialsSection locale={locale} />
      <CertificationsSection locale={locale} />
      <InquiryForm locale={locale} />
    </>
  )
}

// 2026-11-24 额度治理: 本页由 generateStaticParams 全量预生成, 显式声明纯静态,
// 让 CDN 直接返回预渲染结果, 不再每次请求都进 ISR 读缓存 (降低 ISR Reads / FoT / CPU).
export const dynamic = 'force-static'
export const revalidate = false

import { ogLocaleOf } from '@/lib/seo'
import { Metadata } from 'next'
import { OG_IMAGE } from '@/lib/og'
import { locales, type Locale } from '@/i18n'
import { legalNoteCopy, lastUpdatedCopy, pick } from '@/lib/uiCopy'
import Footer from '@/components/Footer'
import Header from '@/components/Header'

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const loc = (locale as Locale) || 'en'
  
  const titles: Record<string, string> = {
    en: 'Terms of Service',
    zh: '服务条款',
    es: 'Términos de Servicio',
    fr: 'Conditions d\'Utilisation',
    ar: 'شروط الخدمة',
    pt: 'Termos de Serviço',
    ru: 'Условия Обслуживания',
    ja: '利用規約',
    de: 'Nutzungsbedingungen',
    hi: 'सेवा की शर्तें',
  }

  const descriptions: Record<string, string> = {
    en: 'TradeGo Fasteners Terms of Service - Read our terms and conditions for using our website and services.',
    zh: '服务条款界定网站内容与资料下载的授权边界、询价与订单的合同成立方式、责任范围和争议所适用的法律，供客户在采购前了解双方的权利与义务。',
    es: 'Condiciones de servicio de TradeGo Fasteners: consulte las condiciones de uso de nuestro sitio y servicios.',
    fr: 'Conditions d’utilisation de TradeGo Fasteners : consultez les conditions d’utilisation de notre site et de nos services.',
    pt: 'Termos de Serviço da TradeGo Fasteners: conheça as condições de uso do nosso site e dos nossos serviços.',
    ar: 'توضّح شروط خدمة TradeGo Fasteners قواعد استعمال tradego-fasteners.com: تأكيد طلبات المواصفات، وحقوق المحتوى، ومعالجة البيانات.',
    ru: 'Условия обслуживания TradeGo Fasteners: правила использования сайта и услуг.',
    ja: 'TradeGo Fasteners の利用規約：当サイトおよびサービスのご利用条件をご確認ください。',
    de: 'Nutzungsbedingungen von TradeGo Fasteners: Bedingungen für die Nutzung unserer Website und Services.',
    hi: 'TradeGo Fasteners की सेवा शर्तें: हमारी वेबसाइट और सेवाओं के उपयोग की शर्तें पढ़ें।',
  }

  return {
    // 2026-12-11：原来只有 "Privacy Policy"（14 宽），SERP 大半展示位空着，
    // 体检 title-short 里 8–9 条就是它；补品牌尾缀，H1 不动
    title: `${titles[loc] || titles.en} | TradeGo Fasteners`,
    description: descriptions[loc] || descriptions.en,
    openGraph: {
      title: `${titles[loc] || titles.en} | TradeGo Fasteners`,
      description: descriptions[loc] || descriptions.en,
      locale: ogLocaleOf(loc),
      url: `https://www.tradego-fasteners.com/${loc}/terms/`,
      type: 'website',
      images: [OG_IMAGE],
    },
    alternates: {
      canonical: `https://www.tradego-fasteners.com/${loc}/terms/`,
      languages: Object.fromEntries([
        ['x-default', 'https://www.tradego-fasteners.com/en/terms/'],
        ...locales.map(l => [l, `https://www.tradego-fasteners.com/${l}/terms/`]),
      ]),
    },
  }
}

const content: Record<string, { title: string; sections: { heading: string; text: string }[] }> = {
  en: {
    title: 'Terms of Service',
    sections: [
      {
        heading: 'Agreement to Terms',
        text: 'By accessing and using the TradeGo Fasteners website, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our website.'
      },
      {
        heading: 'Products and Services',
        text: 'TradeGo Fasteners sells industrial fasteners including but not limited to: drywall screws, self-drilling screws, bolts, nuts, washers, and related hardware. All products are sold in accordance with applicable industry standards.'
      },
      {
        heading: 'Pricing and Payment',
        text: 'Prices are subject to change without notice. Payment terms are as agreed upon in writing between TradeGo and the customer. We accept various payment methods including wire transfer, PayPal, and major credit cards.'
      },
      {
        heading: 'Shipping, FOB Terms and Returns',
        text: 'All export orders are quoted FOB China ports (Qingdao, Tianjin, Shanghai). Ocean freight, insurance, destination duties and customs clearance are arranged and paid by the buyer. Quoted delivery times are production lead times; transit time depends on the vessel booked by the buyer. Where an indicative sea freight is shown (for example US$120 per tonne to US ports), it is an estimate for comparison only and the final freight is confirmed at booking. Bulk B2B goods are made or sourced to order and are not returnable for buyer\'s remorse or for specification changes requested after order confirmation. Quality claims (size, grade, finish or quantity) must be raised within 14 days of container arrival with photos and inspection evidence, and are settled by replacement or credit note. Custom, special-order and cut-to-length items are non-returnable.'
      },
      {
        heading: 'Returns and Refunds',
        text: 'Returns must be authorized in advance. Products must be in original condition for returns. Custom or special-order items are non-returnable. Refunds are processed within 14 business days of receiving returned goods.'
      },
      {
        heading: 'Warranty',
        text: 'Products are warranted to be free from defects in material and workmanship under normal use for a period of 12 months from date of invoice. This warranty does not cover damage caused by misuse, abuse, or improper installation.'
      },
      {
        heading: 'Limitation of Liability',
        text: 'TradeGo Fasteners shall not be liable for any indirect, incidental, special, or consequential damages arising out of the use of our products or services. Our liability is limited to the purchase price of the products.'
      },
      {
        heading: 'Intellectual Property',
        text: 'All content on this website, including text, graphics, logos, and images, is the property of TradeGo Fasteners and is protected by copyright laws.'
      },
      {
        heading: 'Contact Information',
        text: 'For questions about these Terms of Service, please contact us at info@tradego-fasteners.com.'
      }
    ]
  },
  zh: {
    title: '服务条款',
    sections: [
      {
        heading: '条款同意',
        text: '通过访问和使用TradeGo紧固件网站，您同意受这些服务条款的约束。如果您不同意这些条款，请不要使用我们的网站。'
      },
      {
        heading: '产品和服务',
        text: 'TradeGo紧固件销售工业紧固件，包括但不限于：干墙螺丝、自钻螺丝、螺栓、螺母、垫圈及相关五金件。所有产品均按照适用的行业标准销售。'
      },
      {
        heading: '价格和支付',
        text: '价格如有变动，恕不另行通知。付款条款根据TradeGo与客户之间的书面协议确定。我们接受各种付款方式，包括电汇、PayPal和主要信用卡。'
      },
      {
        heading: '运输和交付',
        text: '运费根据重量、尺寸和目的地计算。交货时间仅为估计值，可能因地点和选择的运输方式而有所不同。TradeGo对承运商造成的延误不承担责任。'
      },
      {
        heading: '运输、FOB 条款与退货',
        text: '所有出口订单均按中国港口 FOB 报价（青岛、天津、上海）：海运费、保险、目的港关税与清关由买方承担；报价交期为生产周期，运输时间取决于买方订舱船期；页面如标示指示海运费（例如至美国港口 120 美元/吨），仅为便于比价的估算，最终运费以订舱确认为准。B2B 散货按订单生产或采购，不接受因买方自身原因（不再需要、下单后改规格）的无理由退货。质量异议（规格、等级、表面处理或数量不符）须在集装箱到港后 14 天内提供照片与检验证据提出，以补货或折让方式解决。定制、特殊订货与定尺切割产品不可退货。'
      },
      {
        heading: '保修',
        text: '产品在正常使用条件下，自发票日期起12个月内保证无材料和工艺缺陷。本保修不涵盖因误用、滥用或安装不当造成的损坏。'
      },
      {
        heading: '责任限制',
        text: 'TradeGo紧固件对因使用我们的产品或服务而产生的任何间接、偶然、特殊或后果性损害不承担责任。我们的责任仅限于产品的购买价格。'
      },
      {
        heading: '知识产权',
        text: '本网站上的所有内容，包括文本、图形、徽标和图像，均为TradeGo Fasteners的财产，受版权法保护。'
      },
      {
        heading: '联系信息',
        text: '如对这些服务条款有疑问，请通过info@tradego-fasteners.com与我们联系。'
      }
    ]
  }
}

const fallbackContent = {
  title: 'Terms of Service',
  sections: [
    {
      heading: 'Agreement to Terms',
      text: 'By accessing and using the TradeGo Fasteners website, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our website.'
    },
    {
      heading: 'Products and Services',
      text: 'TradeGo Fasteners sells industrial fasteners including but not limited to: drywall screws, self-drilling screws, bolts, nuts, washers, and related hardware. All products are sold in accordance with applicable industry standards.'
    },
    {
      heading: 'Pricing and Payment',
      text: 'Prices are subject to change without notice. Payment terms are as agreed upon in writing between TradeGo and the customer. We accept various payment methods including wire transfer, PayPal, and major credit cards.'
    },
    {
      heading: 'Shipping, FOB Terms and Returns',
      text: 'All export orders are quoted FOB China ports (Qingdao, Tianjin, Shanghai). Ocean freight, insurance, destination duties and customs clearance are arranged and paid by the buyer. Quoted delivery times are production lead times; transit time depends on the vessel booked by the buyer. Where an indicative sea freight is shown (for example US$120 per tonne to US ports), it is an estimate for comparison only and the final freight is confirmed at booking. Bulk B2B goods are made or sourced to order and are not returnable for buyer\'s remorse or for specification changes requested after order confirmation. Quality claims (size, grade, finish or quantity) must be raised within 14 days of container arrival with photos and inspection evidence, and are settled by replacement or credit note. Custom, special-order and cut-to-length items are non-returnable.'
    },
    {
      heading: 'Returns and Refunds',
      text: 'Returns must be authorized in advance. Products must be in original condition for returns. Custom or special-order items are non-returnable. Refunds are processed within 14 business days of receiving returned goods.'
    },
    {
      heading: 'Warranty',
      text: 'Products are warranted to be free from defects in material and workmanship under normal use for a period of 12 months from date of invoice. This warranty does not cover damage caused by misuse, abuse, or improper installation.'
    },
    {
      heading: 'Limitation of Liability',
      text: 'TradeGo Fasteners shall not be liable for any indirect, incidental, special, or consequential damages arising out of the use of our products or services. Our liability is limited to the purchase price of the products.'
    },
    {
      heading: 'Intellectual Property',
      text: 'All content on this website, including text, graphics, logos, and images, is the property of TradeGo Fasteners and is protected by copyright laws.'
    },
    {
      heading: 'Contact Information',
      text: 'For questions about these Terms of Service, please contact us at info@tradego-fasteners.com.'
    }
  ]
}

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const loc = (locale as Locale) || 'en'
  const pageContent = content[loc] || fallbackContent

  return (
    <>
      <Header locale={loc} />
      <main className="min-h-screen bg-white">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white py-16 md:py-20">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-3xl md:text-4xl font-bold mb-4">{pageContent.title}</h1>
              <p className="text-slate-300">{pick(lastUpdatedCopy, loc).replace('{d}', '2026-01-15')}</p>
              {loc !== 'en' && (
                <p className="text-xs text-slate-400 mt-3 max-w-2xl mx-auto">
                  {pick(legalNoteCopy, loc)}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="py-12 md:py-16">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-3xl mx-auto">
              {pageContent.sections.map((section, index) => (
                <div key={index} className="mb-10">
                  <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">
                    {section.heading}
                  </h2>
                  <p className="text-gray-600 leading-relaxed">
                    {section.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer locale={loc} />
    </>
  )
}

// 2026-11-24 额度治理: 本页由 generateStaticParams 全量预生成, 显式声明纯静态,
// 让 CDN 直接返回预渲染结果, 不再每次请求都进 ISR 读缓存 (降低 ISR Reads / FoT / CPU).
export const dynamic = 'force-static'
export const revalidate = false

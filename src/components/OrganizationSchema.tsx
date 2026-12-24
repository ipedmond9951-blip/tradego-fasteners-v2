import { orgCopy, pick } from '@/lib/uiCopy'

interface OrganizationSchemaProps {
  locale?: string
}

export default function OrganizationSchema({ locale = 'en' }: OrganizationSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': 'https://www.tradego-fasteners.com/#organization',
    name: 'TradeGo Fasteners',
    alternateName: 'TradeGo',
    url: 'https://www.tradego-fasteners.com',
    logo: {
      '@type': 'ImageObject',
      url: 'https://www.tradego-fasteners.com/images/logo.png',
      width: 512,
      height: 512,
    },
    image: 'https://www.tradego-fasteners.com/images/factory.jpg',
    description: pick(orgCopy.description, locale),
    slogan: pick(orgCopy.slogan, locale),
    // 出口法律主体（Weifang Aiming Import & Export Co., Ltd.）注册于 2022；工厂自 2004 起生产（见 description）。
    foundingDate: '2022',
    foundingLocation: {
      '@type': 'Place',
      name: 'China',
    },
    numberOfEmployees: {
      '@type': 'QuantitativeValue',
      value: '150',
      unitCode: 'E39',
    },
    annualRevenue: {
      '@type': 'QuantitativeValue',
      value: '50000000',
      unitCode: 'USD',
    },
    legalName: 'Weifang Aiming Import & Export Co., Ltd.',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'West side of Beiyangtou Village, Taitou Town, Shouguang',
      addressLocality: 'Weifang',
      addressRegion: 'Shandong',
      postalCode: '262735',
      addressCountry: 'CN',
    },
    // P2-2: 明确标示工厂物理地点，与 LocalBusiness 避免无差别重复描述
    location: {
      '@type': 'Place',
      name: 'TradeGo Fasteners Production Facility',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'West side of Beiyangtou Village, Taitou Town, Shouguang',
        addressLocality: 'Weifang',
        addressRegion: 'Shandong',
        postalCode: '262735',
        addressCountry: 'CN',
      },
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+86-159-6340-9951',
      whatsapp: '+8615963409951',
      email: 'sales@tradego-fasteners.com',
      contactType: 'sales',
      availableLanguage: ['English', 'Chinese', 'Spanish', 'French', 'Portuguese', 'Arabic', 'Russian', 'Japanese', 'Hindi'],
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '18:00',
      timeZone: 'Asia/Shanghai',
    },
    // sameAs 只放实测可访问的官方账号（2026-11-25 用已登录真浏览器逐个打开核对，FB/IG/Quora/Reddit 对 curl 有反爬，不能只信状态码）
    sameAs: [
      // 2026-12-04 换新号：老号 @tradegofasteners 已被 Meta 永久停用
      // 2026-12-24 新号 @tradego.fasteners 亦被停权（身份不实），已从 sameAs 摘除，
      // 申诉恢复后再加回，避免结构化数据指向死链。
      'https://www.facebook.com/profile.php?id=61596617862433',
      'https://x.com/tradego_fast',
      'https://www.youtube.com/@TradeGoFasteners',
      'https://www.quora.com/profile/Edmond-Zhang-18',
      'https://www.reddit.com/user/TradeGoFasteners/',
      'https://vk.com/club243755689',
      // 2026-12-01 GEO: 自有内容阵地（A 线实测 200 可访问）。sameAs 的作用是让回答引擎
      // 用"多来源交叉核验"确认这是同一个实体，而不是只看主站单方面自述。
      'https://tradegofasteners.wordpress.com/',
      'https://sites.google.com/view/tradego-fasteners',
      'https://issuu.com/tradegofasteners',
    ],

    // 十种语言与 llms.txt "Languages supported" 一一对应，供多语种问答直接判定可沟通语言。
    knowsLanguage: ['en', 'zh', 'es', 'fr', 'pt', 'ar', 'ru', 'ja', 'de', 'hi'],

    // 主要市场国别（与 llms.txt "Primary markets" 同源），让"非洲哪国买紧固件"这类查询能落到实体上。
    areaServed: [
      'Zimbabwe',
      'South Africa',
      'Kenya',
      'Nigeria',
      'Zambia',
      'Mozambique',
      'Botswana',
      'Tanzania',
      'Ghana',
      'Democratic Republic of the Congo',
    ].map(name => ({ '@type': 'Country', name })),

    // 2026-12-01 GEO: knowsAbout 给回答引擎一个"这家到底懂哪一块"的实体锚点。
    // 只列实际在做、站内有对应产品页与指南的品类与标准，不写证书、不写产能承诺。
    knowsAbout: [
      'IBR roofing nails',
      'drywall screws',
      'self-drilling TEK screws',
      'concrete anchors and wedge anchors',
      'hex bolts and heavy hex bolts',
      'lock nuts and flange nuts',
      'threaded rods and studs',
      'binding wire and tie wire',
      'hot-dip galvanizing (ISO 1461)',
      'zinc plating and Ruspert-class coatings',
      'fastener standards: SABS 1195, DIN 931/933/934, ISO 4014/4017/4032, ISO 898-1, ASTM F1667, ASTM A153, ISO 4042',
      'African construction and mining fastener procurement',
    ],

    // hasCredential 已移除（2026-11-25）。结构化数据里的 "made to SABS 1195 spec" 属无条件的强断言，
    // 与 llms.txt / 关于页 "certificate available on request / documented with test reports" 的口径不一致，
    // 被 AI 交叉核验时会变成实体不可信证据。认证信息统一由页面正文与 llms.txt 以可核实措辞承载。
    makesOffer: {
      '@type': 'Offer',
      areaServed: {
        '@type': 'Place',
        name: 'Worldwide — primary focus: Southern Africa, East Africa, West Africa, Middle East, Southeast Asia, Latin America',
      },
      availableDeliveryMethod: ['Sea Freight', 'Air Freight', 'Express'],
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

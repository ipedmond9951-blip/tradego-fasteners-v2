import fs from 'fs'
import path from 'path'

// 2026-11-25 额度整改: 原实现每次请求都进函数 + 自己 fetch 一次 /llms.txt(回源),
// AI 爬虫对 llms.txt 抓取很频繁, 是 Fast Origin Transfer / Fluid CPU 的固定损耗。
// 改为构建期读 public/llms.txt 生成 10 份静态文本, 之后由 CDN 直接返回, 内容逻辑不变。
export const dynamic = 'force-static'
export const revalidate = false
export const dynamicParams = false

const locales = ['en', 'zh', 'es', 'ar', 'fr', 'pt', 'ru', 'ja', 'de', 'hi'] as const

export function generateStaticParams() {
  return locales.map(locale => ({ locale }))
}

const localeHeaders: Record<string, string> = {
  en: '# English Version (TradeGo Fasteners - llms.txt)',
  zh: '# 中文版本 (TradeGo 紧固件 - llms.txt)',
  es: '# Versión en Español (TradeGo Fasteners - llms.txt)',
  ar: '# النسخة العربية (TradeGo Fasteners - llms.txt)',
  fr: '# Version Française (TradeGo Fasteners - llms.txt)',
  pt: '# Versão em Português (TradeGo Fasteners - llms.txt)',
  ru: '# Русская версия (TradeGo Fasteners - llms.txt)',
  ja: '# 日本語版 (TradeGo Fasteners - llms.txt)',
  de: '# Deutsche Version (TradeGo Fasteners - llms.txt)',
  hi: '# हिंदी संस्करण (TradeGo Fasteners - llms.txt)',
}

// 2026-12-01: 分语种速读段。原来 10 份 llms.txt 只有标题是本地语言、正文全是英文，
// AI 在 es/pt/de 语境里引用时只能自己翻译，容易翻错数字。这里给每个语种一段
// 母语事实摘要，数字与 public/llms.txt 的 Canonical numbers 严格一致。
const localeDigests: Record<string, string> = {
  en: `## At a glance
- TradeGo Fasteners is a China-based fastener exporter serving 20+ African countries; its factory has manufactured fasteners since 2004 and its export entity was established in 2022.
- Annual capacity 50,000+ tons; 50+ containers shipped to African ports every month.
- Products to SABS 1195 / DIN / ISO dimensions: drywall screws, self-drilling screws, hex bolts, nuts, washers, IBR roofing nails, anchors.
- MOQ: 1 metric ton per size for bolts, nuts and washers (trial orders from 500 kg); 500 pcs per size for screws and roofing nails.
- Certification is arranged against the order: ISO 9001 and SABS documentation per order, mill test certificate with every shipment.
`,
  zh: `## 速览
- TradeGo 紧固件由潍坊爱明进出口有限公司（2022 年成立）出口，工厂自 2004 年起生产紧固件，服务 20 多个非洲国家。
- 年产能 50,000 吨以上；每月 50 多个集装箱发往非洲港口。
- 产品按 SABS 1195 / DIN / ISO 尺寸生产：干壁钉、自钻钉（TEK）、六角螺栓、螺母、垫圈、IBR 屋面钉、锚栓。
- 起订量：螺栓、螺母、垫圈按规格 1 公吨（试单 500 公斤起）；螺钉与钉类按规格 500 件。
- 认证按订单办理：ISO 9001 与 SABS 文件按单出具，每批随附材质证明（mill test certificate）。
`,
  es: `## Resumen
- TradeGo Fasteners es un exportador de fijaciones con base en China que atiende a más de 20 países africanos; su fábrica produce fijaciones desde 2004 y su entidad exportadora se constituyó en 2022.
- Capacidad anual superior a 50.000 toneladas; más de 50 contenedores al mes con destino a puertos africanos.
- Productos según dimensiones SABS 1195 / DIN / ISO: tornillos para yeso, tornillos autotaladrantes, tornillos hexagonales, tuercas, arandelas, clavos para cubierta IBR y anclajes.
- Pedido mínimo: 1 tonelada métrica por medida en tornillería estructural (pedidos de prueba desde 500 kg); 500 piezas por medida en tornillos y clavos.
- La certificación se gestiona según el pedido: documentación ISO 9001 y SABS por pedido, certificado de colada en cada embarque.
`,
  ar: `## لمحة سريعة
- TradeGo Fasteners مصدّر للمثبتات في الصين يخدم أكثر من 20 دولة أفريقية؛ يعمل مصنعها في إنتاج المثبتات منذ 2004، وتأسست شركتها المصدّرة عام 2022.
- الطاقة الإنتاجية السنوية أكثر من 50,000 طن؛ وأكثر من 50 حاوية شهريًا إلى الموانئ الأفريقية.
- منتجات وفق أبعاد SABS 1195 / DIN / ISO: براغي الجبس، براغي ذاتية الثقب، براغي سداسية، صواميل، حلقات، مسامير أسقف IBR ومراسي.
- الحد الأدنى للطلب: طن متري واحد لكل مقاس في البراغي والصواميل، (طلبات تجريبية من 500 كغ)؛ و500 قطعة لكل مقاس في البراغي والمسامير.
- الشهادات تُرتَّب حسب الطلب: وثائق ISO 9001 وSABS لكل طلب، وشهادة تحليل الصهر مع كل شحنة.
`,
  fr: `## En bref
- TradeGo Fasteners est un exportateur de fixations basé en Chine servant plus de 20 pays africains ; son usine fabrique des fixations depuis 2004 et son entité exportatrice a été créée en 2022.
- Capacité annuelle supérieure à 50 000 tonnes ; plus de 50 conteneurs par mois vers les ports africains.
- Produits aux dimensions SABS 1195 / DIN / ISO : vis à plâtre, vis autoperceuses, vis hexagonales, écrous, rondelles, clous de toiture IBR et ancrages.
- Commande minimale : 1 tonne métrique par dimension pour les vis et écrous structurels (commandes d'essai à partir de 500 kg) ; 500 pièces par dimension pour les vis et clous.
- La certification est organisée selon la commande : documents ISO 9001 et SABS par commande, certificat de coulée à chaque expédition.
`,
  pt: `## Em resumo
- A TradeGo Fasteners é uma exportadora de fixadores na China que atende mais de 20 países africanos; sua fábrica produz fixadores desde 2004 e sua entidade exportadora foi constituída em 2022.
- Capacidade anual superior a 50.000 toneladas; mais de 50 contêineres por mês para portos africanos.
- Produtos conforme dimensões SABS 1195 / DIN / ISO: parafusos para drywall, parafusos autobrocantes, parafusos sextavados, porcas, arruelas, pregos para telhado IBR e chumbadores.
- Pedido mínimo: 1 tonelada métrica por medida em parafusos e porcas estruturais (pedidos de teste a partir de 500 kg); 500 peças por medida em parafusos e pregos.
- A certificação é tratada por pedido: documentação ISO 9001 e SABS por pedido, certificado de corrida em cada embarque.
`,
  ru: `## Коротко
- TradeGo Fasteners — экспортёр крепежа из Китая, работающий более чем с 20 странами Африки; завод компании выпускает крепёж с 2004 года, а экспортная компания основана в 2022 году.
- Годовая мощность — более 50 000 тонн; более 50 контейнеров в месяц в африканские порты.
- Продукция по размерам SABS 1195 / DIN / ISO: саморезы для гипсокартона, самосверлящие винты, болты с шестигранной головкой, гайки, шайбы, гвозди для кровли IBR, анкеры.
- Минимальный заказ: 1 метрическая тонна на типоразмер для болтов, гаек и шайб (пробные партии от 500 кг); 500 шт. на типоразмер для саморезов и гвоздей.
- Сертификация оформляется под заказ: документы ISO 9001 и SABS по заказу, сертификат на плавку в каждой отгрузке.
`,
  ja: `## 概要
- TradeGo Fasteners は中国の締結部品輸出商で、アフリカ 20 か国以上に供給しています。工場は 2004 年から締結部品を製造し、輸出主体は 2022 年に設立されました。
- 年間生産能力 50,000 トン以上、アフリカ向けに毎月 50 コンテナ以上を出荷。
- SABS 1195 / DIN / ISO 寸法の製品：ボードビス、セルフドリリングビス、六角ボルト、ナット、ワッシャー、IBR 屋根釘、アンカー。
- 最小ロット：ボルト・ナット・ワッシャーはサイズ別 1 メトリックトン（試注文は 500kg から）、ビス・釘はサイズ別 500 個。
- 認証は注文単位で手配：ISO 9001・SABS の書類は注文ごと、ミルテスト証明書は出荷ごとに添付。
`,
  de: `## Auf einen Blick
- TradeGo Fasteners ist ein Verbindungselemente-Exporteur aus China und liefert in über 20 afrikanische Länder; das Werk fertigt seit 2004 Verbindungselemente, die Exportgesellschaft wurde 2022 gegründet.
- Jahreskapazität über 50.000 Tonnen; über 50 Container pro Monat in afrikanische Häfen.
- Produkte nach SABS 1195 / DIN / ISO: Trockenbau-Schrauben, selbstbohrende Schrauben, Sechskantschrauben, Muttern, Scheiben, IBR-Dachnägel, Anker.
- Mindestbestellmenge: 1 Tonne je Größe bei Schrauben, Muttern und Scheiben (Testbestellungen ab 500 kg); 500 Stück je Größe bei Schrauben und Nägeln.
- Zertifizierung wird je Auftrag geregelt: ISO 9001- und SABS-Dokumente pro Auftrag, Werkszeugnis mit jeder Lieferung.
`,
  hi: `## संक्षेप में
- TradeGo Fasteners चीन स्थित फास्टनर निर्यातक है जो 20 से अधिक अफ्रीकी देशों को आपूर्ति करता है; इसका कारखाना 2004 से फास्टनर बनाता है और निर्यात इकाई 2022 में स्थापित हुई।
- वार्षिक क्षमता 50,000 टन से अधिक; अफ्रीकी बंदरगाहों के लिए हर महीने 50 से अधिक कंटेनर।
- SABS 1195 / DIN / ISO आयामों के उत्पाद: ड्राईवॉल स्क्रू, सेल्फ-ड्रिलिंग स्क्रू, हेक्स बोल्ट, नट, वॉशर, IBR छत कीलें और एंकर।
- न्यूनतम ऑर्डर: बोल्ट, नट और वॉशर में प्रति साइज़ 1 मीट्रिक टन (ट्रायल ऑर्डर 500 किग्रा से); स्क्रू और कीलों में प्रति साइज़ 500 पीस।
- प्रमाणन ऑर्डर के अनुसार: प्रति ऑर्डर ISO 9001 और SABS दस्तावेज़, हर शिपमेंट के साथ मिल टेस्ट सर्टिफिकेट।
`,
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string }> }
) {
  const { locale } = await params

  const file = path.join(process.cwd(), 'public', 'llms.txt')
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : '# TradeGo Fasteners\n'
  const header = localeHeaders[locale] || localeHeaders.en
  const digest = localeDigests[locale] || ''
  const localizedText = text
    .replace(/^# TradeGo Fasteners.*$/m, header)
    // 头行之后插入母语摘要，再接英文 canonical 正文
    .replace(header, digest ? `${header}\n\n${digest}` : header)

  return new Response(localizedText, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  })
}

import { exportCopy } from '@/lib/exportCopy'
import { Metadata } from 'next'
import { OG_IMAGE } from '@/lib/og'
import Link from 'next/link'
import { locales, type Locale } from '@/i18n'
import BreadcrumbSchema from '@/components/BreadcrumbSchema'
import { clampDescription, ogLocaleOf } from '@/lib/seo'

const SITE = 'https://www.tradego-fasteners.com'

type Card = { h: string; sub: string; items: string[] }
type Copy = {
  title: string
  desc: string
  h1: string
  lead: string
  cards: Card[]
  ctaH: string
  ctaP: string
  btn: string
  btn2: string
  updated: string
}

const COPY: Record<string, Copy> = {
  en: {
    title: 'Export Docs: Mill Certs, COC, SGS/BV Inspection | TradeGo',
    desc: exportCopy.en.inspection + ' ' + exportCopy.en.mill,
    h1: 'Documents & inspection',
    lead: exportCopy.en.manufacturing,
    cards: [
      {
        h: 'Standard document set',
        sub: exportCopy.en.packing,
        items: [
          'Commercial invoice and packing list with carton weights and dimensions',
          'Bill of lading, three originals plus telex release',
          'Certificate of origin issued through CCPIT',
          exportCopy.en.mill,
          'Dimensional and visual inspection report against the ordered standard',
        ],
      },
      {
        h: 'Third-party inspection',
        sub: exportCopy.en.inspection,
        items: [
          'Pre-shipment inspection while the goods are still in our warehouse',
          'Three to five working days notice, booked before the container is stuffed',
          'Sampling to ISO 2859-1 AQL 2.5, or to the plan in your purchase order',
        ],
      },
      {
        h: 'Destination conformity',
        sub: 'PVoC, SONCAP and COC handled before loading',
        items: [
          exportCopy.en.nigeria,
          exportCopy.en.eastAfrica,
          'We prepare the application pack: invoice, test reports, product photos, HS codes',
        ],
      },
      {
        h: 'What you can verify',
        sub: 'Fields on the mill test certificate',
        items: [
          'Heat number and producing mill name',
          'Chemical composition: C, Mn, Si, S, P',
          'Mechanical properties: tensile, yield, elongation',
          'Coating mass in g/m2 and coating thickness in µm',
          'Thread tolerance class 6g for bolts, 6H for nuts',
        ],
      },
    ],
    ctaH: 'Tell us the destination and the documents the file needs',
    ctaP: 'Send the port, the product list and any document the buyer or the bank requires. We reply with the exact document set, inspection option and lead time for that order.',
    btn: 'Request a quote',
    btn2: 'See products',
    updated: 'Last updated: 29 December 2026',
  },
  zh: {
    title: '出口单证与检验 - 材质书、原产地证、SGS/BV 验货 | TradeGo',
    desc: exportCopy.zh.inspection + ' ' + exportCopy.zh.mill,
    h1: '单证与检验',
    lead: exportCopy.zh.manufacturing,
    cards: [
      {
        h: '标准单证包',
        sub: exportCopy.zh.packing,
        items: [
          '商业发票、装箱单（含每箱毛重与尺寸）',
          '海运提单，三正本 + 电放',
          '原产地证，贸促会（CCPIT）签发',
          exportCopy.zh.mill,
          '按订单标准的尺寸与外观检验报告',
        ],
      },
      {
        h: '第三方验货',
        sub: exportCopy.zh.inspection,
        items: [
          '装柜前在仓库完成预装船检验',
          '提前 3–5 个工作日预约，留出整改时间',
          '抽样按 ISO 2859-1 AQL 2.5，或按你 PO 里的方案',
        ],
      },
      {
        h: '目的国合规',
        sub: 'PVoC、SONCAP、COC 装船前办完',
        items: [
          exportCopy.zh.nigeria,
          exportCopy.zh.eastAfrica,
          '申请资料由我们准备：发票、检测报告、产品照片、HS 编码',
        ],
      },
      {
        h: '你可以核对的内容',
        sub: '材质书上的字段',
        items: [
          '炉号与生产钢厂名称',
          '化学成分：C、Mn、Si、S、P',
          '力学性能：抗拉、屈服、延伸率',
          '镀层重量 g/m² 与镀层厚度 µm',
          '螺纹精度：螺栓 6g、螺母 6H',
        ],
      },
    ],
    ctaH: '告诉我们目的港和这单需要的单证',
    ctaP: '把港口、产品清单，以及买方或银行要求的单证发过来。我们按这单回复准确的单证包、检验方式和交期。',
    btn: '索取报价',
    btn2: '查看产品',
    updated: '最后更新：2026 年 12 月 29 日',
  },
  es: {
    title: 'Documentos de exportación: colada, COC, SGS/BV | TradeGo',
    desc: exportCopy.es.inspection + ' ' + exportCopy.es.mill,
    h1: 'Documentos e inspección',
    lead: exportCopy.es.manufacturing,
    cards: [
      { h: 'Juego documental estándar', sub: exportCopy.es.packing, items: ['Factura comercial y lista de bultos con pesos y medidas por caja', 'Conocimiento de embarque, tres originales más telex release', 'Certificado de origen emitido por CCPIT', exportCopy.es.mill, 'Informe dimensional y visual según la norma pedida'] },
      { h: 'Inspección de terceros', sub: exportCopy.es.inspection, items: [
          'Inspección previa al embarque, en almacén',
          'Aviso de tres a cinco días hábiles antes de cargar',
          'Muestreo ISO 2859-1 AQL 2.5 o el plan de su pedido',
        ] },
      { h: 'Conformidad de destino', sub: 'PVoC, SONCAP y COC antes de cargar', items: [
          exportCopy.es.nigeria,
          exportCopy.es.eastAfrica,
          'Preparamos el expediente: factura, informes, fotos, códigos HS',
        ] },
      { h: 'Qué puede verificar', sub: 'Campos del certificado de colada', items: ['Número de colada y acería', 'Composición química: C, Mn, Si, S, P', 'Propiedades mecánicas: tracción, límite elástico, alargamiento', 'Masa de recubrimiento g/m2 y espesor µm', 'Clase de tolerancia 6g en pernos, 6H en tuercas'] },
    ],
    ctaH: 'Indíquenos el destino y los documentos que necesita el expediente',
    ctaP: 'Envíe el puerto, la lista de productos y cualquier documento que exija el comprador o el banco. Respondemos con el juego documental exacto, la opción de inspección y el plazo.',
    btn: 'Solicitar cotización',
    btn2: 'Ver productos',
    updated: 'Última actualización: 29 de diciembre de 2026',
  },
  fr: {
    title: 'Documents export: matière, COC, SGS/BV | TradeGo',
    desc: exportCopy.fr.inspection + ' ' + exportCopy.fr.mill,
    h1: 'Documents et inspection',
    lead: exportCopy.fr.manufacturing,
    cards: [
      { h: 'Dossier documentaire standard', sub: exportCopy.fr.packing, items: ['Facture commerciale et liste de colisage avec poids et dimensions par carton', 'Connaissement, trois originaux plus telex release', 'Certificat d origine émis par la CCPIT', exportCopy.fr.mill, 'Rapport de contrôle dimensionnel et visuel selon la norme commandée'] },
      { h: 'Inspection tierce', sub: exportCopy.fr.inspection, items: [
          'Inspection avant expédition, en entrepôt',
          'Préavis de trois à cinq jours ouvrés avant chargement',
          'Échantillonnage ISO 2859-1 AQL 2.5 ou selon votre commande',
        ] },
      { h: 'Conformité destination', sub: 'PVoC, SONCAP et COC avant chargement', items: [
          exportCopy.fr.nigeria,
          exportCopy.fr.eastAfrica,
          'Nous préparons le dossier : facture, rapports, photos, codes SH',
        ] },
      { h: 'Ce que vous pouvez vérifier', sub: 'Champs du certificat matière', items: ['Numéro de coulée et acierie', 'Composition chimique : C, Mn, Si, S, P', 'Propriétés mécaniques : traction, limite élastique, allongement', 'Masse de revêtement g/m2 et épaisseur µm', 'Classe de tolérance 6g boulons, 6H écrous'] },
    ],
    ctaH: 'Indiquez la destination et les documents exigés par le dossier',
    ctaP: 'Envoyez le port, la liste produits et tout document demandé par l acheteur ou la banque. Nous répondons avec le dossier exact, l option d inspection et le délai.',
    btn: 'Demander un devis',
    btn2: 'Voir les produits',
    updated: 'Dernière mise à jour : 29 décembre 2026',
  },
  pt: {
    title: 'Documentos exportação: aciaria, COC, SGS/BV | TradeGo',
    desc: exportCopy.pt.inspection + ' ' + exportCopy.pt.mill,
    h1: 'Documentos e inspeção',
    lead: exportCopy.pt.manufacturing,
    cards: [
      { h: 'Conjunto documental padrão', sub: exportCopy.pt.packing, items: ['Fatura comercial e lista de volumes com pesos e medidas por caixa', 'Conhecimento de embarque, três originais mais telex release', 'Certificado de origem emitido pela CCPIT', exportCopy.pt.mill, 'Relatório dimensional e visual conforme a norma pedida'] },
      { h: 'Inspeção de terceiros', sub: exportCopy.pt.inspection, items: [
          'Inspeção pré-embarque no armazém',
          'Aviso de três a cinco dias úteis antes do carregamento',
          'Amostragem ISO 2859-1 AQL 2.5 ou o plano do seu pedido',
        ] },
      { h: 'Conformidade de destino', sub: 'PVoC, SONCAP e COC antes do embarque', items: [
          exportCopy.pt.nigeria,
          exportCopy.pt.eastAfrica,
          'Preparamos o dossiê: fatura, laudos, fotos, códigos HS',
        ] },
      { h: 'O que você pode verificar', sub: 'Campos do certificado de aciaria', items: ['Número da corrida e aciaria', 'Composição química: C, Mn, Si, S, P', 'Propriedades mecânicas: tração, escoamento, alongamento', 'Massa de revestimento g/m2 e espessura µm', 'Classe de tolerância 6g em parafusos, 6H em porcas'] },
    ],
    ctaH: 'Informe o destino e os documentos que o dossiê exige',
    ctaP: 'Envie o porto, a lista de produtos e qualquer documento pedido pelo comprador ou banco. Respondemos com o conjunto exato, a opção de inspeção e o prazo.',
    btn: 'Solicitar cotação',
    btn2: 'Ver produtos',
    updated: 'Última atualização: 29 de dezembro de 2026',
  },
  de: {
    title: 'Exportdokumente: Werkszeugnis, COC, SGS/BV | TradeGo',
    desc: exportCopy.de.inspection + ' ' + exportCopy.de.mill,
    h1: 'Dokumente & Prüfung',
    lead: exportCopy.de.manufacturing,
    cards: [
      { h: 'Standard-Dokumentensatz', sub: exportCopy.de.packing, items: ['Handelsrechnung und Packliste mit Gewicht und Maßen je Karton', 'Konnossement, drei Originale plus Telex Release', 'Ursprungszeugnis über die CCPIT', exportCopy.de.mill, 'Maß- und Sichtprüfbericht nach der bestellten Norm'] },
      { h: 'Fremdprüfung', sub: exportCopy.de.inspection, items: [
          'Verschiffungsprüfung im Lager vor dem Verladen',
          'Drei bis fünf Werktage Vorlauf, vor dem Stuffen gebucht',
          'Stichprobe nach ISO 2859-1 AQL 2.5 oder Ihrem Prüfplan',
        ] },
      { h: 'Bestimmungsland-Konformität', sub: 'PVoC, SONCAP und COC vor dem Verladen', items: [
          exportCopy.de.nigeria,
          exportCopy.de.eastAfrica,
          'Wir stellen das Antragspaket: Rechnung, Prüfberichte, Fotos, HS-Codes',
        ] },
      { h: 'Was Sie prüfen können', sub: 'Felder im Werkszeugnis', items: ['Schmelzennummer und Werk', 'Chemische Zusammensetzung: C, Mn, Si, S, P', 'Mechanische Werte: Zugfestigkeit, Streckgrenze, Dehnung', 'Schichtmasse g/m2 und Schichtdicke µm', 'Toleranzklasse 6g bei Schrauben, 6H bei Muttern'] },
    ],
    ctaH: 'Nennen Sie Zielhafen und die Dokumente, die der Vorgang braucht',
    ctaP: 'Senden Sie Hafen, Produktliste und alle Dokumente, die Käufer oder Bank verlangen. Wir antworten mit dem genauen Dokumentensatz, der Prüfoption und der Lieferzeit.',
    btn: 'Angebot anfordern',
    btn2: 'Produkte ansehen',
    updated: 'Zuletzt aktualisiert: 29. Dezember 2026',
  },
  ru: {
    title: 'Экспортные документы: сертификаты, COC, SGS/BV | TradeGo',
    desc: exportCopy.ru.inspection + ' ' + exportCopy.ru.mill,
    h1: 'Документы и инспекция',
    lead: exportCopy.ru.manufacturing,
    cards: [
      { h: 'Стандартный комплект', sub: exportCopy.ru.packing, items: ['Инвойс и упаковочный лист с весом и габаритами каждой коробки', 'Коносамент, три оригинала плюс telex release', 'Сертификат происхождения, выдает CCPIT', exportCopy.ru.mill, 'Отчет по размерам и внешнему виду по заказанному стандарту'] },
      { h: 'Независимая инспекция', sub: exportCopy.ru.inspection, items: [
          'Предотгрузочная инспекция на складе до загрузки',
          'Уведомление за 3–5 рабочих дней до загрузки контейнера',
          'Выборка по ISO 2859-1 AQL 2.5 или по плану в вашем заказе',
        ] },
      { h: 'Соответствие страны назначения', sub: 'PVoC, SONCAP и COC до отгрузки', items: [
          exportCopy.ru.nigeria,
          exportCopy.ru.eastAfrica,
          'Пакет готовим мы: инвойс, протоколы, фото, коды HS',
        ] },
      { h: 'Что можно проверить', sub: 'Поля сертификата качества', items: ['Номер плавки и завод', 'Химический состав: C, Mn, Si, S, P', 'Механические свойства: прочность, предел текучести, удлинение', 'Масса покрытия г/м2 и толщина мкм', 'Класс точности резьбы 6g для болтов, 6H для гаек'] },
    ],
    ctaH: 'Сообщите порт и документы, которые нужны по сделке',
    ctaP: 'Пришлите порт, список продукции и документы, которые требуют покупатель или банк. Ответим точным комплектом, вариантом инспекции и сроком.',
    btn: 'Запросить цену',
    btn2: 'Смотреть продукцию',
    updated: 'Обновлено 25 ноября 2026 г.',
  },
  ja: {
    title: '輸出書類と検査 - ミルシート、COC、SGS/BV | TradeGo',
    desc: exportCopy.ja.inspection + ' ' + exportCopy.ja.mill,
    h1: '書類と検査',
    lead: exportCopy.ja.manufacturing,
    cards: [
      { h: '標準書類一式', sub: exportCopy.ja.packing, items: ['インボイス、各箱の重量と寸法を記載したパッキングリスト', 'B/L 3通原本＋電送開放', 'CCPIT 発行の原産地証明書', exportCopy.ja.mill, '指定規格に基づく寸法・外観検査報告'] },
      { h: '第三者検査', sub: exportCopy.ja.inspection, items: [
          '倉庫での船積前検査',
          '積込みの3〜5営業日前までに予約',
          'ISO 2859-1 AQL 2.5 またはご発注の抜取方案',
        ] },
      { h: '仕向国コンプライアンス', sub: 'PVoC、SONCAP、COC を船積前に', items: [
          exportCopy.ja.nigeria,
          exportCopy.ja.eastAfrica,
          '申請書類は当方で用意：インボイス、試験報告、写真、HS コード',
        ] },
      { h: '確認できる項目', sub: 'ミルシートの記載', items: ['熱番と製造工場名', '化学成分：C、Mn、Si、S、P', '機械的性質：引張、降伏、伸び', 'めっき付着量 g/m2 と膜厚 µm', 'ねじ精度 6g（ボルト）、6H（ナット）'] },
    ],
    ctaH: '仕向港と必要書類をお知らせください',
    ctaP: '港、製品リスト、買主または銀行が求める書類をお送りください。その注文の正確な書類一式、検査方法、納期を返信します。',
    btn: '見積もりを依頼',
    btn2: '製品を見る',
    updated: '最終更新：29 декабря 2026 г.',
  },
  ar: {
    title: 'مستندات التصدير: شهادات المادة، COC، SGS/BV | TradeGo',
    desc: exportCopy.ar.inspection + ' ' + exportCopy.ar.mill,
    h1: 'المستندات والفحص',
    lead: exportCopy.ar.manufacturing,
    cards: [
      { h: 'مجموعة المستندات القياسية', sub: exportCopy.ar.packing, items: ['فاتورة تجارية وقائمة حزم بأوزان وأبعاد كل كرتون', 'بوليصة شحن، ثلاثة أصول مع telex release', 'شهادة منشأ صادرة عن CCPIT', exportCopy.ar.mill, 'تقرير فحص أبعاد ومظهر وفق المعيار المطلوب'] },
      { h: 'الفحص الخارجي', sub: exportCopy.ar.inspection, items: [
          'فحص قبل الشحن داخل المستودع',
          'إشعار قبل ثلاثة إلى خمسة أيام عمل من التحميل',
          'العينات وفق ISO 2859-1 AQL 2.5 أو خطة أمر الشراء',
        ] },
      { h: 'مطابقة بلد الوصول', sub: 'PVoC وSONCAP وCOC قبل التحميل', items: [
          exportCopy.ar.nigeria,
          exportCopy.ar.eastAfrica,
          'نجهّز ملف الطلب: الفاتورة والتقارير والصور ورموز HS',
        ] },
      { h: 'ما يمكنكم التحقق منه', sub: 'حقول شهادة المادة', items: ['رقم الصهر واسم المصنع', 'التركيب الكيميائي: C، Mn، Si، S، P', 'الخصائص الميكانيكية: الشد، الإخضاع، الاستطالة', 'وزن الطلاء g/m2 وسماكة الطلاء µm', 'درجة تفاوت اللولب 6g للمسامير و6H للصواميل'] },
    ],
    ctaH: 'أخبرونا بميناء الوصول والمستندات التي يحتاجها الملف',
    ctaP: 'أرسلوا الميناء وقائمة المنتجات وأي مستند يطلبه المشتري أو البنك. نرد بمجموعة المستندات الدقيقة وخيار الفحص والمهلة.',
    btn: 'اطلب عرض سعر',
    btn2: 'تصفح المنتجات',
    updated: 'آخر تحديث: 2026年12月29日',
  },
  hi: {
    title: 'निर्यात दस्तावेज़: मिल सर्टिफिकेट, COC, SGS/BV | TradeGo',
    desc: exportCopy.hi.inspection + ' ' + exportCopy.hi.mill,
    h1: 'दस्तावेज़ और निरीक्षण',
    lead: exportCopy.hi.manufacturing,
    cards: [
      { h: 'मानक दस्तावेज़ सेट', sub: exportCopy.hi.packing, items: ['कमर्शियल इनवॉइस और पैकिंग लिस्ट, हर कार्टन का वज़न व माप', 'बिल ऑफ लेडिंग, तीन ओरिजिनल और telex release', 'CCPIT से जारी सर्टिफिकेट ऑफ ओरिजिन', exportCopy.hi.mill, 'ऑर्डर किए मानक के अनुसार आयाम व दिखावट रिपोर्ट'] },
      { h: 'तीसरे पक्ष का निरीक्षण', sub: exportCopy.hi.inspection, items: [
          'गोदाम में लोडिंग से पहले निरीक्षण',
          'लोडिंग से 3–5 कार्यदिन पहले बुकिंग',
          'ISO 2859-1 AQL 2.5 या आपके PO का सैंपलिंग प्लान',
        ] },
      { h: 'गंतव्य अनुपालन', sub: 'PVoC, SONCAP और COC लोडिंग से पहले', items: [
          exportCopy.hi.nigeria,
          exportCopy.hi.eastAfrica,
          'आवेदन पैक हम बनाते हैं: इनवॉइस, टेस्ट रिपोर्ट, फोटो, HS कोड',
        ] },
      { h: 'आप क्या जाँच सकते हैं', sub: 'मिल सर्टिफिकेट के फ़ील्ड', items: ['हीट नंबर और मिल का नाम', 'रासायनिक संरचना: C, Mn, Si, S, P', 'यांत्रिक गुण: तन्य, यील्ड, बढ़ाव', 'कोटिंग भार g/m2 और मोटाई µm', 'थ्रेड टॉलरेंस 6g बोल्ट, 6H नट'] },
    ],
    ctaH: 'गंतव्य बंदरगाह और फ़ाइल के दस्तावेज़ बताइए',
    ctaP: 'बंदरगाह, उत्पाद सूची और खरीदार या बैंक के मांगे दस्तावेज़ भेजें। हम उस ऑर्डर का सटीक दस्तावेज़ सेट, निरीक्षण विकल्प और समय बताएँगे।',
    btn: 'कोटेशन का अनुरोध',
    btn2: 'उत्पाद देखें',
    updated: 'अंतिम अद्यतन: 29 ديسمبر 2026',
  },
}

const FAQ_EN = [
  {
    q: 'What documents ship with a TradeGo fastener order?',
    a: 'Commercial invoice and packing list with carton weights and dimensions; bill of lading, three originals plus telex release; certificate of origin issued through CCPIT; mill test certificate per heat number from the producing mill; dimensional and visual inspection report against the ordered standard.',
  },
  {
    q: 'Can I request a mill test certificate for the heat supplied?',
    a: exportCopy.en.mill,
  },
  {
    q: 'Can a third-party inspection be arranged before shipment?',
    a: 'Yes. SGS, BV, Intertek or your nominated agency inspect the goods before the container is stuffed, on three to five working days notice, with sampling to ISO 2859-1 AQL 2.5 or to the plan in your purchase order.',
  },
  {
    q: 'Who handles PVoC or SONCAP for destination clearance?',
    a: exportCopy.en.nigeria + ' ' + exportCopy.en.eastAfrica,
  },
  {
    q: 'What can I verify on the mill test certificate?',
    a: 'Heat number and producing mill, chemical composition (C, Mn, Si, S, P), mechanical properties (tensile, yield, elongation), coating mass in g/m2 and thickness in microns, and thread tolerance class 6g for bolts and 6H for nuts.',
  },
]

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const loc = ((locale as Locale) in COPY ? (locale as Locale) : 'en') as Locale
  const c = COPY[loc] || COPY.en
  return {
    title: c.title,
    // P2-6: 描述统一 clamp 兜底（句末/词边界），原文案不改写；单证类型词保留。
    description: clampDescription(c.desc),
    alternates: {
      canonical: `${SITE}/${loc}/documents/`,
      languages: Object.fromEntries(locales.map((l) => [l, `${SITE}/${l}/documents/`])),
    },
    openGraph: {
      title: c.title,
      description: c.desc,
      locale: ogLocaleOf(loc),
      url: `${SITE}/${loc}/documents/`,
      siteName: 'TradeGo Fasteners',
      type: 'website',
      // 2026-12-11：页面级 openGraph 浅覆盖会丢掉 layout 的 images，统一从这里补
      images: [OG_IMAGE],
    },
  }
}

export default async function DocumentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const loc = ((locale as Locale) in COPY ? (locale as Locale) : 'en') as Locale
  const c = COPY[loc] || COPY.en

  return (
    <main className="bg-gray-50">
      <BreadcrumbSchema locale={loc} pageName={c.h1} pageUrl="/documents" />
      {loc === 'en' && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: FAQ_EN.map((item) => ({
                '@type': 'Question',
                name: item.q,
                acceptedAnswer: { '@type': 'Answer', text: item.a },
              })),
            }),
          }}
        />
      )}
      <section className="bg-white border-b border-gray-100">
        <div className="container mx-auto px-4 py-12 md:py-16 max-w-4xl">
          <p className="text-primary-700 font-semibold text-sm uppercase tracking-wide mb-3">TradeGo Fasteners</p>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">{c.h1}</h1>
          <p className="text-gray-700 leading-relaxed">{c.lead}</p>
          <p className="mt-4 text-xs text-gray-500">{c.updated}</p>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="grid gap-6 md:grid-cols-2">
          {c.cards.map((card) => (
            <article key={card.h} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900">{card.h}</h2>
              <p className="text-sm text-primary-700 mt-1 mb-4">{card.sub}</p>
              <ul className="space-y-2.5 text-sm text-gray-700">
                {card.items.map((it) => (
                  <li key={it} className="flex gap-2">
                    <span className="text-primary-700 flex-shrink-0">·</span>
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="mt-10 bg-primary-700 text-white rounded-2xl p-8">
          <h2 className="text-xl font-bold mb-2">{c.ctaH}</h2>
          <p className="text-primary-50 leading-relaxed">{c.ctaP}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/${loc}/contact/`}
              className="inline-flex items-center px-5 py-3 rounded-lg bg-white text-primary-700 font-semibold hover:bg-primary-50 transition-colors"
            >
              {c.btn}
            </Link>
            <Link
              href={`/${loc}/products/`}
              className="inline-flex items-center px-5 py-3 rounded-lg border border-white/70 text-white font-semibold hover:bg-white/10 transition-colors"
            >
              {c.btn2}
            </Link>
          </div>
        </div>

      </section>
    </main>
  )
}

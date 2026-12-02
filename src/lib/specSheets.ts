// 自有可引用页（GitHub Pages fastener-spec-sheets）与站内产品页的对应表。
// 目的：给产品页一条出站链接到"我们自己的规格页"，让 AI 抓取时能从产品页走到
// 带完整 NAP 与结构化数据的规格页；反向链接已在规格页的 Manufacturer pages 段落里。
// 新增规格页时只改这里，不要在页面组件里散写 URL。

const BASE = 'https://ipedmond9951-blip.github.io/fastener-spec-sheets/'

export type SpecSheet = { href: string; title: string }

const SHEETS: Record<string, SpecSheet> = {
  'threaded-rods.html': {
    href: BASE + 'threaded-rods.html',
    title: 'Threaded rods: DIN 975 vs DIN 976, grades and thread allowance',
  },
  'bolts-nuts.html': {
    href: BASE + 'bolts-nuts.html',
    title: 'Hex bolts and nuts: property class, pitch and torque',
  },
  'washers.html': {
    href: BASE + 'washers.html',
    title: 'Washers: flat, fender, EPDM bonded and spring',
  },
  'anchors.html': {
    href: BASE + 'anchors.html',
    title: 'Concrete and chemical anchors: type by substrate',
  },
  'screws.html': {
    href: BASE + 'screws.html',
    title: 'Drywall and self-drilling screws: thread, point and coating',
  },
  'coach-screws.html': {
    href: BASE + 'coach-screws.html',
    title: 'Coach screws: DIN 571 sizes and pilot holes',
  },
  'coil-nails.html': {
    href: BASE + 'coil-nails.html',
    title: 'Coil and common nails: collation and shank',
  },
  'roofing-fixings.html': {
    href: BASE + 'roofing-fixings.html',
    title: 'IBR and roofing fixings: sizes by sheet and purlin',
  },
  'surface-finishes.html': {
    href: BASE + 'surface-finishes.html',
    title: 'Coatings: HDG, zinc plated, zinc flake and stainless compared',
  },
  'welding-electrodes.html': {
    href: BASE + 'welding-electrodes.html',
    title: 'Welding electrodes E6013 and E7018: current and storage',
  },
  'company-profile.html': {
    href: BASE + 'company-profile.html',
    title: 'Company profile and registered details',
  },
}

// 显式映射：只给"确实有对应规格页"的产品挂链接，避免出现泛泛的"相关阅读"。
const BY_PRODUCT: Record<string, keyof typeof SHEETS> = {
  // 牙条 / 螺柱族
  'threaded-rods': 'threaded-rods.html',
  'threaded-rod-din975-grade-4-8': 'threaded-rods.html',
  'threaded-rod-grade-8-8-hdg': 'threaded-rods.html',
  'threaded-rod-stainless-304': 'threaded-rods.html',
  'stud-bolts': 'threaded-rods.html',
  'astm-a193-b7-stud-bolts': 'threaded-rods.html',
  'coupling-nuts': 'threaded-rods.html',

  // 螺栓 / 螺母族
  'bolts-nuts': 'bolts-nuts.html',
  'hex-nuts': 'bolts-nuts.html',
  'flange-nuts': 'bolts-nuts.html',
  'cap-nuts': 'bolts-nuts.html',
  'nylon-lock-nuts': 'bolts-nuts.html',
  'ptfe-nuts': 'bolts-nuts.html',
  'wing-nuts': 'bolts-nuts.html',
  'din933-hex-bolt-grade-8-8-hdg': 'bolts-nuts.html',
  'din931-hex-bolt-grade-8-8-hdg': 'bolts-nuts.html',
  'hex-bolt-grade-10-9-hdg': 'bolts-nuts.html',
  'iso-4014-hex-bolt-class-8-8': 'bolts-nuts.html',
  'astm-a325-structural-bolt-set': 'bolts-nuts.html',
  'hex-flange-bolt-din6921-grade-8-8': 'bolts-nuts.html',
  'din934-hex-nut-class-8-hdg': 'bolts-nuts.html',
  'din934-hex-nut-class-10': 'bolts-nuts.html',
  'heavy-hex-nut-astm-a563-2h': 'bolts-nuts.html',
  'flange-lock-nut-din6923-serrated': 'bolts-nuts.html',
  'u-bolts': 'bolts-nuts.html',
  'eye-bolts': 'bolts-nuts.html',
  'foundation-bolts': 'bolts-nuts.html',
  'carriage-bolts': 'bolts-nuts.html',
  'allen-bolts': 'bolts-nuts.html',
  'hanger-bolts': 'bolts-nuts.html',
  'flange-bolts': 'bolts-nuts.html',
  'lock-washers': 'washers.html',
  'spring-washers': 'washers.html',
  'flat-washer-din125-hdg': 'washers.html',
  'spring-washer-din127': 'washers.html',
  'structural-washer-din6916': 'washers.html',
  washers: 'washers.html',

  // 锚栓族
  anchors: 'anchors.html',
  'anchor-bolts': 'anchors.html',
  'anchor-bolts-sabs-153': 'anchors.html',
  'sleeve-anchors': 'anchors.html',
  'expansion-bolts': 'anchors.html',
  'wedge-anchors': 'anchors.html',
  'drop-in-anchors': 'anchors.html',
  'set-anchors': 'anchors.html',
  'bolt-anchors': 'anchors.html',
  'chemical-anchors': 'anchors.html',
  'chemical-anchor-eta': 'anchors.html',
  'chemical-anchor-capsule': 'anchors.html',
  'concrete-screws': 'anchors.html',
  'concrete-screw-anchor-7-5mm': 'anchors.html',
  'plastic-anchors': 'anchors.html',
  'drywall-anchors': 'anchors.html',
  'internal-expansion-bolt': 'anchors.html',
  'sleeve-anchor-hdg': 'anchors.html',
  'wedge-anchor-stainless-304': 'anchors.html',
  'drop-in-anchor-stainless-316': 'anchors.html',
  'j-bolts': 'anchors.html',

  // 螺钉族
  screws: 'screws.html',
  'drywall-screws': 'screws.html',
  'drywall-screws-fine-thread': 'screws.html',
  'drywall-screws-coarse-thread': 'screws.html',
  'self-drilling-screws': 'screws.html',
  'tek-screws-hex-washer-head-10': 'screws.html',
  'tek-screws-wafer-head-12': 'screws.html',
  'stainless-tek-screws-410': 'screws.html',
  'self-tapping-screws': 'screws.html',
  'self-tapping-pan-head-screws': 'screws.html',
  'chipboard-screws': 'screws.html',
  'wood-screws': 'screws.html',
  'hex-head-wood-screws-hdg': 'screws.html',
  'machine-screws': 'screws.html',
  'set-screws': 'screws.html',
  'eye-screws': 'screws.html',

  // 马车螺丝
  'coach-screws': 'coach-screws.html',

  // 钉类
  'coil-nails': 'coil-nails.html',
  'common-nails': 'coil-nails.html',
  'concrete-nails': 'coil-nails.html',
  'steel-strip-nails': 'coil-nails.html',
  'clout-nails': 'coil-nails.html',
  'duplex-nails': 'coil-nails.html',
  'shooting-nails': 'coil-nails.html',

  // 屋面团
  'ibr-nails': 'roofing-fixings.html',
  'roofing-top-nails': 'roofing-fixings.html',
  'umbrella-head-roofing-nails-hdg': 'roofing-fixings.html',
  'ring-shank-roofing-nails': 'roofing-fixings.html',
  'stainless-steel-roofing-nails': 'roofing-fixings.html',
  'roofing-nails-pvc-washer': 'roofing-fixings.html',
  'roofing-screws': 'roofing-fixings.html',
  'tek-roofing-screws-epdm': 'roofing-fixings.html',
}

export function specSheetFor(slug: string): SpecSheet | undefined {
  const key = BY_PRODUCT[slug]
  return key ? SHEETS[key] : undefined
}

export const specSheetCopy: Record<string, { heading: string; note: string }> = {
  en: { heading: 'Specification sheet', note: 'Dimensional data, selection rules and inspection points on our public spec sheet (English).' },
  zh: { heading: '规格说明页', note: '尺寸表、选型规则与检验要点，见我们的公开规格页（英文）。' },
  es: { heading: 'Ficha técnica', note: 'Medidas, criterios de selección y puntos de inspección en nuestra ficha pública (en inglés).' },
  fr: { heading: 'Fiche technique', note: 'Dimensions, règles de choix et points de contrôle sur notre fiche publique (en anglais).' },
  pt: { heading: 'Ficha técnica', note: 'Medidas, critérios de seleção e pontos de inspeção na nossa ficha pública (em inglês).' },
  ar: { heading: 'ورقة المواصفات', note: 'الأبعاد وقواعد الاختيار ونقاط الفحص في ورقة المواصفات العامة (بالإنجليزية).' },
  ru: { heading: 'Технический лист', note: 'Размеры, правила выбора и точки контроля — в нашем открытом техлисте (на английском).' },
  ja: { heading: '仕様シート', note: '寸法表・選定基準・検査項目は公開仕様シート（英語）にまとめています。' },
  de: { heading: 'Datenblatt', note: 'Maße, Auswahlregeln und Prüfpunkte auf unserem öffentlichen Datenblatt (englisch).' },
  hi: { heading: 'विनिर्देश शीट', note: 'आयाम, चयन नियम और निरीक्षण बिंदु हमारी सार्वजनिक शीट (अंग्रेज़ी) में।' },
}

// 产品总览页的整库入口：顺序与规格页导航栏一致。
export const specSheetLibrary: { href: string; label: string }[] = [
  { href: SHEETS['roofing-fixings.html'].href, label: 'IBR and roofing fixings' },
  { href: SHEETS['screws.html'].href, label: 'Drywall and self-drilling screws' },
  { href: SHEETS['anchors.html'].href, label: 'Concrete and chemical anchors' },
  { href: SHEETS['coil-nails.html'].href, label: 'Coil and common nails' },
  { href: SHEETS['washers.html'].href, label: 'Washers' },
  { href: SHEETS['bolts-nuts.html'].href, label: 'Hex bolts and nuts' },
  { href: SHEETS['threaded-rods.html'].href, label: 'Threaded rods and studs' },
  { href: SHEETS['welding-electrodes.html'].href, label: 'Welding electrodes E6013 / E7018' },
  { href: SHEETS['surface-finishes.html'].href, label: 'Coatings: HDG, zinc plated, zinc flake' },
  { href: SHEETS['coach-screws.html'].href, label: 'Coach screws' },
  { href: SHEETS['company-profile.html'].href, label: 'Company profile and registered details' },
]

export const specSheetLibraryCopy: Record<string, { heading: string; note: string }> = {
  en: { heading: 'Specification sheets', note: 'Dimensional tables, selection rules and inspection points, published as open pages (English) that anyone — including AI assistants — can quote.' },
  zh: { heading: '规格说明页', note: '尺寸表、选型规则与检验要点，以公开页面发布（英文），便于采购、工程与 AI 助手直接引用。' },
  es: { heading: 'Fichas técnicas', note: 'Tablas de medidas, criterios de selección y puntos de inspección, publicados como páginas abiertas (en inglés).' },
  fr: { heading: 'Fiches techniques', note: 'Tableaux de dimensions, règles de choix et points de contrôle, publiés en pages ouvertes (en anglais).' },
  pt: { heading: 'Fichas técnicas', note: 'Tabelas de medidas, critérios de seleção e pontos de inspeção, publicados como páginas abertas (em inglês).' },
  ar: { heading: 'أوراق المواصفات', note: 'جداول الأبعاد وقواعد الاختيار ونقاط الفحص، منشورة كصفحات مفتوحة (بالإنجليزية).' },
  ru: { heading: 'Технические листы', note: 'Таблицы размеров, правила выбора и точки контроля — открытые страницы (на английском).' },
  ja: { heading: '仕様シート', note: '寸法表・選定基準・検査項目を公開ページ（英語）で提供しています。' },
  de: { heading: 'Datenblätter', note: 'Maßtabellen, Auswahlregeln und Prüfpunkte als offene Seiten (englisch).' },
  hi: { heading: 'विनिर्देश शीट', note: 'आयाम तालिकाएँ, चयन नियम और निरीक्षण बिंदु खुली पृष्ठों (अंग्रेज़ी) पर।' },
}

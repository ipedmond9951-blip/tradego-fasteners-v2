/**
 * 指示价（2026-12-03 Edmond 拍板）
 *
 * 口径：全部产品按 **每公吨 FOB 中国** 报指示价，基准 1000 美元/吨，
 * 每个 SKU 在 ±(5–40) 美元区间内浮动，浮动值由 slug 哈希决定 —— 同一 SKU 每次构建
 * 得到同一个数，不会因为构建次数跳价；也不代表真实成交价（真实报价仍走 sales@）。
 *
 * 为什么用哈希而不是手填一张表：107 个 SKU 手填容易漂移，哈希保证"稳定 + 可复现"，
 * 任何人拿这段代码都能算出同一个价格，和 GSC/Merchant 里提交过的值对得上。
 */

const BASE_USD_PER_TONNE = 1000
const MIN_OFFSET = 5
const MAX_OFFSET = 40

/**
 * 高档材质单独一档：不锈钢 304/316、合金钢结构件（10.9 级、A193 B7、A325 结构螺栓）。
 * 这一档真实 FOB 价明显高于 1,000 美元/吨，跟碳钢同一价会让客户按低档预期下单，
 * 不锈钢/合金钢赌的正是"看到价格不跑、下单后发现差价"这种事最容易伤口碑。
 * 口径：1,400–1,800 美元/吨，同样按 slug 哈希确定。
 * 名单是显式列的，改动即审计；以后新增不锈钢 SKU 记得加进来。
 */
const PREMIUM_SLUGS = new Set([
  'stainless-steel-roofing-nails',
  'stainless-tek-screws-410',
  'wedge-anchor-stainless-304',
  'drop-in-anchor-stainless-316',
  'threaded-rod-stainless-304',
  'allen-bolts',
  'stud-bolts',
  'hex-bolt-grade-10-9-hdg',
  'astm-a193-b7-stud-bolts',
  'astm-a325-structural-bolt-set',
  'din934-hex-nut-class-10',
])

const PREMIUM_MIN = 1400 // 上界 1800 由 +40×10 步进天然封顶

function hash(slug: string): number {
  let h = 0
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0
  return h
}

export function pricePerTonneUsd(slug: string): number {
  const h = hash(slug)
  if (PREMIUM_SLUGS.has(slug)) {
    // 1,400–1,800 之间按 10 美元步进取整，避免出现 1,437 这种"算出来的"假精确
    return PREMIUM_MIN + Math.round((h % 41)) * 10
  }
  const span = MAX_OFFSET - MIN_OFFSET + 1 // 36 档
  const offset = MIN_OFFSET + (h % span) // 5..40
  const sign = ((h >>> 8) & 1) === 0 ? 1 : -1
  return BASE_USD_PER_TONNE + sign * offset
}

export function isPremiumSlug(slug: string): boolean {
  return PREMIUM_SLUGS.has(slug)
}

export function pricePerTonneText(slug: string): string {
  return pricePerTonneUsd(slug).toLocaleString('en-US')
}

/** 页面上的定价说明，各语种一句话（不写认证、不写具体交期） */
export const priceLabels: Record<string, { label: string; unit: string; note: string }> = {
  en: { label: 'Indicative FOB price', unit: '/ tonne', note: 'Ex-works China, freight and duties excluded. Final price depends on size, finish and quantity. Stainless steel and alloy-steel (10.9 / B7 / A325) items are priced in a higher band.' },
  zh: { label: 'FOB 参考价', unit: '/ 吨', note: '中国港口交货，不含运费与关税；最终价格随规格、表面处理与数量浮动。 不锈钢件与合金钢件（10.9 / B7 / A325）按高档材质另计。' },
  es: { label: 'Precio FOB indicativo', unit: '/ tonelada', note: 'FOB China, sin flete ni aranceles. El precio final depende de medida, acabado y cantidad. Los artículos de acero inoxidable y acero aleado (10.9 / B7 / A325) se cotizan en una banda superior.' },
  fr: { label: 'Prix FOB indicatif', unit: '/ tonne', note: 'FOB Chine, fret et droits exclus. Le prix final dépend de la dimension, du fini et de la quantité. Les articles en inox et en acier allié (10.9 / B7 / A325) relèvent d\'une fourchette plus élevée.' },
  pt: { label: 'Preço FOB indicativo', unit: '/ tonelada', note: 'FOB China, sem frete nem impostos. O preço final depende de medida, acabamento e quantidade. Itens em aço inox e aço liga (10.9 / B7 / A325) ficam em uma faixa superior.' },
  ar: { label: 'سعر FOB إرشادي', unit: '/ طن', note: 'FOB الصين، غير شامل للشحن والرسوم. السعر النهائي حسب المقاس والتشطيب والكمية. منتجات الفولاذ المقاوم للصدأ والفولاذ السبائكي (10.9 / B7 / A325) تُسعَّر في نطاق أعلى.' },
  ru: { label: 'Ориентировочная цена FOB', unit: '/ тонна', note: 'FOB Китай, без фрахта и пошлин. Итоговая цена зависит от размера, покрытия и объёма. Изделия из нержавеющей и легированной стали (10.9 / B7 / A325) — в более высоком диапазоне.' },
  ja: { label: 'FOB参考価格', unit: '/ トン', note: '中国FOB、運賃・関税別。最終価格はサイズ・表面処理・数量により変動します。 ステンレス鋼・合金鋼（10.9 / B7 / A325）は上位価格帯となります。' },
  de: { label: 'FOB-Richtpreis', unit: '/ Tonne', note: 'FOB China, ohne Fracht und Zölle. Der Endpreis hängt von Größe, Oberfläche und Menge ab. Edelstahl- und legierte Stahlartikel (10.9 / B7 / A325) liegen in einer höheren Preisspanne.' },
  hi: { label: 'सांकेतिक FOB मूल्य', unit: '/ टन', note: 'FOB चीन, मालभाड़ा और शुल्क अतिरिक्त। अंतिम मूल्य आकार, फिनिश और मात्रा पर निर्भर है। स्टेनलेस स्टील और मिश्र धातु (10.9 / B7 / A325) उत्पाद उच्च मूल्य बैंड में हैं।' },
}

export function priceLabel(locale: string) {
  return priceLabels[locale] || priceLabels.en
}

/** schema.org Offer —— 按公吨计价，单位码 TNE（UN/CEFACT） */
export function tonneOffer(slug: string, url: string) {
  const price = pricePerTonneUsd(slug).toFixed(2)
  return {
    '@type': 'Offer',
    url,
    price,
    priceCurrency: 'USD',
    priceValidUntil: '2026-12-31',
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    eligibleQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'TNE' },
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price,
      priceCurrency: 'USD',
      unitCode: 'TNE',
      referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'TNE' },
    },
    seller: { '@type': 'Organization', name: 'TradeGo Fasteners', url: 'https://www.tradego-fasteners.com/en/' },
  }
}

/**
 * 海运指示费（2026-12-03）：Merchant Center 的运费设置必须与落地页一致，
 * 而 FOB 报价本身不含海运费。Google 的口径是"运费要与用户实际支付一致，或刻意高估"，
 * 隐藏运费属于 misrepresentation。所以把中美航线的指示海运费写明：US$120/吨（高估值）。
 * 真实订舱价按柜型与港口浮动，落地页已注明"以订舱确认为准"。
 */
export const freightNotes: Record<string, string> = {
  en: 'Sea freight to US ports: indicative US$120 per tonne, confirmed at booking.',
  zh: '至美国港口海运费指示价：120 美元/吨，以订舱确认为准。',
}

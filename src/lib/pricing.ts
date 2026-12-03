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

export function pricePerTonneUsd(slug: string): number {
  let h = 0
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0
  const span = MAX_OFFSET - MIN_OFFSET + 1 // 36 档
  const offset = MIN_OFFSET + (h % span) // 5..40
  const sign = ((h >>> 8) & 1) === 0 ? 1 : -1
  return BASE_USD_PER_TONNE + sign * offset
}

export function pricePerTonneText(slug: string): string {
  return pricePerTonneUsd(slug).toLocaleString('en-US')
}

/** 页面上的定价说明，各语种一句话（不写认证、不写具体交期） */
export const priceLabels: Record<string, { label: string; unit: string; note: string }> = {
  en: { label: 'Indicative FOB price', unit: '/ tonne', note: 'Ex-works China, freight and duties excluded. Final price depends on size, finish and quantity.' },
  zh: { label: 'FOB 参考价', unit: '/ 吨', note: '中国港口交货，不含运费与关税；最终价格随规格、表面处理与数量浮动。' },
  es: { label: 'Precio FOB indicativo', unit: '/ tonelada', note: 'FOB China, sin flete ni aranceles. El precio final depende de medida, acabado y cantidad.' },
  fr: { label: 'Prix FOB indicatif', unit: '/ tonne', note: 'FOB Chine, fret et droits exclus. Le prix final dépend de la dimension, du fini et de la quantité.' },
  pt: { label: 'Preço FOB indicativo', unit: '/ tonelada', note: 'FOB China, sem frete nem impostos. O preço final depende de medida, acabamento e quantidade.' },
  ar: { label: 'سعر FOB إرشادي', unit: '/ طن', note: 'FOB الصين، غير شامل للشحن والرسوم. السعر النهائي حسب المقاس والتشطيب والكمية.' },
  ru: { label: 'Ориентировочная цена FOB', unit: '/ тонна', note: 'FOB Китай, без фрахта и пошлин. Итоговая цена зависит от размера, покрытия и объёма.' },
  ja: { label: 'FOB参考価格', unit: '/ トン', note: '中国FOB、運賃・関税別。最終価格はサイズ・表面処理・数量により変動します。' },
  de: { label: 'FOB-Richtpreis', unit: '/ Tonne', note: 'FOB China, ohne Fracht und Zölle. Der Endpreis hängt von Größe, Oberfläche und Menge ab.' },
  hi: { label: 'सांकेतिक FOB मूल्य', unit: '/ टन', note: 'FOB चीन, मालभाड़ा और शुल्क अतिरिक्त। अंतिम मूल्य आकार, फिनिश और मात्रा पर निर्भर है।' },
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

// 2026-12-03: Google Merchant Center 商品 Feed（RSS 2.0 + g: 命名空间）
// 起因：GSC "购物标签页" 报 95 件商品未展示 —— 站点缺 Merchant Center 账号与公开价格。
// 口径（Edmond 拍板）：全品类按 **每公吨 FOB 中国** 报价，基准 1000 美元/吨、每个 SKU 浮动 5–40 美元，
// 价格由 src/lib/pricing.ts 的哈希确定性生成，与产品页可见指示价、Product.offers 标记三处同源。
// 与 sitemap 一样走 force-static：构建时生成一次，CDN 直出，不产生运行时开销。
import { allProducts } from '@/lib/products'
import { productNames, productDescriptions, pick } from '@/lib/productI18n'
import { googleCategory } from '@/lib/gCategory'
import { pricePerTonneUsd } from '@/lib/pricing'

export const dynamic = 'force-static'
export const revalidate = false

const BASE = 'https://www.tradego-fasteners.com'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function strip(html: string | undefined, fallback: string) {
  const t = (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return esc((t || fallback).slice(0, 4900))
}

export function GET() {
  const items = allProducts
    .map(p => {
      const url = `${BASE}/en/products/${p.slug}/`
      const title = pick(productNames[p.slug], 'en') || p.nameKey
      const desc = strip(pick(productDescriptions[p.slug], 'en'), `${title} — bulk supply from China, indicative FOB price per tonne.`)
      const price = pricePerTonneUsd(p.slug).toFixed(2)
      return `    <item>
      <g:id>TRADEGO-${esc(p.slug.toUpperCase())}</g:id>
      <title>${esc(title)}</title>
      <description>${desc}</description>
      <link>${url}</link>
      <g:image_link>${BASE}${p.image}</g:image_link>
      <g:availability>in_stock</g:availability>
      <g:condition>new</g:condition>
      <g:price>${price} USD</g:price>
      <g:brand>TradeGo</g:brand>
      <g:mpn>${esc(p.slug.toUpperCase())}</g:mpn>
      <g:identifier_exists>no</g:identifier_exists>
      <g:google_product_category>${esc(googleCategory(p.slug))}</g:google_product_category>
      <g:product_type>Hardware &gt; Fasteners</g:product_type>
      <g:material>${esc(p.specs.material)}</g:material>
      <g:unit_pricing_measure>1 TNE</g:unit_pricing_measure>
      <g:unit_pricing_base_measure>1 TNE</g:unit_pricing_base_measure>
      <g:shipping_weight>${'1000'} kg</g:shipping_weight>
    </item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>TradeGo Fasteners — Product Feed</title>
    <link>${BASE}/en/products/</link>
    <description>Bulk fasteners from China, indicative FOB price per tonne.</description>
${items}
  </channel>
</rss>
`
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  })
}

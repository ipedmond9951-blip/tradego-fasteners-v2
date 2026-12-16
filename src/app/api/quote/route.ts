import { after } from 'next/server'
import { emailSink, handleInquiry, salesSinks, type Inquiry, type Lead, type Quote } from '@/lib/inquiries'
import { allProducts } from '@/lib/products'
import { pricePerTonneUsd, isPremiumSlug } from '@/lib/pricing'
import { productNames } from '@/lib/productI18n'

export const maxDuration = 120

/**
 * 报价闭环（2026-12-03）
 *
 * 为什么要有这个入口：Google 购物要求商品"可购买"。本店一直是报价制，
 * 客户点 Request a quote 只是跳到联系页，Google 侧判定"无法在线购买"，
 * free listings 会反复被拒。这里把最小闭环补上——
 *   产品页填数量/目的港 → 服务端按定价规则算 FOB 价与指示运费 →
 *   立刻回一封含报价号的邮件（客户）+ 一封销售邮件/Telegram（我们）+ 落一条记录。
 *
 * 口径铁律（与 MC 和条款页一致，三处同源）：
 *   - 单价是 FOB 中国港口、按吨计，不是到岸价；
 *   - 海运费是"指示价"US$120/吨（美国港口），最终以订舱确认为准；
 *   - 报价有效期 14 天；交期 7–10 天备货 + 30–45 天海运。
 */

const INQUIRY_EMAIL = process.env.INQUIRY_EMAIL || 'sales@tradego-fasteners.com'
const SITE = 'https://www.tradego-fasteners.com'
const FREIGHT_USD_PER_TONNE = 120
const QUOTE_VALID_DAYS = 14

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function quoteId(now = new Date()): string {
  const cst = new Date(now.getTime() + 8 * 3600 * 1000)
  // 注意：正则字符集里别把短横线、冒号、字母 T 并列写——Tailwind 会把它当 class 生成非法 CSS
  const stamp = cst.toISOString().replace(/[^0-9]/g, '').slice(0, 12) // YYYYMMDDHHmm
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `QT-${stamp}-${rand}`
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function money(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function productName(slug: string): string {
  // 名称按 slug 索引在 productI18n；服务端取英文名（邮件给买家的正文另有英文说明）
  const named = productNames[slug]?.en
  if (named) return named
  return slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function isUsDestination(country?: string, port?: string): boolean {
  const hay = `${country || ''} ${port || ''}`.toLowerCase()
  return /(^|\b)(us|usa|u\.s\.|united states|america)(\b|$)/.test(hay) ||
    /(los angeles|long beach|houston|savannah|new york|newark|oakland|seattle|charleston|norfolk)/.test(hay)
}

function makeQuote(body: Lead, created: number): Quote | null {
  const { slug, tonnes } = body
  if (!allProducts.some(product => product.slug === slug)) return null
  const unit = pricePerTonneUsd(slug)
  const goods = round2(unit * tonnes)
  // 美国港口才给指示运费；其它目的地只报 FOB，运费在订舱时确认
  const usDest = isUsDestination(body.country, body.port)
  const freight = usDest ? round2(FREIGHT_USD_PER_TONNE * tonnes) : null
  const total = freight === null ? goods : round2(goods + freight)

  const validUntil = new Date(created + QUOTE_VALID_DAYS * 86400 * 1000)
    .toISOString().slice(0, 10)
  const id = quoteId(new Date(created))
  const pName = productName(slug)
  return {
    quote_id: id,
    product: pName,
    tonnes,
    unit_price_usd_per_tonne: unit,
    goods_subtotal_usd: goods,
    freight_usd: freight,
    freight_basis: usDest
      ? `Indicative sea freight to US ports: US$${FREIGHT_USD_PER_TONNE}/tonne, confirmed at booking`
      : 'FOB China port; sea freight quoted at booking',
    total_indicative_usd: total,
    incoterm: 'FOB China port (Qingdao / Tianjin / Shanghai)',
    valid_until: validUntil,
    lead_time: '7-10 days production + 30-45 days sea freight',
  }
}

function salesEmail(record: Inquiry) {
  const body = record.lead
  const { name, email, slug } = body
  const { quote_id: id, product: pName, tonnes, unit_price_usd_per_tonne: unit, goods_subtotal_usd: goods,
    freight_usd: freight, total_indicative_usd: total, valid_until: validUntil } = record.quote!
  const tier = isPremiumSlug(slug) ? 'stainless / alloy' : 'carbon steel'

  const salesHtml = `
      <h2>New quote request ${escapeHtml(id)}</h2>
      <p><strong>${escapeHtml(pName)}</strong> · ${escapeHtml(tier)} · ${tonnes} t</p>
      <table style="border-collapse:collapse;width:100%">
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>FOB unit price</strong></td><td style="padding:6px;border:1px solid #ddd">US$${money(unit)} / tonne</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Goods subtotal</strong></td><td style="padding:6px;border:1px solid #ddd">US$${money(goods)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Indicative freight</strong></td><td style="padding:6px;border:1px solid #ddd">${freight === null ? 'quoted at booking (non-US destination)' : `US$${money(freight)}`}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Indicative total</strong></td><td style="padding:6px;border:1px solid #ddd">US$${money(total)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Validity</strong></td><td style="padding:6px;border:1px solid #ddd">${validUntil}</td></tr>
      </table>
      <h3>Buyer</h3>
      <table style="border-collapse:collapse;width:100%">
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Name</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(name)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Email</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(email)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Company</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(body.company || 'N/A')}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Country</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(body.country || 'N/A')}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Destination port</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(body.port || 'N/A')}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd"><strong>Message</strong></td><td style="padding:6px;border:1px solid #ddd">${escapeHtml(body.message || 'N/A')}</td></tr>
      </table>
      <p style="margin-top:16px">Reply to the buyer: <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a><br/>
      WhatsApp: +86 159 6340 9951</p>`
  return {
    from: 'TradeGo Fasteners <info@tradego-fasteners.com>',
    to: [INQUIRY_EMAIL],
    reply_to: email,
    subject: `[QUOTE ${id}] [${record.inquiryId}] ${tonnes}t ${pName} — ${body.company || name} (${body.country || 'unknown'})`,
    html: salesHtml,
  }
}

function buyerEmail(record: Inquiry) {
  const { name, email, slug } = record.lead
  const { quote_id: id, product: pName, tonnes, unit_price_usd_per_tonne: unit, goods_subtotal_usd: goods,
    freight_usd: freight, total_indicative_usd: total, valid_until: validUntil } = record.quote!
  // 2) 客户侧自动回复（含同一套数字，客户拿到的和 Google 看到的一致）
  const buyerHtml = `
      <p>Dear ${escapeHtml(name)},</p>
      <p>Thank you for your quotation request. Here is our indicative offer
      <strong>${escapeHtml(id)}</strong> for <strong>${escapeHtml(pName)}</strong>.</p>
      <table style="border-collapse:collapse;width:100%;margin:12px 0">
        <tr><td style="padding:8px;border:1px solid #ddd"><strong>Quantity</strong></td><td style="padding:8px;border:1px solid #ddd">${tonnes} tonne(s)</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd"><strong>Unit price (FOB China port)</strong></td><td style="padding:8px;border:1px solid #ddd">US$${money(unit)} / tonne</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd"><strong>Goods subtotal</strong></td><td style="padding:8px;border:1px solid #ddd">US$${money(goods)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd"><strong>Sea freight</strong></td><td style="padding:8px;border:1px solid #ddd">${freight === null ? 'Quoted at booking (FOB terms)' : `Indicative US$${money(freight)} to US ports`}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd"><strong>Indicative total</strong></td><td style="padding:8px;border:1px solid #ddd">US$${money(total)}</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd"><strong>Validity</strong></td><td style="padding:8px;border:1px solid #ddd">${validUntil} (14 days)</td></tr>
        <tr><td style="padding:8px;border:1px solid #ddd"><strong>Lead time</strong></td><td style="padding:8px;border:1px solid #ddd">7-10 days production + 30-45 days sea freight</td></tr>
      </table>
      <p style="font-size:13px;color:#444">
        Prices are <strong>FOB Qingdao / Tianjin / Shanghai</strong>. Sea freight, insurance, import duty and
        customs clearance at destination are for the buyer's account; any freight figure above is an
        estimate for comparison and is confirmed at booking. Full terms:
        <a href="${SITE}/en/terms/">${SITE}/en/terms/</a>
      </p>
      <p>To confirm this offer, reply to this email or message us on WhatsApp
      <strong>+86 159 6340 9951</strong> with your destination port and required delivery date.</p>
      <p>Best regards,<br/>TradeGo Fasteners Sales Team<br/>
      <a href="${SITE}/en/products/${escapeHtml(slug)}/">${SITE}/en/products/${escapeHtml(slug)}/</a></p>
      <hr style="margin-top:24px"/>
      <p style="font-size:12px;color:#666">You received this because you requested a quotation on our website.
      Quotation ${escapeHtml(id)} is indicative and not a binding offer until confirmed in writing.</p>`
  return {
    from: 'TradeGo Fasteners <info@tradego-fasteners.com>',
    to: [email],
    reply_to: INQUIRY_EMAIL,
    subject: `Your FOB quotation ${id} — ${pName}`,
    html: buyerHtml,
  }
}

export async function POST(request: Request) {
  return handleInquiry(request, {
    kind: 'quote', makeQuote,
    sinks: salesSinks(emailSink('sales_email', salesEmail)),
    confirm: emailSink('buyer_email', buyerEmail),
  }, after)
}

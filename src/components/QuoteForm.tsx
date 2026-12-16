'use client'

import { useRef, useState } from 'react'
import type { Locale } from '@/i18n'

/**
 * 产品页报价表单（2026-12-03）
 *
 * 存在的理由：Google 购物要求"可购买"。之前产品页只有一个跳到 /contact/ 的按钮，
 * 客户留不下结构化需求，站点也没有任何可用于成交的动作。这个表单把
 * "数量 + 目的港" 一次收齐，服务端立刻算 FOB 价与指示运费并回邮件，
 * 客户不用等 24 小时，我们也不用逐封手工报价。
 */

type Quote = {
  quote_id: string
  product: string
  tonnes: number
  unit_price_usd_per_tonne: number
  goods_subtotal_usd: number
  freight_usd: number | null
  freight_basis: string
  total_indicative_usd: number
  incoterm: string
  valid_until: string
  lead_time: string
}

const COPY: Record<string, Record<string, string>> = {
  en: {
    cta: 'Request a quotation',
    title: 'Get a price in 1 minute',
    sub: 'Tell us the tonnage and destination port — we compute an FOB price and reply by email immediately.',
    name: 'Your name',
    email: 'Work email',
    company: 'Company',
    country: 'Country',
    port: 'Destination port',
    tonnes: 'Quantity (tonnes)',
    message: 'Spec, standard, coating, packing…',
    submit: 'Get my quote',
    sending: 'Calculating…',
    note: 'Indicative FOB price. Sea freight is confirmed at booking. We never share your details.',
    resultTitle: 'Your quotation',
    unit: 'Unit price (FOB China port)',
    goods: 'Goods subtotal',
    freight: 'Sea freight',
    total: 'Indicative total',
    valid: 'Valid until',
    lead: 'Lead time',
    again: 'Request another quote',
    received: 'Request received',
    queued: 'Queued. Awaiting confirmation.',
    sent: 'A copy has been emailed to you.',
    err: 'Could not send. Please email sales@tradego-fasteners.com or WhatsApp +86 159 6340 9951.',
  },
  zh: {
    cta: '获取报价',
    title: '1 分钟拿到报价',
    sub: '填数量和目的港，我们按 FOB 价算好并立刻回邮件。',
    name: '称呼',
    email: '邮箱',
    company: '公司',
    country: '国家',
    port: '目的港',
    tonnes: '数量（吨）',
    message: '规格、标准、表面处理、包装要求…',
    submit: '获取我的报价',
    sending: '计算中…',
    note: '价格为 FOB 指示价，海运费以订舱确认为准。信息仅用于报价，不外传。',
    resultTitle: '您的报价',
    unit: '单价（FOB 中国港口）',
    goods: '货值小计',
    freight: '海运费',
    total: '指示总价',
    valid: '有效期至',
    lead: '交期',
    again: '再报一次',
    received: '已收到',
    queued: '已排队，稍后确认',
    sent: '报价单已同时发到您的邮箱。',
    err: '提交失败，请直接邮件 sales@tradego-fasteners.com 或 WhatsApp +86 159 6340 9951。',
  },
}

function copyOf(locale: string) {
  return COPY[locale] || COPY.en
}

function usd(n: number) {
  return `US$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

export default function QuoteForm({
  slug,
  locale = 'en',
  defaultTonnes = 1,
}: {
  slug: string
  locale?: Locale | string
  defaultTonnes?: number
}) {
  const t = copyOf(locale)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<{
    state: 'received' | 'queued' | 'rejected'
    inquiryId?: string
    buyerSent?: boolean
  } | null>(null)
  const submission = useRef<{ fields: string; id: string } | null>(null)
  const [quote, setQuote] = useState<Quote | null>(null)
  const mountedAt = useRef<number>(0)

  function openForm() {
    mountedAt.current = Date.now()
    setOpen(true)
    setReceipt(null)
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setReceipt(null)
    const form = e.currentTarget
    const fd = new FormData(form)
    const payload = {
      slug,
      name: String(fd.get('name') || ''),
      email: String(fd.get('email') || ''),
      company: String(fd.get('company') || ''),
      country: String(fd.get('country') || ''),
      port: String(fd.get('port') || ''),
      tonnes: String(fd.get('tonnes') || ''),
      message: String(fd.get('message') || ''),
      locale: String(locale),
      _honeypot: String(fd.get('website') || ''),
    }
    try {
      const fields = JSON.stringify(payload)
      if (submission.current?.fields !== fields) {
        submission.current = { fields, id: crypto.randomUUID() }
      }
      const res = await fetch('/api/quote/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          submissionId: submission.current.id,
          _elapsed: mountedAt.current ? Date.now() - mountedAt.current : 9999,
        }),
      })
      const json = await res.json()
      if (json?.state === 'queued' && json.inquiryId) {
        setReceipt({ state: 'queued', inquiryId: json.inquiryId })
        return
      }
      if (!res.ok || json?.state !== 'received' || !json.ok || !json.inquiryId || !json.quote) {
        setReceipt({ state: 'rejected' })
        return
      }
      setReceipt({ state: 'received', inquiryId: json.inquiryId, buyerSent: json.buyerSent })
      setQuote(json.quote as Quote)
      if (!json.deduped) window.gtag?.('event', 'submit_quote', {
        product: slug,
        value: json.quote.total_indicative_usd,
        currency: 'USD',
      })
    } catch {
      setReceipt({ state: 'rejected' })
    } finally {
      setBusy(false)
    }
  }

  if (quote) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-bold text-gray-900">{t.resultTitle}</h2>
          <span className="text-xs font-mono text-gray-500">{quote.quote_id}</span>
        </div>
        <p className="text-sm text-gray-600 mb-4">{quote.product} · {quote.tonnes} t</p>
        <dl className="text-sm space-y-2">
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600">{t.unit}</dt>
            <dd className="font-semibold text-gray-900">{usd(quote.unit_price_usd_per_tonne)}/t</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600">{t.goods}</dt>
            <dd className="text-gray-900">{usd(quote.goods_subtotal_usd)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600">{t.freight}</dt>
            <dd className="text-gray-900">
              {quote.freight_usd === null ? '—' : usd(quote.freight_usd)}
            </dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-gray-100 pt-2">
            <dt className="font-semibold text-gray-900">{t.total}</dt>
            <dd className="font-bold text-primary-700">{usd(quote.total_indicative_usd)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600">{t.valid}</dt>
            <dd className="text-gray-900">{quote.valid_until}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-gray-600">{t.lead}</dt>
            <dd className="text-gray-900 text-right">{quote.lead_time}</dd>
          </div>
        </dl>
        <p className="text-xs text-gray-500 mt-3">{quote.incoterm}</p>
        <p className="text-xs text-gray-500 mt-1">{quote.freight_basis}</p>
        <p role="status" className="text-xs text-green-700 mt-3">
          {t.received} · {receipt?.inquiryId} {receipt?.buyerSent && t.sent}
        </p>
        <button
          type="button"
          onClick={() => { submission.current = null; setQuote(null); openForm() }}
          className="mt-4 text-sm font-medium text-primary-700 hover:underline"
        >
          {t.again}
        </button>
      </div>
    )
  }

  if (!open) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-2">{t.title}</h2>
        <p className="text-sm text-gray-600 mb-4">{t.sub}</p>
        <button
          type="button"
          onClick={openForm}
          className="w-full rounded-lg bg-primary-700 text-white font-semibold px-4 py-3 hover:bg-primary-800 transition"
        >
          {t.cta}
        </button>
        <p className="text-xs text-gray-500 mt-3">{t.note}</p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} onChange={() => setReceipt(null)} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">{t.title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-sm text-gray-700">
          {t.name} *
          <input name="name" required maxLength={120} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-sm text-gray-700">
          {t.email} *
          <input name="email" type="email" required maxLength={160} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-sm text-gray-700">
          {t.company}
          <input name="company" maxLength={160} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-sm text-gray-700">
          {t.country}
          <input name="country" maxLength={80} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-sm text-gray-700">
          {t.port}
          <input name="port" maxLength={80} placeholder="Durban / Los Angeles / Beira" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        </label>
        <label className="text-sm text-gray-700">
          {t.tonnes} *
          <input
            name="tonnes"
            type="number"
            min={1}
            max={500}
            step="0.5"
            defaultValue={defaultTonnes}
            required
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </label>
      </div>
      <label className="text-sm text-gray-700 block mt-3">
        {t.message}
        <textarea name="message" rows={3} maxLength={2000} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
      </label>
      {/* 蜜罐：真人看不见，脚本会填 */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {receipt?.state === 'queued' && (
        <p role="status" className="text-sm text-amber-800 mt-3">{t.queued} · {receipt.inquiryId}</p>
      )}
      {receipt?.state === 'rejected' && <p role="alert" className="text-sm text-red-600 mt-3">{t.err}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-4 w-full rounded-lg bg-primary-700 text-white font-semibold px-4 py-3 hover:bg-primary-800 transition disabled:opacity-60"
      >
        {busy ? t.sending : t.submit}
      </button>
      <p className="text-xs text-gray-500 mt-3">{t.note}</p>
    </form>
  )
}

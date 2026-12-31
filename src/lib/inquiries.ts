import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildTelegramMessage } from './lead-telegram'

type Kind = 'inquiry' | 'quote'
type State = 'received' | 'queued' | 'rejected'
const WINDOW = 15 * 60_000
const LEASE = 90_000
const TIMEOUT = 8_000

export interface Lead {
  name: string
  email: string
  phone: string
  company: string
  country: string
  products: string
  quantity: string
  message: string
  source: string
  locale: string
  port: string
  slug: string
  tonnes: number
}

// Only public pricing fields may be returned on a replay.
export interface Quote {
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

export interface Inquiry {
  inquiryId: string
  created: number
  key: string
  lead: Lead
  quote?: Quote
  highValue: boolean
  state: Exclude<State, 'rejected'>
  attempts: number
  acknowledged: string[]
  buyerSent: boolean
  nextAttempt: number | null
}

export type Sink = {
  name: 'crm' | 'telegram' | 'sales_email' | 'whatsapp' | 'webhook' | 'buyer_email'
  send: (record: Inquiry, signal: AbortSignal) => Promise<boolean>
}
interface Options {
  kind: Kind
  makeQuote?: (lead: Lead, created: number) => Quote | null
  sinks: Sink[]
  confirm: Sink
}

const hash = (value: string) => createHash('sha256').update(value).digest('hex')

export function normalize(input: unknown, kind: Kind) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>
  const field = (key: string, length: number) => {
    const value = raw[key]
    return typeof value === 'string' ? value.trim().slice(0, length) : ''
  }
  const elapsed = Number(raw._elapsed)
  if (field('_honeypot', 1) || (elapsed >= 0 && elapsed < (kind === 'quote' ? 2500 : 2000))) return null
  const submissionId = field('submissionId', 129)
  if (raw.submissionId !== undefined && (!submissionId || submissionId.length > 128)) return null

  const modal = kind === 'inquiry' && raw.source === 'lead_modal'
  const email = field('email', 161)
  const phone = field('phone', 40)
  if (email && (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return null
  if (!email && !(modal && /^\+[1-9]\d{7,14}$/.test(phone))) return null
  const lead: Lead = {
    name: field('name', 120) || (modal ? (email ? 'Email lead' : 'WhatsApp lead') : ''),
    email, phone, company: field('company', 160), country: field('country', 80),
    products: field('products', 300) || (modal ? 'lead_modal' : ''),
    quantity: field('quantity', 100), message: field('message', 2000),
    source: kind === 'quote' ? 'quote_form' : field('source', 60) || 'website_form',
    locale: field('locale', 12) || 'en', port: field('port', 80), slug: field('slug', 200),
    tonnes: 0,
  }
  if (!lead.name || (lead.message.match(/https?:\/\/|www\./gi) || []).length > 3) return null
  if (kind === 'quote') {
    const tonnes = typeof raw.tonnes === 'number' ? raw.tonnes : Number(field('tonnes', 32).replace(/,/g, ''))
    if (!lead.slug || !Number.isFinite(tonnes) || tonnes < 1 || tonnes > 500) return null
    lead.tonnes = Math.round(tonnes * 100) / 100
    lead.quantity = `${lead.tonnes} t`
  } else if (!lead.products) return null
  // Legacy forms have no submissionId. Match the full normalized request, never just the contact.
  const key = hash(submissionId ? 'id:' + submissionId : 'legacy:' + JSON.stringify(lead))
  return { lead, key }
}

function prepare(input: unknown, options: Options, now: number): Inquiry | null {
  const normalized = normalize(input, options.kind)
  if (!normalized) return null
  const { lead, key } = normalized
  const quote = options.makeQuote?.(lead, now)
  if (options.kind === 'quote' && !quote) return null
  if (quote) lead.products = quote.product
  const date = new Date(now).toISOString().slice(0, 10).replaceAll('-', '')
  const quantity = parseInt(lead.quantity.replaceAll(',', '').match(/\d+/)?.[0] || '0', 10)
  return {
    inquiryId: `inq_${date}_${randomBytes(4).toString('hex')}`, key, created: now,
    lead, quote: quote || undefined, highValue: !!quote || quantity >= 5000,
    state: 'queued', attempts: 0, acknowledged: [], buyerSent: false, nextAttempt: now + LEASE,
  }
}

// Persist before delivery. A lease makes a crashed first attempt recoverable by another invocation.
export interface Store {
  claim(record: Inquiry): Promise<{ record: Inquiry; deduped: boolean }>
  takeDue(now: number): Promise<Inquiry | null>
  save(record: Inquiry, lease: number): Promise<void>
  list(): Promise<Inquiry[]>
}

// Single-process self-hosting only. Each mutation is synchronous through the atomic rename.
export function fileStore(kind: Kind, dir = join(process.cwd(), 'data')): Store {
  const path = join(dir, kind + '-inbox.json')
  const read = (): Inquiry[] => existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : []
  function write(rows: Inquiry[]) {
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    const tmp = path + '.' + randomBytes(8).toString('hex')
    writeFileSync(tmp, JSON.stringify(rows), { mode: 0o600, flag: 'wx' })
    renameSync(tmp, path)
  }
  return {
    async claim(record) {
      const rows = read()
      const existing = rows.find(r => r.key === record.key && record.created - r.created < WINDOW)
      if (existing) return { record: existing, deduped: true }
      if (rows.some(r => r.inquiryId === record.inquiryId)) throw new Error('collision')
      write([record, ...rows])
      return { record, deduped: false }
    },
    async takeDue(now) {
      const rows = read()
      const record = rows.filter(r => r.nextAttempt !== null && r.nextAttempt <= now)
        .sort((a, b) => Number(a.nextAttempt) - Number(b.nextAttempt))[0]
      if (!record) return null
      record.nextAttempt = now + LEASE
      write(rows)
      return record
    },
    async save(record, lease) {
      const rows = read()
      const i = rows.findIndex(r => r.inquiryId === record.inquiryId && r.nextAttempt === lease)
      if (i < 0) throw new Error('lease')
      rows[i] = record
      write(rows)
    },
    async list() { return read() },
  }
}

// Redis REST (Upstash / Vercel KV). Keep the idempotency key, record and retry index
// in the same hash slot. Each EVAL is atomic across serverless instances.
function redisStore(kind: Kind, url: string, token: string): Store {
  const prefix = `{tradego:${kind}}:`
  const records = prefix + 'records'
  const due = prefix + 'due'
  async function command(args: (string | number)[]) {
    const res = await fetch(url, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT),
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    })
    if (!res.ok) throw new Error('storage')
    const body = await res.json()
    if (body.error || !('result' in body)) throw new Error('storage')
    return body.result
  }
  return {
    async claim(record) {
      const existing = await command(['EVAL', `
        local id = redis.call('GET', KEYS[3])
        if id then return redis.call('HGET', KEYS[1], id) or redis.error_reply('missing') end
        if redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2]) == 0 then return redis.error_reply('collision') end
        redis.call('ZADD', KEYS[2], ARGV[3], ARGV[1])
        redis.call('SET', KEYS[3], ARGV[1], 'PX', ARGV[4])
        return nil`, 3, records, due, prefix + record.key, record.inquiryId,
        JSON.stringify(record), Number(record.nextAttempt), WINDOW])
      return existing === null ? { record, deduped: false } : { record: JSON.parse(existing), deduped: true }
    },
    async takeDue(now) {
      const lease = now + LEASE
      const raw = await command(['EVAL', `
        local id = redis.call('ZRANGEBYSCORE', KEYS[2], '-inf', ARGV[1], 'LIMIT', 0, 1)[1]
        if not id then return nil end
        redis.call('ZADD', KEYS[2], ARGV[2], id)
        return redis.call('HGET', KEYS[1], id)`, 2, records, due, now, lease])
      return raw ? { ...JSON.parse(raw), nextAttempt: lease } : null
    },
    async save(record, lease) {
      const saved = await command(['EVAL', `
        if redis.call('ZSCORE', KEYS[2], ARGV[1]) ~= ARGV[2] then return 0 end
        redis.call('HSET', KEYS[1], ARGV[1], ARGV[3])
        if ARGV[4] == '' then redis.call('ZREM', KEYS[2], ARGV[1])
        else redis.call('ZADD', KEYS[2], ARGV[4], ARGV[1]) end
        return 1`, 2, records, due, record.inquiryId, String(lease), JSON.stringify(record), record.nextAttempt ?? ''])
      if (saved !== 1) throw new Error('lease')
    },
    async list() {
      const rows: string[] = await command(['HVALS', records])
      return rows.map(row => JSON.parse(row) as Inquiry).sort((a, b) => b.created - a.created)
    },
  }
}

// Serverless without Redis (the current production shape): no cross-instance queue, but
// reservations stay in the instance heap so dedupe, delivery and honest receipts keep working.
// Losing the heap never loses the lead: every acked sink (CRM / Telegram / sales email) is the record.
const heaps = new Map<Kind, Map<string, Inquiry>>()
export function memoryStore(kind: Kind): Store {
  if (!heaps.has(kind)) heaps.set(kind, new Map())
  const heap = heaps.get(kind)!

  return {
    async claim(record) {
      for (const row of heap.values()) {
        if (row.key === record.key && record.created - row.created < WINDOW) return { record: row, deduped: true }
      }
      heap.set(record.inquiryId, record)
      return { record, deduped: false }
    },
    async takeDue(now) {
      const row = [...heap.values()].filter(r => r.nextAttempt !== null && r.nextAttempt <= now)
        .sort((a, b) => Number(a.nextAttempt) - Number(b.nextAttempt))[0]
      if (!row) return null
      const leased = { ...row, nextAttempt: now + LEASE }
      heap.set(leased.inquiryId, leased)
      return leased
    },
    async save(record, lease) {
      const current = heap.get(record.inquiryId)
      if (!current || current.nextAttempt !== lease) return
      heap.set(record.inquiryId, record)
    },
    async list() { return [...heap.values()].sort((a, b) => b.created - a.created) },
  }
}

export function inquiryStore(kind: Kind): Store {
  const { KV_REST_API_URL: kvUrl, KV_REST_API_TOKEN: kvToken,
    UPSTASH_REDIS_REST_URL: redisUrl, UPSTASH_REDIS_REST_TOKEN: redisToken } = process.env
  if (kvUrl && kvToken) return redisStore(kind, kvUrl, kvToken)
  if (redisUrl && redisToken) return redisStore(kind, redisUrl, redisToken)
  if (process.env.VERCEL || process.env.VERCEL_ENV) return memoryStore(kind)
  return fileStore(kind)
}

export async function post(url: string, body: unknown, signal: AbortSignal, headers: Record<string, string> = {}) {
  const response = await fetch(url, {
    method: 'POST', signal, redirect: 'error', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
  })
  if (!response.ok) return false
  const text = await response.text()
  if (url === 'https://api.resend.com/emails') {
    const ack = JSON.parse(text)
    return typeof ack.id === 'string' && !!ack.id && !ack.error
  }
  if (!text) return true
  if (!text.trimStart().startsWith('{')) return text.trim().toLowerCase() === 'ok'
  const ack = JSON.parse(text)
  return ack.ok !== false && ack.success !== false && ack.delivered !== false && !ack.error &&
    (ack.errcode === undefined || ack.errcode === 0) && (ack.code === undefined || ack.code === 0 || ack.code === 200)
}

export function emailSink(name: 'sales_email' | 'buyer_email', payload: (record: Inquiry) => unknown): Sink {
  return { name, async send(record, signal) {
    const key = process.env.RESEND_API_KEY
    return !!key && post('https://api.resend.com/emails', payload(record), signal, {
      Authorization: 'Bearer ' + key, 'Idempotency-Key': record.inquiryId + '/' + name,
    })
  } }
}

export function salesSinks(email: Sink): Sink[] {
  const sinks: Sink[] = []
  const crm = process.env.CRM_API_URL
  const auth = process.env.CRM_API_TOKEN
  if (crm) sinks.push({ name: 'crm', send({ inquiryId, lead, highValue, quote }, signal) {
    return post(crm.replace(/\/$/, '') + '/api/leads', {
      inquiry_id: inquiryId, company_name: lead.company || `Website inquiry ${inquiryId}`, contact_name: lead.name,
      email: lead.email, phone: lead.phone, country: lead.country, target_products: lead.products,
      source: lead.source, notes: [inquiryId, lead.quantity, lead.port, lead.slug, quote?.quote_id, lead.message].filter(Boolean).join('\n'),
      lead_score: highValue ? 50 : 10, lead_status: 'new',
    }, signal, { 'Idempotency-Key': inquiryId, ...(auth ? { Authorization: 'Bearer ' + auth } : {}) })
  } })
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chat = process.env.TELEGRAM_CHAT_ID
  if (token && chat) sinks.push({ name: 'telegram', async send({ inquiryId, lead, highValue, quote }, signal) {
    const data = quote ? { ...lead, message: `QUOTE ${quote.quote_id} · FOB US$${quote.unit_price_usd_per_tonne}/t · total US$${quote.total_indicative_usd}\n${lead.port} ${lead.message}` } : lead
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', signal, redirect: 'error', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: buildTelegramMessage(data, { id: inquiryId }, highValue), disable_web_page_preview: true }),
    })
    return response.ok && (await response.json()).ok === true
  } })
  sinks.push(email)
  return sinks
}

async function attempt(sink: Sink, record: Inquiry): Promise<boolean> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const deadline = new Promise<false>(resolve => {
      timer = setTimeout(() => { controller.abort(); resolve(false) }, TIMEOUT)
    })
    return await Promise.race([sink.send(record, controller.signal), deadline]) === true
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

async function dispatch(record: Inquiry, store: Store, options: Options) {
  const lease = Number(record.nextAttempt)
  record = { ...record, acknowledged: [...record.acknowledged], attempts: record.attempts + 1 }
  for (const sink of options.sinks) {
    if (sink.name === 'buyer_email' || record.acknowledged.includes(sink.name)) continue
    if (record.state === 'received' && sink.name !== 'crm') continue
    if (sink.name === 'webhook' && record.acknowledged.some(name => name === 'sales_email' || name === 'whatsapp')) continue
    if (await attempt(sink, record)) record.acknowledged.push(sink.name)
  }
  if (record.acknowledged.length) {
    record.state = 'received'
    if (record.lead.email && !record.buyerSent) record.buyerSent = await attempt(options.confirm, record)
  }
  // Retry CRM independently after a sales notification, without repeating the notification.
  const pendingCRM = options.sinks.some(s => s.name === 'crm') && !record.acknowledged.includes('crm')
  const delay = Math.min(3600, 2 ** Math.min(record.attempts - 1, 12)) * 1000
  record.nextAttempt = record.state === 'queued' || pendingCRM ? Date.now() + delay : null
  await store.save(record, lease)
  return record
}

export async function retryDue(store: Store, options: Options) {
  const record = await store.takeDue(Date.now())
  if (record) await dispatch(record, store, options)
}

function receipt(record: Inquiry, deduped: boolean) {
  const ok = record.state === 'received'
  return {
    ok, state: record.state, inquiryId: record.inquiryId, deduped,
    // Existing modal and inquiry form check delivered, including for HTTP 202.
    delivered: ok,
    ...(ok && record.quote ? { quote: record.quote, buyerSent: record.buyerSent } : {}),
  }
}

function rejected(status: number) {
  return Response.json({ ok: false, state: 'rejected', inquiryId: null, delivered: false }, {
    status, headers: status === 429 ? { 'Retry-After': '600' } : {},
  })
}

// The rate limit is only a per-instance spam filter. Count distinct submissions, not retries.
const hits = new Map<Kind, { ip: string; key: string; at: number }[]>()
function limited(request: Request, kind: Kind, record: Inquiry) {
  const ip = hash(request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') || 'unknown').slice(0, 8)
  const recent = (hits.get(kind) || []).filter(hit => record.created - hit.at < 600_000)
  if (recent.some(h => h.key === record.key && h.ip === ip)) return false
  if (recent.length >= (kind === 'quote' ? 25 : 30) ||
      recent.filter(h => h.ip === ip).length >= (kind === 'quote' ? 6 : 8)) return true
  recent.push({ key: record.key, ip, at: record.created })
  hits.set(kind, recent)
  return false
}

export async function handleInquiry(
  request: Request,
  options: Options,
  after: (work: () => Promise<void>) => void,
  storage = inquiryStore,
) {
  const input = await request.json().catch(() => null)
  const candidate = prepare(input, options, Date.now())
  if (!candidate) return rejected(400)
  if (limited(request, options.kind, candidate)) return rejected(429)
  try {
    const store = storage(options.kind)
    const reservation = await store.claim(candidate)
    const { deduped } = reservation
    let record = reservation.record
    if (!deduped) {
      try {
        record = await dispatch(record, store, options)
      } catch {
        // The original durable reservation remains queued until its lease expires.
        console.error({ inquiryId: record.inquiryId, state: record.state, error: 'save' })
      }
    }
    // One bounded retry per request. The durable index survives a cancelled after() callback.
    after(async () => {
      try {
        if (!deduped && record.nextAttempt) await new Promise(resolve => setTimeout(resolve, 1000))
        await retryDue(store, options)
      } catch {
        console.error({ error: 'retry_storage' })
      }
    })
    return Response.json(receipt(record, deduped), { status: record.state === 'received' ? 200 : 202 })
  } catch {
    // No durable reservation means no queue or sales receipt can be promised.
    console.error({ error: 'storage' })
    return rejected(503)
  }
}

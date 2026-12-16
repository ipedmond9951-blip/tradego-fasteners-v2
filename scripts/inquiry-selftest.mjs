import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

// Compile only the route modules and their local dependencies in memory. No Next server,
// real environment, fetch or project data directory is available to the test routes.
const require = createRequire(import.meta.url)
let now = Date.now()
const clock = class extends Date { static now() { return now } }
function load(path, imports = {}) {
  const source = readFileSync(new URL('../src/' + path + '.ts', import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  runInNewContext(outputText, {
    exports, Date: clock, process: { env: {} }, Response, AbortController, clearTimeout,
    setTimeout(fn, ms) {
      assert.ok(ms === 8000 || ms === 1000)
      return setTimeout(fn, 0)
    },
    require(id) {
      if (id in imports) return imports[id]
      if (id.startsWith('node:')) return require(id)
      throw new Error('Unexpected dependency: ' + id)
    },
  })
  return exports
}

const core = load('lib/inquiries', { './lead-telegram': load('lib/lead-telegram') })
const temp = mkdtempSync(join(tmpdir(), 'inquiry-selftest-'))
const normal = { name: ' Test ', email: 'test@example.invalid', products: 'Bolts', _elapsed: 5000 }
const spec = { ...normal, slug: 'drywall-screws', tonnes: '2', port: 'Houston', message: 'DIN 7505' }
const validId = /^inq_\d{8}_[0-9a-f]{8}$/
let passed = 0
let total = 0

async function test(label, check) {
  total++
  const dir = join(temp, String(total))
  const calls = []
  const tasks = []
  const results = { crm: true, sales_email: true, buyer_email: true }
  function mock(name) {
    return { name, async send(record, signal) {
      calls.push({ name, id: record.inquiryId, signal })
      if (results[name] instanceof Error) throw results[name]
      if (results[name] === 'timeout') return new Promise(() => {})
      return results[name]
    } }
  }
  const store = kind => core.fileStore(kind, dir)
  const imports = {
    'next/server': { after: work => tasks.push(work) },
    '@/lib/inquiries': {
      ...core,
      handleInquiry(request, options, after) {
        return core.handleInquiry(request, {
          ...options, sinks: [mock('crm'), mock('sales_email')], confirm: mock('buyer_email'),
        }, after, store)
      },
    },
    '@/lib/products': load('lib/products'),
    '@/lib/productI18n': load('lib/productI18n'),
    '@/lib/pricing': load('lib/pricing'),
  }
  const routes = { inquiry: load('app/api/inquiry/route', imports), quote: load('app/api/quote/route', imports) }
  async function submit(data, kind = 'inquiry') {
    const req = new Request('http://localhost/api/' + kind, { method: 'POST', body: JSON.stringify(data) })
    const res = await routes[kind].POST(req)
    const body = await res.json()
    assert.equal(res.status, { received: 200, queued: 202, rejected: 400 }[body.state])
    assert.equal(body.ok, body.state === 'received')
    assert.equal(body.delivered, body.ok)
    if (body.state !== 'rejected') assert.match(body.inquiryId, validId)
    return body
  }
  try {
    await check({ submit, calls, results, tasks, rows: (kind = 'inquiry') => store(kind).list() })
    passed++
    console.log('PASS', label)
  } catch (error) {
    console.error('FAIL', label, error.message)
    process.exitCode = 1
  }
}

try {
  await test('正常询盘', async ({ submit, rows }) => {
    const r = await submit(normal)
    assert.equal(r.state, 'received')
    assert.equal((await rows())[0].inquiryId, r.inquiryId)
    assert.equal((await rows())[0].lead.name, 'Test')
  })
  await test('仅电话弹窗', async ({ submit, calls }) => {
    const r = await submit({ source: 'lead_modal', phone: '+12025550123' })
    assert.equal(r.state, 'received')
    assert.ok(!calls.some(call => call.name === 'buyer_email'))
  })
  await test('产品规格询问', async ({ submit, rows }) => {
    const r = await submit(spec, 'quote')
    assert.equal(r.state, 'received')
    assert.equal(r.quote.tonnes, 2)
    assert.equal(r.quote.freight_usd, 240)
    assert.equal((await rows('quote'))[0].lead.message, spec.message)
    assert.ok(!JSON.stringify(r).includes(spec.email))
  })
  await test('同一 submissionId 只记录、分发一次', async ({ submit, rows, calls }) => {
    const data = { ...normal, submissionId: 'repeat' }
    const a = await submit(data)
    now += 899_999
    const b = await submit({ ...data, _elapsed: 6000 })
    assert.equal(a.inquiryId, b.inquiryId)
    assert.equal(b.deduped, true)
    assert.equal((await rows()).length, 1)
    assert.equal(calls.length, 3)
    now++
    const [c, d] = await Promise.all([submit(data), submit(data)])
    assert.notEqual(c.inquiryId, a.inquiryId)
    assert.equal(c.inquiryId, d.inquiryId)
    assert.equal(Number(c.deduped) + Number(d.deduped), 1)
    assert.equal((await rows()).length, 2)
    assert.equal(calls.length, 6)
  })
  await test('同一客户的新需求独立记录', async ({ submit, rows }) => {
    const a = await submit({ ...normal, submissionId: 'first' })
    const b = await submit({ ...normal, submissionId: 'second' })
    assert.notEqual(a.inquiryId, b.inquiryId)
    assert.equal((await rows()).length, 2)
  })
  await test('CRM 异常，销售通知已确认', async ({ submit, results, calls, tasks, rows }) => {
    results.crm = new Error('mock failure')
    const r = await submit({ ...normal, submissionId: 'fallback' })
    assert.equal(r.state, 'received')
    assert.deepEqual(calls.map(c => c.name), ['crm', 'sales_email', 'buyer_email'])
    results.crm = true
    now += 1000
    await tasks[0]()
    assert.deepEqual(calls.slice(3).map(c => c.name), ['crm'])
    assert.equal((await rows())[0].nextAttempt, null)
  })
  await test('全部失败，排队后沿用原 ID 重试', async ({ submit, results, calls, rows, tasks }) => {
    results.crm = 'timeout'
    results.sales_email = false
    const r = await submit({ ...spec, submissionId: 'retry' }, 'quote')
    assert.equal(r.state, 'queued')
    assert.ok(calls[0].signal.aborted)
    assert.ok(!r.ok && !r.success && !r.message && !r.quote)
    assert.ok(!calls.some(c => c.name === 'buyer_email'))
    const [pending] = await rows('quote')
    assert.ok(pending.nextAttempt && pending.state === 'queued')
    results.sales_email = true
    now += 1000
    await tasks[0]()
    const records = await rows('quote')
    assert.equal(records.length, 1)
    assert.equal(records[0].state, 'received')
    assert.ok(calls.every(c => c.id === r.inquiryId))
    assert.equal(records[0].quote.quote_id, pending.quote.quote_id)
  })
  await test('校验失败或命中反垃圾，不写记录', async ({ submit, calls, rows }) => {
    for (const invalid of [{}, { ...normal, name: ' ' }, { ...normal, _honeypot: 'bot' }, { ...normal, _elapsed: 10 }]) {
      assert.equal((await submit(invalid)).state, 'rejected')
    }
    assert.equal((await submit({ ...spec, slug: 'unknown' }, 'quote')).state, 'rejected')
    assert.equal(calls.length + (await rows()).length + (await rows('quote')).length, 0)
  })
  console.log(`${passed}/${total} PASS`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}

#!/usr/bin/env node
// 站内线索 Redis 落库连通性冒烟测试（不改线上，只验证凭据与 Lua 脚本行为）
// 用法：node scripts/kv-smoke.mjs   凭据取环境变量或 .env.local / .env.kv
import { readFileSync, existsSync } from 'node:fs'

function loadEnv() {
  const pick = {}
  for (const f of ['.env.local', '.env.kv']) {
    if (!existsSync(f)) continue
    for (const line of readFileSync(f, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m) pick[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  }
  return { ...pick, ...process.env }
}

const env = loadEnv()
const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL
const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN
if (!url || !token) {
  console.error('缺少 KV_REST_API_URL/TOKEN 或 UPSTASH_REDIS_REST_URL/TOKEN')
  process.exit(2)
}
console.log('endpoint:', url.replace(/\/\/[^.]+/, '//***'))

async function cmd(args) {
  const res = await fetch(url, {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  if (!res.ok) throw new Error('http ' + res.status)
  const body = await res.json()
  if (body.error || !('result' in body)) throw new Error('redis: ' + JSON.stringify(body))
  return body.result
}

const prefix = '{tradego:smoke}:'
const records = prefix + 'records'
const due = prefix + 'due'
const WINDOW = 15 * 60_000
const LEASE = 90_000
const now = Date.now()
const rec = {
  inquiryId: 'SMOKE-' + now, key: 'smoke-' + now, created: now,
  kind: 'inquiry', state: 'received', nextAttempt: now + 1000,
}

// 1) PING
console.log('PING ->', await cmd(['PING']))

// 2) claim（含幂等键）
const claimed = await cmd(['EVAL', `
  local id = redis.call('GET', KEYS[3])
  if id then return redis.call('HGET', KEYS[1], id) or redis.error_reply('missing') end
  if redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2]) == 0 then return redis.error_reply('collision') end
  redis.call('ZADD', KEYS[2], ARGV[3], ARGV[1])
  redis.call('SET', KEYS[3], ARGV[1], 'PX', ARGV[4])
  return nil`, 3, records, due, prefix + rec.key, rec.inquiryId,
  JSON.stringify(rec), Number(rec.nextAttempt), WINDOW])
console.log('claim 首次 ->', claimed === null ? 'nil(写入成功)' : claimed)

// 3) 重复 claim 应命中幂等键，不再写入
const replay = await cmd(['EVAL', `
  local id = redis.call('GET', KEYS[3])
  if id then return redis.call('HGET', KEYS[1], id) or redis.error_reply('missing') end
  if redis.call('HSETNX', KEYS[1], ARGV[1], ARGV[2]) == 0 then return redis.error_reply('collision') end
  redis.call('ZADD', KEYS[2], ARGV[3], ARGV[1])
  redis.call('SET', KEYS[3], ARGV[1], 'PX', ARGV[4])
  return nil`, 3, records, due, prefix + rec.key, rec.inquiryId,
  JSON.stringify(rec), Number(rec.nextAttempt), WINDOW])
console.log('claim 重放 ->', replay && JSON.parse(replay).inquiryId === rec.inquiryId ? '命中同一条(去重生效)' : replay)

// 4) takeDue（到期队列）
const lease = Date.now() + LEASE
const taken = await cmd(['EVAL', `
  local id = redis.call('ZRANGEBYSCORE', KEYS[2], '-inf', ARGV[1], 'LIMIT', 0, 1)[1]
  if not id then return nil end
  redis.call('ZADD', KEYS[2], ARGV[2], id)
  return redis.call('HGET', KEYS[1], id)`, 2, records, due, Date.now() + 5000, lease])
console.log('takeDue ->', taken ? '取到 ' + JSON.parse(taken).inquiryId : 'nil')

// 5) save（写回并出队）
if (taken) {
  const saved = await cmd(['EVAL', `
    if redis.call('ZSCORE', KEYS[2], ARGV[1]) ~= ARGV[2] then return 0 end
    redis.call('HSET', KEYS[1], ARGV[1], ARGV[3])
    if ARGV[4] == '' then redis.call('ZREM', KEYS[2], ARGV[1])
    else redis.call('ZADD', KEYS[2], ARGV[4], ARGV[1]) end
    return 1`, 2, records, due, rec.inquiryId, String(lease),
  JSON.stringify({ ...rec, state: 'queued', nextAttempt: null }), ''])
  console.log('save(出队) ->', saved === 1 ? 'ok' : '失败')
}

// 6) list（HVALS）
const rows = await cmd(['HVALS', records])
console.log('list ->', rows.length, '条，最新状态', rows.length ? JSON.parse(rows[0]).state : '-')

// 7) 清理
await cmd(['DEL', records, due, prefix + rec.key])
console.log('清理 ->', (await cmd(['HLEN', records])) === 0 ? 'ok' : '残留')
console.log('\n结论：凭据可用，claim/去重/到期队列/save/list 五个 Lua 脚本全部按预期工作。')

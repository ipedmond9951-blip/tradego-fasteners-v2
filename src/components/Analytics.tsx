'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { hasAnalyticsConsent } from '@/components/CookieConsent'

// Google Analytics 4 —— 标准 gtag.js 实现
//
// 2026-11-28 重写（根因修复）：
// 旧实现用 Measurement Protocol 自己拼 /g/collect，并把 process.env 的值原样塞进 tid。
// Vercel 面板粘贴环境变量时末尾常带换行，实际发出的是 tid=G-XXXX%0A，
// GA 判定为非法 ID，于是"站点在发请求、后台零数据"（数据停在 2026-11-27）。
// 现在：① 环境变量一律 trim + 正则校验；② 走官方 gtag.js，具备正常会话与归因能力，
// 才能与 Google Ads 关联、把 submit_inquiry / lead_submit 当作转化事件使用。

const RAW_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
const GA_MEASUREMENT_ID = (RAW_ID || '').trim()
const GA_ID_VALID = /^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID)

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    dataLayer?: Record<string, unknown>[]
  }
}

type GtagState = 'idle' | 'loading' | 'loaded' | 'failed'
let gtagState: GtagState = 'idle'

// gtag.js 尚未落地时事件先入队；若最终加载失败（如 googletagmanager.com 被网络屏蔽），
// 用 Measurement Protocol 把队列补发出去，避免再次出现"请求发了、后台零数据"。
const pendingHits: Array<{ eventName: string; params: Record<string, string | number | boolean | undefined> }> = []
const MAX_PENDING_HITS = 40

function flushPendingViaMeasurementProtocol() {
  while (pendingHits.length) {
    const hit = pendingHits.shift()
    if (hit) sendViaMeasurementProtocol(hit.eventName, hit.params)
  }
}

function gtagCall(...args: unknown[]) {
  if (typeof window === 'undefined') return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push(args as unknown as Record<string, unknown>)
}

function ensureGtag(): boolean {
  if (typeof window === 'undefined' || !GA_ID_VALID) return false
  if (gtagState === 'failed') return false
  if (gtagState === 'loaded' || gtagState === 'loading') return true

  gtagState = 'loading'
  window.dataLayer = window.dataLayer || []
  if (!window.gtag) {
    window.gtag = (...args: unknown[]) => gtagCall(...args)
  }

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
  script.onload = () => {
    gtagState = 'loaded'
    pendingHits.length = 0 // gtag.js 会自行消费 dataLayer 中的队列
  }
  script.onerror = () => {
    gtagState = 'failed'
    flushPendingViaMeasurementProtocol()
  }
  document.head.appendChild(script)

  // 兜底：8 秒内没有落地（被 DNS 污染 / 代理拦截 / 插件屏蔽）就切到 MP 直发
  setTimeout(() => {
    if (gtagState !== 'loaded') {
      gtagState = 'failed'
      flushPendingViaMeasurementProtocol()
    }
  }, 8000)

  window.gtag('js', new Date())
  // 页面浏览由本组件按路由与同意状态自行发送，避免重复计数
  window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false })
  return true
}

function grantConsent() {
  if (typeof window === 'undefined' || !window.gtag) return
  window.gtag('consent', 'update', {
    ad_storage: 'granted',
    ad_user_data: 'granted',
    ad_personalization: 'granted',
    analytics_storage: 'granted',
  })
}

// 兜底：gtag.js 被拦截插件屏蔽时，退回 Measurement Protocol 直发（同样使用 trim 后的 id）
function sendViaMeasurementProtocol(
  eventName: string,
  params: Record<string, string | number | boolean | undefined>
) {
  if (!GA_ID_VALID) return
  let clientId = ''
  try {
    clientId = localStorage.getItem('_ga_client_id') || ''
    if (!clientId) {
      clientId = 'GA1.1.' + Date.now() + '.' + Math.random().toString(36).substring(2, 15)
      localStorage.setItem('_ga_client_id', clientId)
    }
  } catch {
    clientId = 'GA1.1.' + Date.now() + '.' + Math.random().toString(36).substring(2, 15)
  }

  const body = new URLSearchParams({
    v: '1',
    tid: GA_MEASUREMENT_ID,
    cid: clientId,
    en: eventName,
    dl: window.location.href,
    dt: document.title || '',
    dr: document.referrer || '',
    ul: navigator.language || 'en-US',
  })

  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) body.append(`ep.${k}`, String(v))
  })

  const url = `https://www.google-analytics.com/g/collect?${body.toString()}`
  if (navigator.sendBeacon) {
    navigator.sendBeacon(url)
  } else {
    fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true }).catch(() => {})
  }
}

function send(eventName: string, params: Record<string, string | number | boolean | undefined> = {}) {
  // 未获得用户同意前不发送任何统计请求
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) return

  const payload = {
    page_location: window.location.href,
    page_title: document.title || '',
    ...params,
  }

  if (ensureGtag() && window.gtag) {
    // gtag.js 还在下载中：先记一笔，万一最终加载失败由 onerror / 超时兜底补发
    if (gtagState === 'loading' && pendingHits.length < MAX_PENDING_HITS) {
      pendingHits.push({ eventName, params })
    }
    window.gtag('event', eventName, payload)
    return
  }

  sendViaMeasurementProtocol(eventName, payload)
}

export function trackGA4Event(
  eventName: string,
  params: Record<string, string | number | boolean | undefined> = {}
) {
  send(eventName, params)
}

export default function Analytics() {
  const pathname = usePathname()
  const lastPath = useRef<string | null>(null)

  // 首次挂载与路由切换：有同意就发 page_view
  useEffect(() => {
    if (!GA_ID_VALID || !hasAnalyticsConsent()) return
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    ensureGtag()
    grantConsent()
    const timer = setTimeout(() => send('page_view'), 300)
    return () => clearTimeout(timer)
  }, [pathname])

  // 用户点「同意」之后：初始化 + 授权 + 补发当前页面浏览
  useEffect(() => {
    const handler = () => {
      ensureGtag()
      grantConsent()
      lastPath.current = window.location.pathname
      send('page_view')
    }
    window.addEventListener('tg-consent-change', handler)
    return () => window.removeEventListener('tg-consent-change', handler)
  }, [])

  return null // 静默埋点组件，无 UI
}

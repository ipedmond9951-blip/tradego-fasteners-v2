'use client'

import { useState, useRef, useEffect } from 'react'
import { trackGA4Event } from '@/components/Analytics'

/**
 * WhatsApp opt-in（合规入口）
 *
 * 为什么要有这个：WhatsApp Business 政策要求「对方给过你手机号 + 明确同意你用 WhatsApp 联系」。
 * 陌生号码主动首触不合规；客户在站上自己填号并勾选同意，才是可留痕的 opt-in。
 * 提交后服务端把同意原文 + 时间 + IP 推到 Telegram/邮箱留证，页面再给 wa.me 会话入口。
 */

const CONSENT_TEXT =
  'I agree to receive product, price and order updates from TradeGo Fasteners on WhatsApp. I understand I can reply STOP at any time to opt out.'

interface Strings {
  title: string
  subtitle: string
  name: string
  company: string
  phone: string
  phoneHint: string
  country: string
  consent: string
  submit: string
  submitting: string
  errorPhone: string
  errorConsent: string
  errorGeneric: string
  doneTitle: string
  doneBody: string
  openWhatsApp: string
  privacy: string
}

const STRINGS: Record<string, Strings> = {
  en: {
    title: 'Get quotes and updates on WhatsApp',
    subtitle: 'Leave your WhatsApp number and we will send product specs, prices and order updates there. No spam, one message at a time.',
    name: 'Your name',
    company: 'Company',
    phone: 'WhatsApp number',
    phoneHint: 'International format, e.g. +263 77 123 4567',
    country: 'Country',
    consent: CONSENT_TEXT,
    submit: 'Agree and continue on WhatsApp',
    submitting: 'Saving…',
    errorPhone: 'Please enter a valid number with country code, e.g. +263 77 123 4567.',
    errorConsent: 'Please tick the consent box so we are allowed to message you on WhatsApp.',
    errorGeneric: 'Something went wrong. Please try again or email sales@tradego-fasteners.com.',
    doneTitle: 'You are on the list',
    doneBody: 'We recorded your consent. Tap below to open the chat — your message is already written.',
    openWhatsApp: 'Open WhatsApp chat',
    privacy: 'We only use this number for WhatsApp updates from TradeGo Fasteners. Reply STOP to opt out anytime.',
  },
  zh: {
    title: '用 WhatsApp 获取报价与更新',
    subtitle: '留下你的 WhatsApp 号码，我们把规格、价格和订单进度发到这里。不群发，一次只聊一件事。',
    name: '称呼',
    company: '公司',
    phone: 'WhatsApp 号码',
    phoneHint: '请带国家区号，例如 +263 77 123 4567',
    country: '国家',
    consent: '我同意通过 WhatsApp 接收 TradeGo Fasteners 的产品、价格与订单更新，并可随时回复 STOP 退出。',
    submit: '同意并继续到 WhatsApp',
    submitting: '提交中…',
    errorPhone: '请填写带国家区号的正确号码，例如 +263 77 123 4567。',
    errorConsent: '请先勾选同意，我们才能通过 WhatsApp 联系你。',
    errorGeneric: '提交失败，请重试或发邮件到 sales@tradego-fasteners.com。',
    doneTitle: '已记录你的同意',
    doneBody: '同意记录已保存。点下面按钮打开会话，消息已经写好。',
    openWhatsApp: '打开 WhatsApp 会话',
    privacy: '该号码只用于 TradeGo Fasteners 的 WhatsApp 通知，随时回复 STOP 可退出。',
  },
  es: {
    title: 'Reciba cotizaciones y novedades por WhatsApp',
    subtitle: 'Déjenos su número de WhatsApp y le enviamos especificaciones, precios y avances de pedido. Sin spam.',
    name: 'Nombre',
    company: 'Empresa',
    phone: 'Número de WhatsApp',
    phoneHint: 'Formato internacional, p. ej. +263 77 123 4567',
    country: 'País',
    consent: 'Acepto recibir información de productos, precios y pedidos de TradeGo Fasteners por WhatsApp. Puedo responder STOP para darme de baja.',
    submit: 'Aceptar y continuar en WhatsApp',
    submitting: 'Guardando…',
    errorPhone: 'Introduzca un número válido con código de país, p. ej. +263 77 123 4567.',
    errorConsent: 'Marque la casilla de consentimiento para que podamos escribirle por WhatsApp.',
    errorGeneric: 'Algo falló. Inténtelo de nuevo o escriba a sales@tradego-fasteners.com.',
    doneTitle: 'Registro completado',
    doneBody: 'Hemos guardado su consentimiento. Pulse abajo para abrir el chat con el mensaje ya escrito.',
    openWhatsApp: 'Abrir chat de WhatsApp',
    privacy: 'Usamos este número solo para novedades de TradeGo Fasteners. Responda STOP para darse de baja.',
  },
  fr: {
    title: 'Recevez devis et actualités sur WhatsApp',
    subtitle: 'Laissez votre numéro WhatsApp : nous y envoyons fiches techniques, prix et suivi de commande. Pas de spam.',
    name: 'Nom',
    company: 'Société',
    phone: 'Numéro WhatsApp',
    phoneHint: 'Format international, ex. +263 77 123 4567',
    country: 'Pays',
    consent: 'J’accepte de recevoir les informations produits, prix et commandes de TradeGo Fasteners sur WhatsApp. Je peux répondre STOP pour me désinscrire.',
    submit: 'Accepter et continuer sur WhatsApp',
    submitting: 'Enregistrement…',
    errorPhone: 'Saisissez un numéro valide avec indicatif, ex. +263 77 123 4567.',
    errorConsent: 'Cochez la case de consentement pour que nous puissions vous écrire sur WhatsApp.',
    errorGeneric: 'Une erreur est survenue. Réessayez ou écrivez à sales@tradego-fasteners.com.',
    doneTitle: 'Consentement enregistré',
    doneBody: 'Nous avons enregistré votre accord. Touchez ci-dessous pour ouvrir la discussion, le message est déjà rédigé.',
    openWhatsApp: 'Ouvrir la discussion WhatsApp',
    privacy: 'Ce numéro sert uniquement aux informations TradeGo Fasteners. Répondez STOP pour vous désinscrire.',
  },
  pt: {
    title: 'Receba cotações e novidades no WhatsApp',
    subtitle: 'Deixe seu número de WhatsApp e enviamos especificações, preços e andamento do pedido por lá. Sem spam.',
    name: 'Nome',
    company: 'Empresa',
    phone: 'Número de WhatsApp',
    phoneHint: 'Formato internacional, ex. +263 77 123 4567',
    country: 'País',
    consent: 'Aceito receber informações de produtos, preços e pedidos da TradeGo Fasteners pelo WhatsApp. Posso responder STOP para sair.',
    submit: 'Aceitar e continuar no WhatsApp',
    submitting: 'Salvando…',
    errorPhone: 'Informe um número válido com código do país, ex. +263 77 123 4567.',
    errorConsent: 'Marque a caixa de consentimento para podermos falar com você no WhatsApp.',
    errorGeneric: 'Algo deu errado. Tente novamente ou escreva para sales@tradego-fasteners.com.',
    doneTitle: 'Consentimento registrado',
    doneBody: 'Registramos seu consentimento. Toque abaixo para abrir a conversa — a mensagem já está escrita.',
    openWhatsApp: 'Abrir conversa no WhatsApp',
    privacy: 'Usamos este número apenas para novidades da TradeGo Fasteners. Responda STOP para sair.',
  },
  ar: {
    title: 'اطلب عروض الأسعار والتحديثات على واتساب',
    subtitle: 'اترك رقم واتساب وسنرسل المواصفات والأسعار ومتابعة الطلب. بدون رسائل مزعجة.',
    name: 'الاسم',
    company: 'الشركة',
    phone: 'رقم واتساب',
    phoneHint: 'بصيغة دولية، مثال +263 77 123 4567',
    country: 'الدولة',
    consent: 'أوافق على تلقي معلومات المنتجات والأسعار وتحديثات الطلبات من TradeGo Fasteners عبر واتساب، ويمكنني الرد بـ STOP لإلغاء الاشتراك.',
    submit: 'موافق، تابع على واتساب',
    submitting: 'جارٍ الحفظ…',
    errorPhone: 'أدخل رقمًا صحيحًا مع رمز الدولة، مثال +263 77 123 4567.',
    errorConsent: 'يرجى تحديد مربع الموافقة حتى نتمكن من مراسلتك على واتساب.',
    errorGeneric: 'حدث خطأ. أعد المحاولة أو راسلنا على sales@tradego-fasteners.com.',
    doneTitle: 'تم تسجيل موافقتك',
    doneBody: 'سجلنا موافقتك. اضغط أدناه لفتح المحادثة والرسالة جاهزة.',
    openWhatsApp: 'افتح محادثة واتساب',
    privacy: 'نستخدم الرقم لتحديثات TradeGo Fasteners فقط. أرسل STOP للإلغاء في أي وقت.',
  },
}

export default function WhatsAppOptIn({ locale }: { locale: string }) {
  const s = STRINGS[locale] || STRINGS.en
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [phone, setPhone] = useState('')
  const [country, setCountry] = useState('')
  const [consent, setConsent] = useState(false)
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const [waLink, setWaLink] = useState('')
  const [error, setError] = useState('')
  // react-hooks/purity：渲染期间不能调 Date.now()，挂载后在 effect 里取一次时间戳，
  // 供 _elapsed 反机器人判据使用（首帧为 null，提交时兜底为 0）。
  const startedAt = useRef<number | null>(null)
  useEffect(() => {
    startedAt.current = Date.now()
  }, [])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!/^\+?[1-9]\d{7,14}$/.test(phone.replace(/[\s()\-.]/g, ''))) {
      setError(s.errorPhone)
      return
    }
    if (!consent) {
      setError(s.errorConsent)
      return
    }

    setStatus('sending')
    try {
      const res = await fetch('/api/whatsapp-optin/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          company,
          phone,
          country,
          locale,
          consent: true,
          source: 'contact-page',
          _honeypot: honeypot,
          _elapsed: startedAt.current ? Date.now() - startedAt.current : 0,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setStatus('idle')
        setError(data.error === 'Consent is required' ? s.errorConsent : s.errorGeneric)
        return
      }
      setWaLink(data.waLink || '')
      setStatus('done')
      trackGA4Event('whatsapp_optin', { locale, source: 'contact-page' })
    } catch {
      setStatus('idle')
      setError(s.errorGeneric)
    }
  }

  if (status === 'done') {
    return (
      <div id="whatsapp-optin" className="bg-white rounded-xl p-6 md:p-8 shadow-sm border border-green-100">
        <h2 className="text-xl md:text-2xl font-bold mb-2 text-gray-900">✅ {s.doneTitle}</h2>
        <p className="text-gray-600 mb-5">{s.doneBody}</p>
        <a
          href={waLink || 'https://wa.me/8615963409951'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackGA4Event('click_whatsapp', { event_category: 'engagement', event_label: 'optin_success', locale })}
          className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          {s.openWhatsApp}
        </a>
        <p className="text-xs text-gray-500 mt-4">{s.privacy}</p>
      </div>
    )
  }

  return (
    <div id="whatsapp-optin" className="bg-white rounded-xl p-6 md:p-8 shadow-sm">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-11 h-11 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
          <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </div>
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">{s.title}</h2>
          <p className="text-gray-600 text-sm mt-1">{s.subtitle}</p>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="wa-phone" className="block text-sm font-medium text-gray-700 mb-1">
              {s.phone} *
            </label>
            <input
              id="wa-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+263 77 123 4567"
              inputMode="tel"
              autoComplete="tel"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            />
            <p className="text-xs text-gray-500 mt-1">{s.phoneHint}</p>
          </div>
          <div>
            <label htmlFor="wa-name" className="block text-sm font-medium text-gray-700 mb-1">
              {s.name}
            </label>
            <input
              id="wa-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="wa-company" className="block text-sm font-medium text-gray-700 mb-1">
              {s.company}
            </label>
            <input
              id="wa-company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              autoComplete="organization"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            />
          </div>
          <div>
            <label htmlFor="wa-country" className="block text-sm font-medium text-gray-700 mb-1">
              {s.country}
            </label>
            <input
              id="wa-country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              autoComplete="country-name"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
            />
          </div>
        </div>

        {/* 蜜罐：真人看不到 */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
        />

        <label htmlFor="wa-consent" className="flex items-start gap-3 text-sm text-gray-700 cursor-pointer">
          <input
            id="wa-consent"
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
          />
          <span>{s.consent}</span>
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={status === 'sending'}
          className="w-full bg-green-500 hover:bg-green-600 disabled:opacity-60 text-white py-3 px-6 rounded-lg font-bold transition-colors"
        >
          {status === 'sending' ? s.submitting : s.submit}
        </button>

        <p className="text-xs text-gray-500">{s.privacy}</p>
      </form>
    </div>
  )
}

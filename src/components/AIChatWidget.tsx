'use client'

import { useState, useRef, useEffect } from 'react'
import { type Locale, t } from '@/i18n'

interface AIChatWidgetProps { locale?: Locale }

export default function AIChatWidget({ locale = 'en' }: AIChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const chatRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  // 欢迎语在首次打开时注入（原先放在 effect 里，会在每次 isOpen 变化时同步 setState）
  const toggleChat = () => {
    if (!isOpen && messages.length === 0) {
      setMessages([{ role: 'assistant', content: t(locale, 'chat.greeting') }])
    }
    setIsOpen(!isOpen)
  }

  const sendMessage = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, locale }),
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'assistant', content: data.response || 'Sorry, I could not process that.' }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Please try again.' }])
    }
    setLoading(false)
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={toggleChat}
        className="fixed bottom-24 right-4 w-14 h-14 bg-primary-700 text-white rounded-full shadow-lg hover:bg-primary-800 transition-all z-50 hidden lg:flex items-center justify-center"
        aria-label={t(locale, 'chat.openChat')}
      >
        {isOpen ? '✕' : '💬'}
      </button>

      {/* Chat panel */}
      {isOpen && (
        <div className="fixed bottom-44 right-4 w-80 bg-white rounded-xl shadow-2xl z-50 flex flex-col border border-gray-200" style={{ maxHeight: '70vh' }}>
          <div className="bg-primary-700 text-white p-4 rounded-t-xl">
            <p className="font-semibold text-sm">TradeGo {t(locale, 'chat.title')}</p>
            <p className="text-xs text-primary-200">{t(locale, 'chat.online')}</p>
          </div>
          <div ref={chatRef} className="flex-1 overflow-y-auto p-4 space-y-3" style={{ minHeight: '200px' }}>
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                  msg.role === 'user' ? 'bg-primary-700 text-white' : 'bg-gray-100 text-gray-800'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && <p className="text-xs text-gray-600">{t(locale, 'chat.typing')}</p>}
          </div>
          <div className="p-3 border-t border-gray-100 flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder={t(locale, 'chat.placeholder')}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-primary-500 focus:border-transparent"
            />
            <button onClick={sendMessage} className="bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary-800">
              {t(locale, 'chat.send')}
            </button>
          </div>
        </div>
      )}
    </>
  )
}

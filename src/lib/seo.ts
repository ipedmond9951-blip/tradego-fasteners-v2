/**
 * 文本宽度与 SERP 截断工具
 *
 * 2026-12-11 修正口径：Google 是按**像素**截断 title/description 的，不是按字符数。
 * 一个汉字/假名约占两个拉丁字母的宽度，所以"中文 44 字"和"英文 44 字"在 SERP 里
 * 完全不是一个长度。原来的 clampDescription 按字符数算：中文 155 字 ≈ 310 宽会严重超，
 * 英文则被切得偏短。这里统一改成按显示宽度算：宽字符记 2，组合符号记 0，其余记 1。
 */

const WIDE = /[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA000-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/
const COMBINING = /[\u0300-\u036F\u064B-\u065F\u0900-\u0903\u093A-\u094F\u1AB0-\u1AFF\u20D0-\u20F0]/

/** 单个字符的显示宽度（0/1/2） */
export function charWidth(ch: string): number {
  if (COMBINING.test(ch)) return 0
  return WIDE.test(ch) ? 2 : 1
}

/** 字符串的显示宽度，用于判断标题/描述在 SERP 里会不会被截断 */
export function visWidth(text: string): number {
  let w = 0
  for (const ch of text) w += charWidth(ch)
  return w
}

/**
 * 把 meta description 压到 SERP 可显示宽度，且不切在半句中间。
 * 优先在句末结束，其次词边界加省略号。
 */
export function clampDescription(text: string, maxWidth = 160): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim()
  if (visWidth(clean) <= maxWidth) return clean

  // 按宽度找硬切点
  let w = 0
  let cut = clean.length
  for (let i = 0; i < clean.length; i++) {
    w += charWidth(clean[i])
    if (w > maxWidth) {
      cut = i
      break
    }
  }
  const hardCut = clean.slice(0, cut)

  const sentenceEnd = Math.max(
    hardCut.lastIndexOf('. '),
    hardCut.lastIndexOf('! '),
    hardCut.lastIndexOf('? '),
    hardCut.lastIndexOf('。'),
    hardCut.lastIndexOf('！'),
    hardCut.lastIndexOf('？')
  )
  if (sentenceEnd >= Math.floor(hardCut.length * 0.6)) {
    return hardCut.slice(0, sentenceEnd + 1).trim()
  }

  const wordEnd = hardCut.lastIndexOf(' ')
  const body = wordEnd > 0 ? hardCut.slice(0, wordEnd) : hardCut
  return body.replace(/[,;:.\-–—]$/, '').trim() + '…'
}

/**
 * 把 title 压到 SERP 可显示宽度：优先在词边界切，避免把词切一半。
 * 没有空格的语言（中日韩）直接按宽度切。
 */
export function clampTitle(text: string, maxWidth = 60): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim()
  if (visWidth(clean) <= maxWidth) return clean
  let w = 0
  let cut = clean.length
  for (let i = 0; i < clean.length; i++) {
    w += charWidth(clean[i])
    if (w > maxWidth) {
      cut = i
      break
    }
  }
  const hard = clean.slice(0, cut)
  const sp = hard.lastIndexOf(' ')
  const body = sp > hard.length * 0.5 ? hard.slice(0, sp) : hard
  return body.replace(/[,;:\-–—|]$/, '').trim() + '…'
}

/**
 * 拼一个落在 SERP 宽度区间内的 title。
 *
 * 为什么需要：产品页/市场页原来是 `${name} — ${suffix}` 硬拼，
 * 中文名短（"六角螺栓 — 批发供应商" 只有 20 宽，浪费一半展示位），
 * 阿拉伯语又常拼到 70+ 宽被截断。这里按宽度动态决定是否保留限定词、
 * 是否补位，保证落在 [minW, maxW]。
 */
export function composeTitle(opts: {
  core: string
  qualifier?: string
  brand?: string
  filler?: string
  minW?: number
  maxW?: number
  sep?: string
}): string {
  const { core, qualifier, brand = 'TradeGo', filler, minW = 25, maxW = 60, sep = ' | ' } = opts
  const join = (parts: (string | undefined)[]) => parts.filter(Boolean).join(sep).replace(/\s+/g, ' ').trim()

  let t = join([core, qualifier, brand])
  if (visWidth(t) > maxW) t = join([core, brand])
  if (visWidth(t) > maxW) t = core
  if (visWidth(t) < minW && filler) t = join([core, filler, brand])
  if (visWidth(t) > maxW) t = join([core, brand])
  // 兜底：单个 core 本身就超宽（比如带规格区间的英文产品名），直接按宽度切
  return clampTitle(t, maxW)
}

/** 10 语种到 Open Graph locale 的统一映射（供所有子页面 openGraph.locale 透传，避免浅覆盖丢失） */
export const OG_LOCALE_MAP: Record<string, string> = {
  en: 'en_US',
  zh: 'zh_CN',
  es: 'es_ES',
  fr: 'fr_FR',
  pt: 'pt_PT',
  ar: 'ar_AR',
  ru: 'ru_RU',
  ja: 'ja_JP',
  de: 'de_DE',
  hi: 'hi_IN',
}

export function ogLocaleOf(locale: string): string {
  return OG_LOCALE_MAP[locale] || 'en_US'
}

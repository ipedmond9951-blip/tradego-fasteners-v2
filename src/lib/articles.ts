import fs from 'fs'
import path from 'path'
import { locales } from '@/i18n'

export interface TableBlock {
  headers: string[]
  rows: string[][]
}

export interface ArticleSection {
  id: string
  heading: Record<string, string>
  body?: Record<string, string>
  /** 历史数据有两种写法：扁平 {headers, rows}，或按语言分组 {en:{...}, zh:{...}} */
  table?: TableBlock | Record<string, TableBlock>
  faqItems?: Array<{
    q: Record<string, string>
    a: Record<string, string>
  }>
}

export interface Article {
  slug: string
  category: string
  date: string
  updated?: string
  readTime: number
  image: string
  title: Record<string, string>
  description: Record<string, string>
  keywords: string
  sections: ArticleSection[]
  /** 旧 slug 重定向目标（存在时该篇不移入索引、直接 301） */
  redirectTo?: string
  /**
   * 同意图内耗页的合并目标（2026-12-28 起）。与 redirectTo 的区别：不跳转、内容仍可访问，
   * 只把 canonical 指到主承接页，并让它退出 sitemap/hreflang，避免两页抢同一个词。
   * 用于"内容各有价值但不能各自独立排名"的重复簇；要真删页请用 redirectTo。
   */
  canonicalTo?: string
  /**
   * 显式不进索引（2026-12-20 起）。用于"模板文/待重写"页面：robots、sitemap、hreflang 三处同步摘掉，
   * 内容仍可访问（对外报价/邮件里还能引用）。重写完成后把该字段删掉或改 true 即恢复收录。
   */
  indexable?: boolean
  /** OG/图片的按语言 alt 文案 */
  imageAlt?: Record<string, string>
  /** 部分老文章的按语言 meta description（优先于 description 用于 SEO） */
  metaDescription?: Record<string, string>
  relatedProducts?: Array<string | { slug: string; title?: string }>
  relatedArticles?: Array<string | { slug: string; title?: string }>
  cta: {
    text: Record<string, string>
    buttonText: Record<string, string>
    link: string
  }
  /** 正文引用来源（标准/机构/数据源），2026-12-01 起同时进 JSON-LD citation 与页面可见来源区 */
  dataSource?: Array<{ name: string; url: string; accessDate?: string }>
  author?: string
}


const FALLBACK_ARTICLE_IMAGE = '/images/og-image.webp'

/** Article images occasionally reference files that were never generated; fall back to a real asset. */
function resolveArticleImage(article: Article): string {
  const img = article.image
  if (!img) return FALLBACK_ARTICLE_IMAGE
  if (img.startsWith('http')) return img
  const abs = path.join(process.cwd(), 'public', img.replace(/^\//, ''))
  return fs.existsSync(abs) ? img : FALLBACK_ARTICLE_IMAGE
}

/** Number of body words across all locales — used to flag stub articles. */
export function countArticleWords(article: Article): number {
  let count = 0
  for (const section of article.sections || []) {
    for (const text of Object.values(section.body || {})) {
      count += String(text).split(/\s+/).filter(Boolean).length
    }
  }
  return count
}

function plainLen(s?: string): number {
  if (!s) return 0
  return String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, '').length
}

/**
 * 本地语正文完整度 = 达到"约半篇幅"的小节占比。
 * 中文/日文信息密度高，字符数按 1.6 折算后再比，否则正常译文也会被判成摘要。
 * 用途：识别"一句话摘要"式本地语页面，避免薄内容被索引。
 */
export function localeSectionShare(article: Article, locale: string): number {
  if (locale === 'en') return 1
  const factor = locale === 'zh' ? 2 : locale === 'ja' ? 1.6 : 1
  let total = 0
  let pass = 0
  for (const section of article.sections || []) {
    const body = (section.body || {}) as Record<string, string>
    const en = plainLen(body.en)
    if (en < 100) continue
    total += 1
    if (plainLen(body[locale]) * factor >= en * 0.5) pass += 1
  }
  return total ? pass / total : 0
}

/** 本地语正文合计字符数（去标签、去空白），用于给"是否近空白"加绝对量兜底。 */
export function localeCharCount(article: Article, locale: string): number {
  if (locale === 'en') return 0
  let chars = 0
  for (const section of article.sections || []) {
    chars += plainLen(((section.body || {}) as Record<string, string>)[locale])
  }
  return chars
}

/**
 * 分两档：本地语页面近空白（完整度 <20% 且本地语正文合计 <800 字符）时 robots:noindex
 * 并从 sitemap 摘掉；20%–80% 的"摘要级"页面与篇幅达标的压缩译文都保留索引，
 * 后者进 content/locale-backlog.json 排队扩写。
 *
 * 2026-11-30 修：原实现只看逐节长度占比（<20% 即 noindex），把大量"篇幅压缩但正文完整"
 * 的本地语页误判成空白页——实测 185 个 locale-文章组合被摘索引，其中 174 个本地语正文
 * ≥800 字符（最长 5,900+ 字符），GSC 因此连续报"被 noindex 排除"。加绝对量兜底后只剩
 * 真正近空白的 11 个。
 */
export function isThinForLocale(article: Article, locale: string): boolean {
  if (locale === 'en') return false
  if (localeSectionShare(article, locale) >= 0.2) return false
  return localeCharCount(article, locale) < 800
}

/**
 * 2026-12-28：按 GSC 90 天实测曝光做「索引收敛」。
 * 规则见 content/index-policy.json（由 scripts/build-index-policy.py 生成）：
 *   零曝光且非英语的行业页 → noindex。英语是主市场与 x-default，永不剪；
 *   任何 90 天内被展示过的页面都不会进这份名单。
 * 为什么在代码里读文件而不是写死：整份名单可整体回滚（删文件即恢复），
 * 且 sitemap / hreflang 都走这个函数，三处判据不会漂移。
 */
type IndexPolicy = { noindex?: Record<string, string[]> }
let indexPolicySets: Record<string, Set<string>> | null = null

function loadIndexPolicy(): Record<string, Set<string>> {
  if (indexPolicySets) return indexPolicySets
  const out: Record<string, Set<string>> = {}
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'content', 'index-policy.json'), 'utf-8')
    const pol = JSON.parse(raw) as IndexPolicy
    for (const [loc, slugs] of Object.entries(pol.noindex || {})) {
      if (Array.isArray(slugs)) out[loc] = new Set(slugs)
    }
  } catch {
    // 文件缺失 / 解析失败 → 不做任何剪裁（fail-open：宁可多索引，不可误杀）
  }
  indexPolicySets = out
  return out
}

/** 该 slug+语种是否被索引策略判为 noindex。 */
export function isPolicyNoindex(slug: string, locale: string): boolean {
  const set = loadIndexPolicy()[locale]
  return !!set && set.has(slug)
}

/**
 * 该语种版本是否可以进索引。文章级薄稿（<300 词）与语种级空壳（完整度 <20% 且本地正文 <800 字符）
 * 都会 robots:noindex，那么它也不能出现在任何页面的 hreflang 与 sitemap 里 ——
 * 指向 noindex 的 hreflang 是明确的冲突信号，Google 会整组忽略。
 */
export function isIndexableForLocale(article: Article, locale: string): boolean {
  if (article.redirectTo) return false
  // 2026-12-28 内耗合并：canonical 已指向主承接页的页，不再进 sitemap/hreflang（否则 canonical 与 sitemap 互相打架）
  if (article.canonicalTo) return false
  if (article.indexable === false) return false
  if (isThinArticle(article)) return false
  if (isPolicyNoindex(article.slug, locale)) return false
  return !isThinForLocale(article, locale)
}

/** 可进索引的语种列表，供 hreflang 与 sitemap 共用，避免两处判据漂移。 */
export function indexableLocales(article: Article, all: readonly string[]): string[] {
  return all.filter((l) => isIndexableForLocale(article, l))
}

/** Stub articles (title + one-line summary only) should not be indexed and should not claim a read time. */
export function isThinArticle(article: Article, minWords = 300): boolean {
  return countArticleWords(article) < minWords
}

const articlesDir = path.join(process.cwd(), 'content', 'articles')

/**
 * 2026-12-14 构建性能：单次构建里内容是不变的，但 getAllArticles() 每次调用都要
 * readdir + 解析全部 434 个 JSON；而 6,780 个预渲染页面几乎每页都会走一次
 * （getRelatedByCategory / 分类计数 / 侧栏列表），等于每次构建解析约 290 万个 JSON ——
 * 实测这就是「Generating static pages 12.9 分钟 / Vercel 3 CPU 小时」的真正大头，
 * 不是渲染本身。生产构建进程内缓存一份即可；dev 不缓存，改 JSON 立刻生效。
 */
const IS_PROD = process.env.NODE_ENV === 'production'
let allArticlesCache: Article[] | null = null
const articleBySlugCache = new Map<string, Article | null>()

export function getAllArticles(): Article[] {
  if (IS_PROD && allArticlesCache) return allArticlesCache
  if (!fs.existsSync(articlesDir)) return []
  const out = fs.readdirSync(articlesDir)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      const a = JSON.parse(fs.readFileSync(path.join(articlesDir, f), 'utf-8')) as Article
      return { ...a, image: resolveArticleImage(a) }
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  if (IS_PROD) allArticlesCache = out
  return out
}

export function getArticleBySlug(slug: string): Article | null {
  // URL-encoded Chinese characters need to be decoded before file lookup
  const decodedSlug = decodeURIComponent(slug)
  if (IS_PROD && articleBySlugCache.has(decodedSlug)) return articleBySlugCache.get(decodedSlug) ?? null
  const filePath = path.join(articlesDir, `${decodedSlug}.json`)
  let article: Article | null = null
  if (fs.existsSync(filePath)) {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Article
    article = { ...raw, image: resolveArticleImage(raw) }
  }
  if (IS_PROD) articleBySlugCache.set(decodedSlug, article)
  return article
}

export function getIndexableSlugs(): string[] {
  // 2026-11-23 索引治理: 带 redirectTo 的旧 slug 会被 307 重定向, 不应再出现在 sitemap
  return getAllArticles()
    .filter(a => !isThinArticle(a) && !a.redirectTo)
    .map(a => a.slug)
}

export function getAllSlugs(): string[] {
  if (!fs.existsSync(articlesDir)) return []
  return fs.readdirSync(articlesDir)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      try {
        const article = JSON.parse(fs.readFileSync(path.join(articlesDir, f), 'utf-8')) as Article
        return article.slug
      } catch {
        return null
      }
    })
    .filter((s): s is string => s !== null)
}

// 现有页面只传分类、slug 和数量，未传语种时只推荐所有站点语种都可索引的文章。
// 按文章对象缓存，避免每次静态渲染都重复扫描十个语种的正文。
const indexableEverywhere = new WeakMap<Article, boolean>()

function canRecommend(article: Article, locale?: string): boolean {
  if (locale) return isIndexableForLocale(article, locale)
  const cached = indexableEverywhere.get(article)
  if (cached !== undefined) return cached
  const valid = locales.every(language => isIndexableForLocale(article, language))
  indexableEverywhere.set(article, valid)
  return valid
}

export function getRelatedByCategory(
  category: string,
  excludeSlug: string,
  limit = 3,
  locale?: string
): Article[] {
  const articles = getAllArticles()
  const current = articles.find(a => a.slug === excludeSlug)
  const excluded = new Set((current?.relatedArticles || []).map(a => typeof a === 'string' ? a : a.slug))
  excluded.add(excludeSlug)
  const result: Article[] = []
  for (const sameCategory of [true, false]) {
    const target = sameCategory ? limit : Math.min(3, limit)
    for (const article of articles) {
      if (result.length >= target) break
      if ((article.category === category) !== sameCategory || excluded.has(article.slug)) continue
      if (!canRecommend(article, locale)) continue
      result.push(article)
      excluded.add(article.slug)
    }
  }
  return result
}

/**
 * Get article title localized for a given locale.
 * Falls back to English if locale-specific title is missing.
 */
export function getArticleTitle(article: Article, locale: string): string {
  return article.title[locale] || article.title.en || article.slug
}

/**
 * Humanize a slug into a display label.
 * e.g. "high-tensile-bolts-grade-8-8-10-9" → "High Tensile Bolts Grade 8 8 10 9"
 * (Preserves numeric values verbatim; do not interpret dash-separated numbers as decimals.)
 */
export function humanizeSlug(slug: string): string {
  return slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
}

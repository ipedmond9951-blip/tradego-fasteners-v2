// 分享预览图（Open Graph）统一出口
//
// 来历：2026-12-11 on-page 体检发现 1,201 个页面缺 og:image，全是列表/枢纽页
// （standards 730、industry 390、markets 60、documents/products 各 10）。
// 根因不是没配图，而是 Next 的 metadata 合并规则——页面级 openGraph 是**浅覆盖**，
// 子页只要写了 openGraph（哪怕只写 title/url），父级 layout 里的 images 就被整体丢掉。
// 所以这 6 个模板统一从这里取图，别再各自手写。
//
// 选图口径：只用品牌/产品白底图，不碰任何带客户标识的素材
// （如蓝白 "FASTENERS & BOLT WORLD" 箱子，那属于客户信息，禁外发）。

export const SITE_URL = 'https://www.tradego-fasteners.com'

export type OgImage = {
  url: string
  width: number
  height: number
  alt: string
}

/** 全站默认分享图：1200×630，品牌产品白底图 */
export const OG_IMAGE: OgImage = {
  url: `${SITE_URL}/images/og-image.webp`,
  width: 1200,
  height: 630,
  alt: 'TradeGo Fasteners — Fastener Manufacturer & Exporter',
}

/**
 * 给页面级 openGraph 补上图片，已有 images 的不动。
 * 用法：openGraph: withOgImage({ title, description, url, type: 'website' })
 */
export function withOgImage<T extends Record<string, unknown>>(og: T, image: OgImage = OG_IMAGE): T & { images: OgImage[] } {
  const existing = (og as { images?: OgImage[] }).images
  return { ...og, images: existing?.length ? existing : [image] }
}

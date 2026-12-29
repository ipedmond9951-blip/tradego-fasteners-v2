import { coverVariants, imgVariants, thumbVariants } from '@/lib/imgVariants'

export type ResponsiveImgGroup = 'prod' | 'cover' | 'thumb'

const GROUPS: Record<ResponsiveImgGroup, { out: string; variants: Record<string, number[]> }> = {
  prod: { out: '/images/opt/prod', variants: imgVariants },
  cover: { out: '/images/opt/cover', variants: coverVariants },
  thumb: { out: '/images/opt/thumb', variants: thumbVariants },
}

interface ResponsiveImgProps {
  /** 原图路径，例如 /images/products/drywall-screws-1.webp */
  src: string
  alt: string
  /** 必填，用于让浏览器按真实排版宽度挑档（PSI: Properly size images） */
  sizes: string
  /** 变体分组：prod=200/400/600，cover=400/480/800，thumb=64/128 */
  group?: ResponsiveImgGroup
  /** 版式宽高比，防 CLS；不给则按 4:3 */
  width?: number
  height?: number
  className?: string
  /** 首屏图用 true：eager + fetchpriority=high */
  priority?: boolean
  /** 原图本身就不大（例如 hero/xxx-480.webp）时，把 src 一起放进 srcset 的最高档 */
  withOriginal?: boolean
}

/**
 * 静态托管下的响应式图片。
 *
 * CF Pages 上 next/image 的 images.unoptimized=true，产物里连 sizes 都被剥掉，
 * 移动端直接吃原图（PSI 报 357KB 浪费）。这里改用预生成的 WebP 变体
 * （scripts/gen-responsive-images.py 产出 src/lib/imgVariants.ts），构建期拼 srcset，
 * 缺档不猜路径：manifest 里没有就退回单张原图。
 */
export default function ResponsiveImg({
  src,
  alt,
  sizes,
  group = 'prod',
  width,
  height,
  className,
  priority = false,
  withOriginal = false,
}: ResponsiveImgProps) {
  const { out, variants } = GROUPS[group]
  const widths = variants[src] || []
  const base = src.replace(/\.(webp|jpe?g|png)$/i, '')
  const dir = base.slice(0, base.lastIndexOf('/'))
  const stem = base.slice(base.lastIndexOf('/') + 1)
  const variantUrl = (w: number) => `${dir.replace(/^\/images\/[^/]+/, out)}/${stem}-${w}.webp`

  const set = widths.map((w) => `${variantUrl(w)} ${w}w`)
  if (withOriginal && widths.length) set.push(`${src} ${(width || 800)}w`)

  // 有变体时：低档变体做兜底 src（老浏览器无 srcset 也不会吃原图）；
  // 无变体时：回原图，绝不留空 src。
  const fallback = widths.length ? variantUrl(widths[Math.min(1, widths.length - 1)]) : src

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fallback}
      srcSet={set.length ? set.join(', ') : undefined}
      sizes={set.length ? sizes : undefined}
      alt={alt}
      width={width || 600}
      height={height || 450}
      className={className}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  )
}

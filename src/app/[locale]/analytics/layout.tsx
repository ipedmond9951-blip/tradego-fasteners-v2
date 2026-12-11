import type { Metadata } from 'next'

// 内部数据看板（SEOStats），不是对外内容页：
// - 没有 H1、没有对外文案，被索引只会稀释站点质量信号
// - 2026-12-11 on-page 体检（scripts/audit-onpage-seo.py）发现 10 个语种的 /analytics
//   都是 indexable 且 h1=0，这里统一按 noindex 处理
export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
}

export default function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  return children
}

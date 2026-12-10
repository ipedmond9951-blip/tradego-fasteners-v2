import { type Locale } from '@/i18n'
import { navLabels, pick } from '@/lib/uiCopy'

interface NavigationSchemaProps {
  locale: Locale
}

export default function NavigationSchema({ locale }: NavigationSchemaProps) {
  const baseUrl = 'https://www.tradego-fasteners.com'

  // 2026-12-10 修：原先 localePrefix 带尾斜杠后再拼 `/products`，非英语语种会产出
  // `.../hi//products` 双斜杠；英语语种则产出 `.../products`（无尾斜杠，308 跳转）。
  // 两种形态都会被 Google 记成"网页会自动重定向 / 404"，是 GSC 重定向桶的持续来源。
  // 现在统一以 `/{locale}/` 为根、每段都带尾斜杠，与 canonical 完全一致。
  const base = `${baseUrl}/${locale}/`

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SiteNavigationElement',
    name: 'Main Navigation',
    url: base,
    hasMenuSection: {
      '@type': 'MenuSection',
      hasMenuItem: [
        {
          '@type': 'MenuItem',
          name: pick(navLabels.home, locale),
          url: base,
        },
        {
          '@type': 'MenuItem',
          name: pick(navLabels.products, locale),
          url: `${base}products/`,
        },
        {
          '@type': 'MenuItem',
          name: pick(navLabels.industry, locale),
          url: `${base}industry/`,
        },
        {
          '@type': 'MenuItem',
          name: pick(navLabels.about, locale),
          url: `${base}#about`,
        },
        {
          '@type': 'MenuItem',
          name: pick(navLabels.contact, locale),
          url: `${base}#inquiry`,
        },
      ],
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

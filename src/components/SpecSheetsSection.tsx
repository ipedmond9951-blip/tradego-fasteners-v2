import type { Locale } from '@/i18n'
import { specSheetLibrary, specSheetLibraryCopy } from '@/lib/specSheets'

// 产品总览页的"规格库"入口：把站内流量引到自有可引用页（GitHub Pages）。
export default function SpecSheetsSection({ locale }: { locale: Locale }) {
  const copy = specSheetLibraryCopy[locale] || specSheetLibraryCopy.en
  return (
    <section className="bg-gray-50 rounded-xl border border-gray-100 p-6 md:p-8">
      <h2 className="text-xl font-bold text-gray-900 mb-2">{copy.heading}</h2>
      <p className="text-sm text-gray-600 mb-4">{copy.note}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {specSheetLibrary.map(item => (
          <li key={item.href}>
            <a
              href={item.href}
              className="text-sm text-primary-800 underline underline-offset-2"
              rel="noopener"
              target="_blank"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

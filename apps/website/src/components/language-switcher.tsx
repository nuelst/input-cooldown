'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useTransition } from 'react'

import { usePathname, useRouter } from '@/i18n/navigation'
import { localeNames, routing, type Locale } from '@/i18n/routing'

/** Same page, other language. Anchors differ per language, so no #hash. */
export function LanguageSwitcher() {
  const t = useTranslations('header')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  return (
    <label className="lang-switcher" data-pending={pending || undefined}>
      <span className="sr-only">{t('language')}</span>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      <select
        value={locale}
        onChange={e => {
          const next = e.target.value as Locale
          startTransition(() => router.replace(pathname, { locale: next }))
        }}
      >
        {routing.locales.map(l => (
          <option key={l} value={l} lang={l}>
            {localeNames[l]}
          </option>
        ))}
      </select>
    </label>
  )
}

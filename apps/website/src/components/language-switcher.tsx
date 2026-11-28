'use client'

import { Globe } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTransition } from 'react'

import { usePathname, useRouter } from '@/i18n/navigation'
import { localeNames, routing, type Locale } from '@/i18n/routing'
import { cn } from '@/lib/utils'

/** Same page, other language. Anchors differ per language, so no #hash. */
export function LanguageSwitcher() {
  const t = useTranslations('header')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  return (
    <label
      className={cn(
        'relative flex h-8 items-center gap-1.5 rounded-full px-2 text-muted transition-colors hover:text-fg',
        'focus-within:ring-2 focus-within:ring-line-strong',
        pending && 'opacity-60',
      )}
    >
      <span className="sr-only">{t('language')}</span>
      <Globe className="size-3.5" aria-hidden />
      <select
        value={locale}
        className="cursor-pointer appearance-none bg-transparent text-[13px] outline-none [&>option]:bg-bg [&>option]:text-fg"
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

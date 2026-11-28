import { defineRouting } from 'next-intl/routing'

export const locales = ['en', 'pt', 'es', 'fr', 'zh'] as const
export type Locale = (typeof locales)[number]

export const routing = defineRouting({
  locales,
  defaultLocale: 'en',
  // English at the root (/getting-started), others prefixed (/pt/getting-started)
  localePrefix: 'as-needed',
})

/** Native names, shown in the language switcher. */
export const localeNames: Record<Locale, string> = {
  en: 'English',
  pt: 'Português',
  es: 'Español',
  fr: 'Français',
  zh: '中文',
}

/** BCP 47 tag for <html lang> and hreflang. */
export const htmlLang: Record<Locale, string> = {
  en: 'en',
  pt: 'pt-PT',
  es: 'es',
  fr: 'fr',
  zh: 'zh-Hans',
}

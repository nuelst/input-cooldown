import type { Metadata } from 'next'

import { htmlLang, routing, type Locale } from '@/i18n/routing'

/** Canonical + hreflang links for a path such as "/getting-started". */
export function alternates(locale: string, path: string): Metadata['alternates'] {
  const href = (l: string) => {
    const prefix = l === routing.defaultLocale ? '' : `/${l}`
    return path === '/' ? prefix || '/' : `${prefix}${path}`
  }
  return {
    canonical: href(locale),
    languages: {
      ...Object.fromEntries(routing.locales.map(l => [htmlLang[l as Locale], href(l)])),
      'x-default': href(routing.defaultLocale),
    },
  }
}

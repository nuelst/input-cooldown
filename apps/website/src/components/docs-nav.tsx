'use client'

import { useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'
import { docsNav, flatNav } from '@/lib/site'

const strip = (p: string) => p.replace(/^\/|\/$/g, '')

export function DocsSidebar() {
  const t = useTranslations()
  const current = strip(usePathname())
  return (
    <nav className="sidebar" aria-label={t('docs.documentation')}>
      {docsNav.map(group => (
        <div key={group.title} className="sidebar-group">
          <p className="sidebar-title">{t(`nav.${group.title}`)}</p>
          <ul>
            {group.items.map(item => (
              <li key={item.slug}>
                <Link
                  href={`/${item.slug}`}
                  aria-current={current === item.slug ? 'page' : undefined}
                >
                  {t(`nav.${item.title}`)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function PrevNext() {
  const t = useTranslations()
  const current = strip(usePathname())
  const i = flatNav.findIndex(n => n.slug === current)
  if (i === -1) return null
  const prev = flatNav[i - 1]
  const next = flatNav[i + 1]
  return (
    <nav className="prev-next" aria-label={t('docs.pagination')}>
      {prev ? (
        <Link href={`/${prev.slug}`} className="pn prev">
          <span>{t('docs.previous')}</span>
          {t(`nav.${prev.title}`)}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={`/${next.slug}`} className="pn next">
          <span>{t('docs.next')}</span>
          {t(`nav.${next.title}`)}
        </Link>
      )}
    </nav>
  )
}

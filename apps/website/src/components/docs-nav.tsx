'use client'

import { ArrowLeft, ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'
import { springs } from '@/lib/motion'
import { docsNav, flatNav } from '@/lib/site'
import { cn } from '@/lib/utils'

const strip = (p: string) => p.replace(/^\/|\/$/g, '')

/** `id` keeps the active pill of each copy (desktop, mobile) separate. */
export function DocsSidebar({ id = 'sidebar' }: { id?: string }) {
  const t = useTranslations()
  const current = strip(usePathname())
  return (
    <nav aria-label={t('docs.documentation')} className="grid gap-7">
      {docsNav.map(group => (
        <div key={group.title}>
          <p className="mb-2 px-2.5 text-[11px] font-medium tracking-[0.08em] text-faint uppercase">
            {t(`nav.${group.title}`)}
          </p>
          <ul className="grid gap-px">
            {group.items.map(item => {
              const active = current === item.slug
              return (
                <li key={item.slug}>
                  <Link
                    href={`/${item.slug}`}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative block rounded-md px-2.5 py-1.5 text-[13.5px] transition-colors',
                      active ? 'text-fg' : 'text-muted hover:text-fg',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={`${id}-pill`}
                        transition={springs.indicator}
                        className="absolute inset-0 rounded-md bg-subtle ring-1 ring-line"
                      />
                    )}
                    <span className="relative">{t(`nav.${item.title}`)}</span>
                  </Link>
                </li>
              )
            })}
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
  const card =
    'group grid gap-1 rounded-xl border border-line px-4 py-3.5 transition-colors hover:border-line-strong hover:bg-subtle'
  return (
    <nav aria-label={t('docs.pagination')} className="mt-16 grid gap-3 sm:grid-cols-2">
      {prev ? (
        <Link href={`/${prev.slug}`} className={card}>
          <span className="flex items-center gap-1 text-[12px] text-faint">
            <ArrowLeft className="size-3 transition-transform group-hover:-translate-x-0.5" aria-hidden />
            {t('docs.previous')}
          </span>
          <span className="text-[14px] font-medium text-fg">{t(`nav.${prev.title}`)}</span>
        </Link>
      ) : (
        <span className="max-sm:hidden" />
      )}
      {next && (
        <Link href={`/${next.slug}`} className={cn(card, 'text-right')}>
          <span className="flex items-center justify-end gap-1 text-[12px] text-faint">
            {t('docs.next')}
            <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
          <span className="text-[14px] font-medium text-fg">{t(`nav.${next.title}`)}</span>
        </Link>
      )}
    </nav>
  )
}

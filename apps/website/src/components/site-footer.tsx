import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { site } from '@/lib/site'
import { cn } from '@/lib/utils'

const ext = { target: '_blank', rel: 'noreferrer' } as const
const link = 'text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg'

export function SiteFooter({ className }: { className?: string }) {
  const t = useTranslations('footer')
  return (
    <footer className={cn('border-t border-line', className)}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-8 text-[13px] text-faint sm:px-6">
        <p>
          {t.rich('license', {
            author: (chunks: ReactNode) => (
              <a href={site.author.url} className={link} {...ext}>
                {chunks}
              </a>
            ),
          })}{' '}
          {t.rich('inspired', {
            link: (chunks: ReactNode) => (
              <a href={site.inputOtp} className={link} {...ext}>
                {chunks}
              </a>
            ),
          })}
        </p>
        <nav className="flex items-center gap-5" aria-label="Links">
          <a href={site.github} className="transition-colors hover:text-fg" {...ext}>
            GitHub
          </a>
          <a href={site.npm} className="transition-colors hover:text-fg" {...ext}>
            npm
          </a>
        </nav>
      </div>
    </footer>
  )
}

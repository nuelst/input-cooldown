import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { DocsSidebar, PrevNext } from '@/components/docs-nav'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Toc } from '@/components/toc'
import { TocSheet } from '@/components/toc-sheet'

const sticky = 'no-scrollbar sticky top-14 h-[calc(100dvh-3.5rem)] self-start overflow-y-auto py-10'

export default function DocsLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('docs')
  return (
    <>
      <SiteHeader />
      <div className="mx-auto grid max-w-6xl grid-cols-1 px-4 sm:px-6 md:grid-cols-[208px_minmax(0,1fr)] xl:grid-cols-[208px_minmax(0,1fr)_208px]">
        <aside className={`${sticky} hidden border-r border-line pr-4 md:block`}>
          <DocsSidebar />
        </aside>
        <main className="min-w-0 pt-8 pb-24 md:px-10 md:pt-12 xl:px-12 xl:pb-12">
          <details className="group mb-8 rounded-xl border border-line md:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[14px] font-medium [&::-webkit-details-marker]:hidden">
              {t('menu')}
              <ChevronDown className="size-4 text-faint transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="border-t border-line px-1.5 py-4">
              <DocsSidebar id="mobile" />
            </div>
          </details>
          <article className="prose mx-auto max-w-[680px]">{children}</article>
          <div className="mx-auto max-w-[680px]">
            <PrevNext />
          </div>
        </main>
        <aside className={`${sticky} hidden xl:block`}>
          <Toc />
        </aside>
        <TocSheet />
      </div>
      <SiteFooter />
    </>
  )
}

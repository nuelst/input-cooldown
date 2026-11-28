import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { DocsSidebar, PrevNext } from '@/components/docs-nav'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Toc } from '@/components/toc'

export default function DocsLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('docs')
  return (
    <>
      <SiteHeader />
      <div className="docs-shell">
        <aside className="docs-aside">
          <DocsSidebar />
        </aside>
        <main className="docs-main">
          <details className="mobile-nav">
            <summary>{t('menu')}</summary>
            <DocsSidebar />
          </details>
          <article className="prose">{children}</article>
          <PrevNext />
          <SiteFooter />
        </main>
        <aside className="docs-toc">
          <Toc />
        </aside>
      </div>
    </>
  )
}

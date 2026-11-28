import type { ReactNode } from 'react'

import { DocsSidebar, PrevNext } from '@/components/docs-nav'
import { SiteFooter, SiteHeader } from '@/components/site-header'
import { Toc } from '@/components/toc'

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader docs />
      <div className="docs-shell">
        <aside className="docs-aside">
          <DocsSidebar />
        </aside>
        <main className="docs-main">
          <details className="mobile-nav">
            <summary>Menu</summary>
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

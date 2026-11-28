'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { docsNav, flatNav } from '@/lib/site'

function normalize(p: string) {
  return p.endsWith('/') ? p : p + '/'
}

export function DocsSidebar() {
  const pathname = normalize(usePathname())
  return (
    <nav className="sidebar" aria-label="Documentation">
      {docsNav.map(group => (
        <div key={group.title} className="sidebar-group">
          <p className="sidebar-title">{group.title}</p>
          <ul>
            {group.items.map(item => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? 'page' : undefined}
                >
                  {item.title}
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
  const pathname = normalize(usePathname())
  const i = flatNav.findIndex(n => n.href === pathname)
  if (i === -1) return null
  const prev = flatNav[i - 1]
  const next = flatNav[i + 1]
  return (
    <nav className="prev-next" aria-label="Pagination">
      {prev ? (
        <Link href={prev.href} className="pn prev">
          <span>Previous</span>
          {prev.title}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.href} className="pn next">
          <span>Next</span>
          {next.title}
        </Link>
      )}
    </nav>
  )
}

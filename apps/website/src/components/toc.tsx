'use client'

import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

interface Heading {
  id: string
  text: string
  level: number
}

/** Reads the rendered h2/h3s of the article, highlights the one in view. */
export function Toc() {
  const t = useTranslations('docs')
  const pathname = usePathname()
  const [headings, setHeadings] = useState<Heading[]>([])
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const els = Array.from(
      document.querySelectorAll<HTMLElement>('.prose h2[id], .prose h3[id]'),
    )
    setHeadings(
      els.map(el => ({
        id: el.id,
        text: el.dataset.toc ?? el.textContent ?? '',
        level: el.tagName === 'H2' ? 2 : 3,
      })),
    )
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.find(e => e.isIntersecting)
        if (visible) setActive(visible.target.id)
      },
      { rootMargin: '0px 0px -70% 0px' },
    )
    els.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [pathname])

  if (headings.length === 0) return null
  return (
    <nav className="toc" aria-label={t('onThisPage')}>
      <p className="sidebar-title">{t('onThisPage')}</p>
      <ul>
        {headings.map(h => (
          <li key={h.id} data-level={h.level}>
            <a href={`#${h.id}`} aria-current={active === h.id ? 'true' : undefined}>
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

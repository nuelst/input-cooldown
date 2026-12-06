'use client'

import { AlignLeft } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { useTranslations } from 'next-intl'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

export type Heading = { id: string; text: string; level: number; index: string }

/** Space under the sticky header when scrolling to a heading. */
const SCROLL_OFFSET = 88
const ROW_HEIGHT = 27
const NESTED_OFFSET = 12
const tickSpring = { type: 'spring', stiffness: 600, damping: 30 } as const

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function numberHeadings(elements: HTMLElement[]): Heading[] {
  let h2 = 0
  let h3 = 0
  return elements.map(el => {
    const level = el.tagName === 'H3' ? 3 : 2
    if (level === 2) {
      h2 += 1
      h3 = 0
    } else h3 += 1
    return {
      id: el.id,
      text: el.dataset.toc ?? el.textContent ?? '',
      level,
      index: level === 2 ? `${h2}.` : `${h3}.`,
    }
  })
}

/** Reads the article headings, follows the one in view and scrolls to one on click. */
export function useHeadings() {
  const pathname = usePathname()
  const [headings, setHeadings] = useState<Heading[]>([])
  const [activeId, setActiveId] = useState('')
  // While a click-triggered scroll runs, the clicked item stays active
  const lockRef = useRef<string | null>(null)

  useEffect(() => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>('.prose h2[id], .prose h3[id]'),
    )
    setHeadings(numberHeadings(elements))

    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (lockRef.current) return
        const atBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
        if (atBottom) {
          setActiveId(elements[elements.length - 1]?.id ?? '')
          return
        }
        let current = elements[0]?.id ?? ''
        for (const el of elements) {
          if (el.getBoundingClientRect().top - SCROLL_OFFSET - 1 <= 0) current = el.id
          else break
        }
        setActiveId(current)
      })
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [pathname])

  const navigateTo = useCallback((id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    const top = target.getBoundingClientRect().top + window.scrollY - SCROLL_OFFSET
    const instant = reducedMotion()

    lockRef.current = id
    const release = () => {
      if (lockRef.current !== id) return
      lockRef.current = null
      window.dispatchEvent(new Event('scroll'))
    }
    window.addEventListener('scrollend', release, { once: true })
    // Fallback for browsers without `scrollend`, or when there is nothing to scroll
    window.setTimeout(release, instant ? 50 : 1000)

    window.scrollTo({ top, behavior: instant ? 'auto' : 'smooth' })
    history.replaceState(null, '', `#${id}`)
    setActiveId(id)
  }, [])

  return { headings, activeId, navigateTo }
}

export function Toc() {
  const t = useTranslations('docs')
  const { headings, activeId, navigateTo } = useHeadings()
  if (headings.length === 0) return null

  return (
    <MotionConfig reducedMotion="user">
      <nav aria-label={t('onThisPage')}>
        <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
          <AlignLeft className="size-3.5" aria-hidden />
          {t('onThisPage')}
        </p>
        <TocList
          headings={headings}
          activeId={activeId}
          onNavigate={(event, id) => {
            event.preventDefault()
            navigateTo(id)
          }}
          className="no-scrollbar mt-4 max-h-[65vh] overflow-x-hidden overflow-y-auto"
        />
      </nav>
    </MotionConfig>
  )
}

/**
 * Headings drawn as a ruler. Rows have a fixed height, so the active bar and the
 * hover state are placed by index, without measuring the DOM.
 */
export function TocList({
  headings,
  activeId,
  onNavigate,
  className,
  rowHeight = ROW_HEIGHT,
  linkClassName = 'text-[13px]',
}: {
  headings: Heading[]
  activeId: string
  onNavigate: (event: React.MouseEvent<HTMLAnchorElement>, id: string) => void
  className?: string
  rowHeight?: number
  linkClassName?: string
}) {
  const [hovered, setHovered] = useState<number | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const mountedRef = useRef(false)

  const activeIndex = headings.findIndex(h => h.id === activeId)
  const activeNested = headings[activeIndex]?.level === 3

  // Keeps the active item visible when the list scrolls on its own
  useEffect(() => {
    const list = listRef.current
    const firstRun = !mountedRef.current
    mountedRef.current = true
    if (!list || activeIndex < 0 || list.scrollHeight <= list.clientHeight) return
    const delta =
      activeIndex * rowHeight + rowHeight / 2 - list.scrollTop - list.clientHeight / 2
    if (Math.abs(delta) > 40) {
      list.scrollBy({ top: delta, behavior: firstRun || reducedMotion() ? 'auto' : 'smooth' })
    }
  }, [activeIndex, rowHeight])

  return (
    <ul ref={listRef} onPointerLeave={() => setHovered(null)} className={cn('relative', className)}>
      {activeIndex >= 0 && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 z-10 h-[1.5px] w-6 -translate-y-1/2 rounded-full bg-fg"
          initial={false}
          animate={{
            top: activeIndex * rowHeight + rowHeight / 2,
            left: activeNested ? NESTED_OFFSET : 0,
          }}
          transition={springs.indicator}
        />
      )}

      {headings.map((heading, i) => {
        const active = i === activeIndex
        const isHovered = i === hovered
        const nested = heading.level === 3
        return (
          <li
            key={heading.id}
            className="relative"
            style={{ height: rowHeight }}
            onPointerEnter={e => {
              if (e.pointerType === 'mouse') setHovered(i)
            }}
          >
            {/* Main tick: grows on hover, gives way to the bar when active */}
            <motion.span
              aria-hidden
              className={cn(
                'absolute top-1/2 h-px -translate-y-1/2 bg-line-strong',
                nested ? 'left-3' : 'left-0',
              )}
              initial={false}
              animate={{ width: active ? 0 : isHovered ? 22 : 16 }}
              transition={tickSpring}
            />
            {/* Minor ticks between items */}
            {i < headings.length - 1 && (
              <span
                aria-hidden
                className="absolute top-1/2 left-0 flex flex-col justify-evenly"
                style={{ height: rowHeight }}
              >
                {[0, 1, 2].map(tick => (
                  <span key={tick} className="block h-px w-2 bg-line" />
                ))}
              </span>
            )}
            <a
              href={`#${heading.id}`}
              onClick={e => onNavigate(e, heading.id)}
              aria-current={active ? 'location' : undefined}
              title={heading.text}
              className={cn(
                'relative flex h-full items-center transition-colors duration-200',
                linkClassName,
                nested ? 'pl-[42px]' : 'pl-[30px]',
                active || isHovered ? 'text-fg' : 'text-faint',
              )}
            >
              <motion.span
                className="flex min-w-0 items-center gap-1.5"
                initial={false}
                animate={{ x: active ? 6 : isHovered ? 4 : 0 }}
                transition={springs.snappy}
              >
                <span className="tabular-nums opacity-70">{heading.index}</span>
                <span className="truncate">{heading.text}</span>
              </motion.span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

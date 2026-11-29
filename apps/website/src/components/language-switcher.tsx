'use client'

import { Check, ChevronDown, Globe } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, useTransition } from 'react'

import { usePathname, useRouter } from '@/i18n/navigation'
import { localeNames, routing, type Locale } from '@/i18n/routing'
import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

const locales = routing.locales

/**
 * Same page, other language. Anchors differ per language, so no #hash.
 * A listbox: arrows move, Enter/Space pick, Escape or a click outside closes.
 */
export function LanguageSwitcher() {
  const t = useTranslations('header')
  const locale = useLocale() as Locale
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const current = locales.indexOf(locale)

  const show = () => {
    setActive(current)
    setOpen(true)
  }
  const close = (focusButton = true) => {
    setOpen(false)
    if (focusButton) buttonRef.current?.focus()
  }
  const choose = (next: Locale) => {
    close()
    if (next !== locale) startTransition(() => router.replace(pathname, { locale: next }))
  }

  // Focus the list when it opens, so the keyboard works right away
  useEffect(() => {
    if (open) listRef.current?.focus()
  }, [open])

  // Close on a click outside
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const onListKey = (e: React.KeyboardEvent) => {
    const last = locales.length - 1
    const moves: Record<string, () => number> = {
      ArrowDown: () => (active >= last ? 0 : active + 1),
      ArrowUp: () => (active <= 0 ? last : active - 1),
      Home: () => 0,
      End: () => last,
    }
    if (moves[e.key]) {
      e.preventDefault()
      setActive(moves[e.key]!())
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(locales[active]!)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'Tab') {
      close(false)
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${t('language')}: ${localeNames[locale]}`}
        onClick={() => (open ? close() : show())}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            show()
          }
        }}
        className={cn(
          'flex h-8 items-center gap-1.5 rounded-full px-2 text-[13px] text-muted transition-colors hover:text-fg',
          open && 'text-fg',
          pending && 'opacity-60',
        )}
      >
        <Globe className="size-3.5" aria-hidden />
        <span className="max-sm:hidden">{localeNames[locale]}</span>
        <ChevronDown
          className={cn('size-3 transition-transform duration-200', open && 'rotate-180')}
          aria-hidden
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            tabIndex={-1}
            aria-label={t('language')}
            aria-activedescendant={`${id}-${locales[active]}`}
            onKeyDown={onListKey}
            initial={{ opacity: 0, scale: 0.96, y: -4, filter: 'blur(4px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.96, y: -4, filter: 'blur(4px)' }}
            transition={{ type: 'spring', stiffness: 520, damping: 34 }}
            className="absolute top-[calc(100%+8px)] right-0 z-40 w-44 origin-top-right rounded-xl border border-line bg-bg p-1 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] outline-none"
          >
            {locales.map((l, i) => {
              const selected = l === locale
              const highlighted = i === active
              return (
                <li
                  key={l}
                  id={`${id}-${l}`}
                  role="option"
                  aria-selected={selected}
                  lang={l}
                  onPointerMove={() => setActive(i)}
                  onClick={() => choose(l)}
                  className={cn(
                    'relative flex h-8 cursor-pointer items-center justify-between rounded-lg px-2.5 text-[13px] transition-colors',
                    highlighted || selected ? 'text-fg' : 'text-muted',
                  )}
                >
                  {highlighted && (
                    <motion.span
                      layoutId={`${id}-hover`}
                      transition={springs.indicator}
                      className="absolute inset-0 rounded-lg bg-subtle"
                    />
                  )}
                  <span className="relative">{localeNames[l]}</span>
                  <span className="relative flex items-center gap-2">
                    <span className="font-mono text-[10.5px] text-faint uppercase">{l}</span>
                    <Check
                      className={cn('size-3.5', selected ? 'opacity-100' : 'opacity-0')}
                      aria-hidden
                    />
                  </span>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

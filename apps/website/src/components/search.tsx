'use client'

import { Dialog } from '@base-ui/react/dialog'
import { CornerDownLeft, FileText, Hash, Search as SearchIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'

import { useRouter } from '@/i18n/navigation'
import type { SearchEntry } from '@/lib/search-index'
import { cn } from '@/lib/utils'

const MAX_RESULTS = 20

/** Lowercase, without accents. Keeps the length of most strings, so indices still match. */
const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface Result extends SearchEntry {
  score: number
  excerpt: string
}

function excerpt(text: string, terms: string[]) {
  const norm = normalize(text)
  const at = Math.min(...terms.map(t => norm.indexOf(t)).filter(i => i >= 0))
  if (!Number.isFinite(at)) return text.slice(0, 120)
  const start = Math.max(0, at - 40)
  return `${start > 0 ? '…' : ''}${text.slice(start, start + 140)}${start + 140 < text.length ? '…' : ''}`
}

function search(index: SearchEntry[], query: string): Result[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return []
  const results: Result[] = []
  for (const entry of index) {
    const page = normalize(entry.page)
    const heading = normalize(entry.heading ?? '')
    const text = normalize(entry.text)
    let score = 0
    let ok = true
    for (const term of terms) {
      const s = (heading.includes(term) ? 10 : 0) + (page.includes(term) ? (entry.heading ? 3 : 12) : 0) + (text.includes(term) ? 1 : 0)
      if (!s) {
        ok = false
        break
      }
      score += s
    }
    if (ok) results.push({ ...entry, score, excerpt: excerpt(entry.text, terms) })
  }
  return results.sort((a, b) => b.score - a.score).slice(0, MAX_RESULTS)
}

/** Wraps the query terms in <mark>. */
function highlight(text: string, query: string): ReactNode {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return text
  const norm = normalize(text)
  const marks: [number, number][] = []
  for (const term of terms) {
    for (let i = norm.indexOf(term); i >= 0; i = norm.indexOf(term, i + term.length)) marks.push([i, i + term.length])
  }
  marks.sort((a, b) => a[0] - b[0])
  const out: ReactNode[] = []
  let pos = 0
  for (const [from, to] of marks) {
    if (from < pos) continue
    out.push(text.slice(pos, from), <mark key={from}>{text.slice(from, to)}</mark>)
    pos = to
  }
  out.push(text.slice(pos))
  return out.map((part, i) => <Fragment key={i}>{part}</Fragment>)
}

const indexCache = new Map<string, Promise<SearchEntry[]>>()
function loadIndex(locale: string) {
  let promise = indexCache.get(locale)
  if (!promise) {
    promise = fetch(`/search-index/${locale}.json`).then(r => (r.ok ? r.json() : []))
    promise.catch(() => indexCache.delete(locale))
    indexCache.set(locale, promise)
  }
  return promise
}

/** ⌘K / Ctrl+K or "/" opens a search over the docs, in the current language. */
export function Search() {
  const t = useTranslations('search')
  const locale = useLocale()
  const router = useRouter()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState<SearchEntry[] | null>(null)
  const [active, setActive] = useState(0)
  const [mac, setMac] = useState(true)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent))
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        setOpen(o => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (open) void loadIndex(locale).then(setIndex)
  }, [open, locale])

  const results = useMemo(() => (index ? search(index, query) : []), [index, query])
  useEffect(() => setActive(0), [query])
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = (result: Result | undefined) => {
    if (!result) return
    setOpen(false)
    router.push(result.href)
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={next => {
        setOpen(next)
        if (!next) setQuery('')
      }}
    >
      <Dialog.Trigger
        aria-keyshortcuts="Meta+K Control+K"
        className="flex h-8 items-center gap-2 rounded-full border border-line px-2 text-[13px] text-faint transition-colors hover:text-fg max-sm:size-8 max-sm:justify-center max-sm:border-0 sm:w-44 sm:pr-1.5 sm:pl-3"
      >
        <SearchIcon className="size-3.5 shrink-0" aria-hidden />
        <span className="max-sm:sr-only">{t('button')}</span>
        <kbd className="ml-auto rounded-lg border border-line px-1.5 font-sans text-[11px] max-sm:hidden">
          {mac ? '⌘' : 'Ctrl '}K
        </kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          initialFocus={inputRef}
          className="fixed top-[12vh] left-1/2 z-50 flex max-h-[min(560px,76vh)] w-[min(600px,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-line bg-bg text-fg shadow-2xl shadow-black/20 outline-none transition-[scale,opacity] duration-150 ease-out data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0"
        >
          <Dialog.Title className="sr-only">{t('button')}</Dialog.Title>
          <div className="flex shrink-0 items-center gap-3 border-b border-line px-4">
            <SearchIcon className="size-4 shrink-0 text-faint" aria-hidden />
            <input
              ref={inputRef}
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls={`${id}-list`}
              aria-activedescendant={results[active] ? `${id}-${active}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              placeholder={t('placeholder')}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault()
                  if (!results.length) return
                  const step = e.key === 'ArrowDown' ? 1 : -1
                  setActive(a => (a + step + results.length) % results.length)
                } else if (e.key === 'Enter') {
                  e.preventDefault()
                  go(results[active])
                }
              }}
              className="h-13 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
            />
            <kbd className="rounded-md border border-line px-1.5 text-[11px] text-faint">Esc</kbd>
          </div>

          <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={t('button')} className="no-scrollbar min-h-0 overflow-y-auto p-2 empty:hidden">
            {results.map((r, i) => (
              <li
                key={r.href}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerMove={() => setActive(i)}
                onClick={() => go(r)}
                className={cn('flex cursor-pointer gap-3 rounded-xl px-3 py-2.5', i === active && 'bg-subtle')}
              >
                {r.heading ? (
                  <Hash className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden />
                ) : (
                  <FileText className="mt-0.5 size-4 shrink-0 text-faint" aria-hidden />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium">
                    {r.heading ? (
                      <>
                        <span className="text-faint">{r.page} › </span>
                        {highlight(r.heading, query)}
                      </>
                    ) : (
                      highlight(r.page, query)
                    )}
                  </p>
                  {r.excerpt && (
                    <p className="search-excerpt mt-0.5 line-clamp-2 text-[13px] text-muted">{highlight(r.excerpt, query)}</p>
                  )}
                </div>
                {i === active && <CornerDownLeft className="mt-0.5 size-3.5 shrink-0 text-faint" aria-hidden />}
              </li>
            ))}
          </ul>

          {query.trim() && index && results.length === 0 && (
            <p className="px-4 py-10 text-center text-[14px] text-muted">{t('empty', { query: query.trim() })}</p>
          )}
          <p className="sr-only" role="status">
            {query.trim() && index ? t('count', { count: results.length }) : ''}
          </p>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

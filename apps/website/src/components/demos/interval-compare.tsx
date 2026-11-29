'use client'

import { formatRemaining } from 'input-cooldown'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

const START = 30

type Event = 'hide' | 'reload' | 'tab' | null

/**
 * Simulated side by side: a naive setInterval countdown and input-cooldown,
 * both started at 30s. The buttons replay what happens to each in real life.
 */
export function IntervalCompare() {
  const t = useTranslations('demo')
  // naive: a counter decremented by an interval
  const [naive, setNaive] = useState(START)
  // ours: an absolute end time, read against a (simulated) clock
  const [endsAt, setEndsAt] = useState(START)
  const [clock, setClock] = useState(0)
  const [secondTab, setSecondTab] = useState(false)
  const [event, setEvent] = useState<Event>(null)

  useEffect(() => {
    const id = setInterval(() => {
      setClock(c => c + 1)
      setNaive(n => Math.max(0, n - 1))
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const ours = Math.max(0, endsAt - clock)

  const actions: { key: Exclude<Event, null>; label: string; run: () => void }[] = [
    {
      key: 'hide',
      label: t('hideTab'),
      run: () => {
        // 20s go by; a throttled background interval only fires once
        setClock(c => c + 20)
        setNaive(n => Math.max(0, n - 1))
      },
    },
    { key: 'reload', label: t('reload'), run: () => setNaive(START) },
    { key: 'tab', label: t('secondTab'), run: () => setSecondTab(true) },
  ]

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Panel
          name="setInterval"
          tone="bad"
          seconds={naive}
          secondTab={secondTab ? null : undefined}
          tabLabel={t('inSecondTab')}
          readyLabel={t('resendCode')}
        />
        <Panel
          name="input-cooldown"
          tone="good"
          seconds={ours}
          secondTab={secondTab ? ours : undefined}
          tabLabel={t('inSecondTab')}
          readyLabel={t('resendCode')}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions.map(a => (
          <button
            key={a.key}
            type="button"
            className="btn h-8 rounded-full px-3 text-[13px]"
            onClick={() => {
              a.run()
              setEvent(a.key)
            }}
          >
            {a.label}
          </button>
        ))}
        <button
          type="button"
          className="text-button ml-1 text-[13px]"
          onClick={() => {
            setNaive(START)
            setEndsAt(clock + START)
            setSecondTab(false)
            setEvent(null)
          }}
        >
          {t('restart')}
        </button>
      </div>

      <p className="min-h-5 text-[13px] text-faint" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={event ?? 'none'}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="block"
          >
            {event === 'hide'
              ? t('noteHide')
              : event === 'reload'
                ? t('noteReload')
                : event === 'tab'
                  ? t('noteTab')
                  : t('simulated')}
          </motion.span>
        </AnimatePresence>
      </p>
    </div>
  )
}

/** `secondTab`: undefined = not open, null = open but knows nothing, number = in sync. */
function Panel({
  name,
  tone,
  seconds,
  secondTab,
  tabLabel,
  readyLabel,
}: {
  name: string
  tone: 'good' | 'bad'
  seconds: number
  secondTab: number | null | undefined
  tabLabel: string
  readyLabel: string
}) {
  return (
    <div className="dot-grid rounded-xl border border-line bg-subtle/40 p-5">
      <div className="flex items-center justify-between font-mono text-[12px]">
        <span className="text-muted">{name}</span>
        <span
          aria-hidden
          className={cn('size-1.5 rounded-full', tone === 'good' ? 'bg-ok' : 'bg-danger')}
        />
      </div>
      <motion.p
        key={seconds}
        initial={{ opacity: 0.4, y: -2 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springs.snappy}
        className="mt-5 font-mono text-[40px] leading-none font-medium tracking-tight text-fg tabular-nums"
      >
        {formatRemaining(seconds)}
      </motion.p>
      <div className="mt-5 h-5 text-[12.5px]">
        <AnimatePresence>
          {secondTab !== undefined && (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-faint"
            >
              <span className="rounded border border-line bg-bg px-1.5 font-mono text-[11px]">
                {tabLabel}
              </span>
              {secondTab === null ? (
                <span className="text-danger">{readyLabel}</span>
              ) : (
                <span className="font-mono text-fg tabular-nums">{formatRemaining(secondTab)}</span>
              )}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

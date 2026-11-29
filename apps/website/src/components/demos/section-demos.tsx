'use client'

import {
  Cooldown,
  createMemoryStorage,
  useCooldown,
  type CooldownApi,
} from 'input-cooldown'
import { Volume2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'

import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

import {
  Demo,
  fakeSend,
  Preview,
  StatusPill,
  TriggerLabel,
  useAnnouncerMessages,
  type ServerMode,
} from './shared'

/* ----------------------------------------------------------- Duration */

export type DurationVariant = 'fixed' | 'backoff'

export function DurationDemo({ code }: { code: Record<DurationVariant, string> }) {
  const t = useTranslations('demo')
  const [variant, setVariant] = useState<DurationVariant>('backoff')
  const storage = useMemo(() => createMemoryStorage(), [variant])
  const cd = useCooldown({
    storageKey: 'duration',
    storage,
    duration: variant === 'fixed' ? 5 : [3, 6, 12],
    onResend: () => fakeSend(),
  })
  return (
    <Demo
      label={t('durationLabel')}
      options={[
        { value: 'fixed', label: t('fixed') },
        { value: 'backoff', label: t('backoff') },
      ]}
      value={variant}
      onChange={setVariant}
      code={code}
    >
      <Cooldown.Root cooldown={cd}>
        <Cooldown.Trigger className="btn">
          {c => <TriggerLabel cd={c} />}
        </Cooldown.Trigger>
      </Cooldown.Root>
      <span className="font-mono text-[12px] text-faint">{t('attempt', { count: cd.attempt })}</span>
    </Demo>
  )
}

/* ------------------------------------------------------------- Server */

export function ServerDemo({ code }: { code: Record<ServerMode, string> }) {
  const t = useTranslations('demo')
  const [mode, setMode] = useState<ServerMode>('429')
  const storage = useMemo(() => createMemoryStorage(), [])
  const cd = useCooldown({
    storageKey: 'server',
    storage,
    duration: 5,
    onResend: async () => {
      const res = await fakeSend(mode, 12)
      return res
    },
  })
  return (
    <Demo
      label={t('serverLabel')}
      options={[
        { value: 'ok', label: '200 OK' },
        { value: '429', label: '429 Retry-After: 12' },
        { value: 'error', label: t('networkError') },
      ]}
      value={mode}
      onChange={setMode}
      code={code}
    >
      <Cooldown.Root cooldown={cd}>
        <Cooldown.Trigger className="btn">
          {c => <TriggerLabel cd={c} />}
        </Cooldown.Trigger>
      </Cooldown.Root>
      <StatusPill status={cd.status} />
      <button type="button" className="text-button" onClick={cd.reset}>
        {t('reset')}
      </button>
    </Demo>
  )
}

/* ------------------------------------------------------------- Styles */

export type StyleVariant = 'link' | 'button' | 'ring'

export function StylingDemo({ code }: { code: Record<StyleVariant, string> }) {
  const t = useTranslations('demo')
  const [variant, setVariant] = useState<StyleVariant>('ring')
  const storage = useMemo(() => createMemoryStorage(), [])
  const cd = useCooldown({
    storageKey: 'styling',
    storage,
    duration: 8,
    onResend: () => fakeSend(),
  })
  return (
    <Demo
      label={t('styleLabel')}
      options={[
        { value: 'link', label: t('link') },
        { value: 'button', label: t('button') },
        { value: 'ring', label: t('ring') },
      ]}
      value={variant}
      onChange={setVariant}
      code={code}
    >
      <Cooldown.Root cooldown={cd}>
        {variant === 'link' && (
          <Cooldown.Trigger className="link-trigger">
            {c => <TriggerLabel cd={c} />}
          </Cooldown.Trigger>
        )}
        {variant === 'button' && (
          <Cooldown.Trigger className="btn btn-solid">
            {c => <TriggerLabel cd={c} />}
          </Cooldown.Trigger>
        )}
        {variant === 'ring' && (
          <Cooldown.Trigger className="btn ring-trigger">
            {c => (
              <>
                <ProgressRing cd={c} />
                {c.status === 'counting' ? (
                  <Cooldown.Value format={s => `${s}s`} />
                ) : c.status === 'loading' ? (
                  t('sending')
                ) : (
                  t('resend')
                )}
              </>
            )}
          </Cooldown.Trigger>
        )}
      </Cooldown.Root>
    </Demo>
  )
}

/** Smooth progress from `startedAt`/`endsAt`, independent of the 1s ticks. */
function ProgressRing({ cd }: { cd: CooldownApi }) {
  const [progress, setProgress] = useState(1)
  useEffect(() => {
    if (cd.status !== 'counting' || cd.endsAt == null || cd.startedAt == null) {
      setProgress(1)
      return
    }
    const { startedAt, endsAt } = cd
    let raf = 0
    const loop = () => {
      const p = (Date.now() - startedAt) / (endsAt - startedAt)
      setProgress(Math.min(1, Math.max(0, p)))
      if (p < 1) raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [cd.status, cd.startedAt, cd.endsAt])

  const r = 7
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden className="ring">
      <circle cx="9" cy="9" r={r} className="ring-track" />
      <circle
        cx="9"
        cy="9"
        r={r}
        className="ring-fill"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - progress)}
      />
    </svg>
  )
}

/* --------------------------------------------------------------- Sync */

export function SyncDemo() {
  const t = useTranslations('demo')
  return (
    <div className="grid gap-3">
      <Preview className="gap-3">
        <SyncButton label={t('loginForm')} />
        <SyncButton label={t('settingsPage')} />
      </Preview>
      <p className="text-[13px] text-faint [&_code]:font-mono [&_code]:text-muted">
        {t.rich('syncNote', { code: chunks => <code>{chunks}</code> })}
      </p>
    </div>
  )
}

function SyncButton({ label }: { label: string }) {
  const cd = useCooldown({
    storageKey: 'site:sync',
    duration: 10,
    expiresAfter: 30,
    onResend: () => fakeSend(),
  })
  return (
    <div className="grid min-w-44 justify-items-center gap-2.5 rounded-xl border border-line bg-bg p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <span className="font-mono text-[12px] text-faint">{label}</span>
      <Cooldown.Root cooldown={cd}>
        <Cooldown.Trigger className="btn">
          {c => <TriggerLabel cd={c} />}
        </Cooldown.Trigger>
      </Cooldown.Root>
    </div>
  )
}

/* --------------------------------------------------------- Accessible */

type Heard = { id: number; text: string }

/** Shows what the Announcer says, and the attributes on the button right now. */
export function AccessibleDemo() {
  const t = useTranslations('demo')
  const messages = useAnnouncerMessages()
  const storage = useMemo(() => createMemoryStorage(), [])
  const cd = useCooldown({
    storageKey: 'a11y',
    storage,
    duration: 4,
    onResend: () => fakeSend(),
  })
  const [heard, setHeard] = useState<Heard[]>([])

  // Same rule as <Cooldown.Announcer>: speak on status changes only
  const lastStatus = useRef(cd.status)
  const latest = useRef(cd)
  latest.current = cd
  useEffect(() => {
    const prev = lastStatus.current
    lastStatus.current = cd.status
    if (prev === cd.status || prev === 'hydrating') return
    const m = messages?.[cd.status]
    const text = typeof m === 'function' ? m(latest.current) : m
    if (text) setHeard(h => [{ id: Date.now(), text }, ...h].slice(0, 3))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cd.status])

  const attrs = [
    ['aria-disabled', cd.canResend ? null : 'true'],
    ['aria-busy', cd.status === 'loading' ? 'true' : null],
    ['data-state', cd.status],
  ] as const

  return (
    <div className="grid gap-3">
      <Preview className="flex-col gap-5">
        <Cooldown.Root cooldown={cd}>
          <Cooldown.Trigger className="btn">
            {c => <TriggerLabel cd={c} />}
          </Cooldown.Trigger>
          <Cooldown.Announcer messages={messages} />
        </Cooldown.Root>
        <div className="flex flex-wrap justify-center gap-1.5 font-mono text-[11.5px]">
          {attrs.map(([name, value]) => (
            <span
              key={name}
              className={cn(
                'rounded-md border border-line bg-bg px-1.5 py-0.5 transition-opacity',
                value ? 'text-muted' : 'text-faint line-through opacity-60',
              )}
            >
              {name}
              {value && <span className="text-fg">="{value}"</span>}
            </span>
          ))}
        </div>
      </Preview>
      <div className="rounded-xl border border-line p-4">
        <p className="mb-3 flex items-center gap-2 text-[12px] font-medium text-faint">
          <Volume2 className="size-3.5" aria-hidden />
          {t('a11yHeard')}
        </p>
        <ul className="grid min-h-[84px] content-start gap-1.5 text-[13.5px]" aria-hidden>
          <AnimatePresence initial={false}>
            {heard.length === 0 && (
              <motion.li key="empty" exit={{ opacity: 0 }} className="text-faint">
                {t('a11yEmpty')}
              </motion.li>
            )}
            {heard.map((h, i) => (
              <motion.li
                key={h.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: i === 0 ? 1 : 0.45, y: 0 }}
                transition={springs.snappy}
                className="text-fg"
              >
                “{h.text}”
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </div>
  )
}

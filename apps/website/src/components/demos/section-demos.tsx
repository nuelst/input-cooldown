'use client'

import {
  Cooldown,
  createMemoryStorage,
  useCooldown,
  type CooldownApi,
} from 'input-cooldown'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useState } from 'react'

import { Demo, fakeSend, StatusPill, TriggerLabel, type ServerMode } from './shared'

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
      <span className="demo-meta">{t('attempt', { count: cd.attempt })}</span>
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
    <div className="demo">
      <div className="demo-preview sync">
        <SyncButton label={t('loginForm')} />
        <SyncButton label={t('settingsPage')} />
      </div>
      <p className="demo-note">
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
    <div className="sync-card">
      <span className="demo-meta">{label}</span>
      <Cooldown.Root cooldown={cd}>
        <Cooldown.Trigger className="btn">
          {c => <TriggerLabel cd={c} />}
        </Cooldown.Trigger>
      </Cooldown.Root>
    </div>
  )
}


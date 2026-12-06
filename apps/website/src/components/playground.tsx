'use client'

import { Cooldown, useCooldown, type CooldownApi } from 'input-cooldown'
import { useTranslations } from 'next-intl'
import { useId, useMemo, useState, type ReactNode } from 'react'

import { CopyButton } from '@/components/copy-button'
import { LiveAttributes } from '@/components/demos/hero-demo'
import { fakeSend, Preview, StatusPill, TriggerLabel, useAnnouncerMessages, type ServerMode } from '@/components/demos/shared'
import { Segmented } from '@/components/segmented'

interface Options {
  mode: 'fixed' | 'backoff'
  seconds: number
  steps: string
  maxAttempts: string
  autoStart: boolean
  expiresAfter: number
  server: ServerMode
  retryAfter: number
  announce: boolean
}

const DEFAULTS: Options = {
  mode: 'backoff',
  seconds: 30,
  steps: '10, 20, 40',
  maxAttempts: '4',
  autoStart: false,
  expiresAfter: 900,
  server: 'ok',
  retryAfter: 20,
  announce: true,
}

const parseSteps = (s: string) =>
  s
    .split(/[,\s]+/)
    .map(Number)
    .filter(n => Number.isFinite(n) && n > 0)

function duration(o: Options): number | number[] {
  if (o.mode === 'fixed') return o.seconds
  const steps = parseSteps(o.steps)
  return steps.length ? steps : 30
}

const maxAttemptsOf = (o: Options) => {
  const n = Number(o.maxAttempts)
  return o.maxAttempts.trim() && Number.isInteger(n) && n > 0 ? n : undefined
}

/** The JSX for these options, with only what differs from the defaults. */
function generate(o: Options) {
  const d = duration(o)
  const max = maxAttemptsOf(o)
  const props = [
    'storageKey={`otp:${email}`}',
    Array.isArray(d) ? `duration={[${d.join(', ')}]}` : d !== 30 && `duration={${d}}`,
    max && `maxAttempts={${max}}`,
    o.autoStart && 'autoStart',
    o.expiresAfter !== 900 && `expiresAfter={${o.expiresAfter}}`,
    `onResend={async () => {
    const res = await fetch('/api/otp/resend', { method: 'POST' })
    if (res.status === 429) return { retryAfter: Number(res.headers.get('Retry-After')) }
    if (!res.ok) throw new Error('Could not send the code')
  }}`,
  ].filter(Boolean)
  return `import { Cooldown } from 'input-cooldown'

<Cooldown.Root
${props.map(p => `  ${p}`).join('\n')}
>
  <Cooldown.Trigger>
    {cd => (cd.status === 'counting' ? <>Resend in <Cooldown.Value /></> : 'Resend code')}
  </Cooldown.Trigger>${o.announce ? '\n  <Cooldown.Announcer />' : ''}
</Cooldown.Root>`
}

/** A short, stable key per set of options, so a change starts a fresh cooldown. */
function hash(s: string) {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export function Playground() {
  const t = useTranslations('playground')
  const [o, setO] = useState<Options>(DEFAULTS)
  const set = <K extends keyof Options>(key: K, value: Options[K]) => setO(prev => ({ ...prev, [key]: value }))
  const code = useMemo(() => generate(o), [o])
  // The simulated server answer doesn't change the cooldown's identity
  const identity = useMemo(() => {
    const { server: _s, retryAfter: _r, announce: _a, ...rest } = o
    return hash(JSON.stringify({ ...rest, duration: duration(o), maxAttempts: maxAttemptsOf(o) }))
  }, [o])

  return (
    <div className="grid gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
      <form className="grid content-start gap-6" onSubmit={e => e.preventDefault()} aria-label={t('options')}>
        <Field label="duration" hint={t('durationHint')}>
          <Segmented
            label="duration"
            options={[
              { value: 'fixed', label: t('fixed') },
              { value: 'backoff', label: t('backoff') },
            ]}
            value={o.mode}
            onChange={v => set('mode', v)}
          />
          {o.mode === 'fixed' ? (
            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                min={3}
                max={120}
                value={o.seconds}
                onChange={e => set('seconds', Number(e.target.value))}
                aria-label={t('seconds')}
                className="flex-1 accent-current"
              />
              <span className="w-12 text-right font-mono text-[13px] tabular-nums text-fg">{o.seconds}s</span>
            </div>
          ) : (
            <TextInput value={o.steps} onChange={v => set('steps', v)} label={t('steps')} placeholder="30, 60, 120" />
          )}
        </Field>

        <Field label="maxAttempts" hint={t('maxAttemptsHint')}>
          <TextInput value={o.maxAttempts} onChange={v => set('maxAttempts', v)} label="maxAttempts" inputMode="numeric" placeholder="—" />
        </Field>

        <Field label="expiresAfter" hint={t('expiresAfterHint')}>
          <TextInput
            value={String(o.expiresAfter)}
            onChange={v => set('expiresAfter', Math.max(0, Number(v) || 0))}
            label="expiresAfter"
            inputMode="numeric"
          />
        </Field>

        <div className="grid gap-3">
          <Check checked={o.autoStart} onChange={v => set('autoStart', v)} label="autoStart" hint={t('autoStartHint')} />
          <Check checked={o.announce} onChange={v => set('announce', v)} label="<Cooldown.Announcer />" hint={t('announceHint')} />
        </div>

        <Field label={t('server')} hint={t('serverHint')}>
          <Segmented
            label={t('server')}
            options={[
              { value: 'ok', label: t('serverOk') },
              { value: '429', label: '429' },
              { value: 'error', label: t('serverError') },
            ]}
            value={o.server}
            onChange={v => set('server', v)}
          />
          {o.server === '429' && (
            <TextInput
              value={String(o.retryAfter)}
              onChange={v => set('retryAfter', Math.max(1, Number(v) || 1))}
              label="Retry-After"
              inputMode="numeric"
            />
          )}
        </Field>

        <button type="button" className="text-button justify-self-start" onClick={() => setO(DEFAULTS)}>
          {t('resetOptions')}
        </button>
      </form>

      <div className="grid min-w-0 content-start gap-4">
        <PreviewPanel key={identity} storageKey={`site:playground:${identity}`} o={o} />
        <figure className="code !my-0">
          <figcaption className="code-title">{t('code')}</figcaption>
          <div className="code-body">
            <pre className="text-fg">
              <code>{code}</code>
            </pre>
            <CopyButton value={code} />
          </div>
        </figure>
      </div>
    </div>
  )
}

function PreviewPanel({ storageKey, o }: { storageKey: string; o: Options }) {
  const t = useTranslations('playground')
  const messages = useAnnouncerMessages()
  const cd: CooldownApi = useCooldown({
    storageKey,
    duration: duration(o),
    maxAttempts: maxAttemptsOf(o),
    autoStart: o.autoStart,
    expiresAfter: o.expiresAfter,
    onResend: () => fakeSend(o.server, o.retryAfter),
  })
  return (
    <div className="grid gap-3">
      <Preview className="min-h-44 flex-col">
        <Cooldown.Root cooldown={cd}>
          <Cooldown.Trigger className="link-trigger text-[15px]">{c => <TriggerLabel cd={c} long />}</Cooldown.Trigger>
          {o.announce && <Cooldown.Announcer messages={messages} />}
        </Cooldown.Root>
        <div className="flex items-center gap-3 text-[12.5px] text-faint">
          <StatusPill status={cd.status} />
          <span className="tabular-nums">
            {t('attempt', { attempt: cd.attempt, max: maxAttemptsOf(o) ?? '∞' })}
          </span>
          <button type="button" className="text-button" onClick={cd.reset}>
            {t('reset')}
          </button>
        </div>
      </Preview>
      <div className="rounded-xl border border-line px-4 py-3">
        <LiveAttributes cd={cd} />
      </div>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 font-mono text-[13px] text-fg">{label}</legend>
      {children}
      <p className="text-[12.5px] leading-relaxed text-faint">{hint}</p>
    </fieldset>
  )
}

function TextInput({
  value,
  onChange,
  label,
  placeholder,
  inputMode,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  placeholder?: string
  inputMode?: 'numeric'
}) {
  return (
    <input
      value={value}
      onChange={e => onChange(e.target.value)}
      aria-label={label}
      placeholder={placeholder}
      inputMode={inputMode}
      className="h-9 rounded-xl border border-line bg-bg px-3 font-mono text-[13px] text-fg outline-none placeholder:text-faint focus-visible:border-line-strong"
    />
  )
}

function Check({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  const id = useId()
  return (
    <div className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1">
      <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-0.5 size-4 accent-current" aria-describedby={`${id}-hint`} />
      <label htmlFor={id} className="font-mono text-[13px] text-fg">{label}</label>
      <p id={`${id}-hint`} className="col-start-2 text-[12.5px] leading-relaxed text-faint">{hint}</p>
    </div>
  )
}

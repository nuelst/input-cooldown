'use client'

import { Cooldown, formatRemaining, useCooldown, type CooldownApi } from 'input-cooldown'
import { OTPInput, type SlotProps } from 'input-otp'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { PixelWordmark } from '@/components/pixel-wordmark'
import { Reveal } from '@/components/reveal'

import { fakeSend, StatusPill, TriggerLabel, useAnnouncerMessages } from './shared'

/** One cooldown, shared by the hero demo and the wordmark below it. */
export function useHeroCooldown() {
  return useCooldown({
    storageKey: 'site:hero',
    duration: [15, 30, 60],
    maxAttempts: 5,
    autoStart: true,
    expiresAfter: 120,
    onResend: () => fakeSend('ok'),
  })
}

export function Hero({ intro }: { intro: ReactNode }) {
  const t = useTranslations('landing')
  const cooldown = useHeroCooldown()
  return (
    <>
      <section className="relative grid items-center gap-12 overflow-hidden px-5 pt-16 pb-14 sm:px-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:pt-24 lg:pb-20">
        <div
          aria-hidden
          className="dot-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_65%)]"
        />
        <div className="relative">{intro}</div>
        <Reveal delay={0.1} className="relative">
          <HeroDemo cooldown={cooldown} />
        </Reveal>
      </section>
      <section className="border-t border-line px-5 pt-10 pb-8 sm:px-10">
        <PixelWordmark cd={cooldown} label={t('wordmarkLabel')} />
        <p className="mt-6 font-mono text-[12px] text-faint">{t('wordmarkHint')}</p>
      </section>
    </>
  )
}

function HeroDemo({ cooldown }: { cooldown: CooldownApi }) {
  const t = useTranslations('demo')
  const tl = useTranslations('landing')
  const messages = useAnnouncerMessages()
  const [otp, setOtp] = useState('')

  return (
    <div className="mx-auto w-full max-w-[440px] rounded-2xl border border-line bg-bg p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.12)] sm:p-7">
      <p className="text-[13.5px] text-muted">{t('heroLabel', { email: 'you@example.com' })}</p>
      <OTPInput
        maxLength={6}
        value={otp}
        onChange={setOtp}
        aria-label={t('otpLabel')}
        containerClassName="mt-4 flex"
        render={({ slots }) => (
          <div className="flex items-center gap-1.5">
            {slots.slice(0, 3).map((s, i) => (
              <Slot key={i} {...s} />
            ))}
            <span className="mx-1 h-0.5 w-2.5 rounded-full bg-line-strong" aria-hidden />
            {slots.slice(3).map((s, i) => (
              <Slot key={i} {...s} />
            ))}
          </div>
        )}
      />
      <div className="mt-5 flex min-h-6 flex-wrap items-center justify-between gap-3">
        <Cooldown.Root cooldown={cooldown}>
          <Cooldown.Trigger className="link-trigger">
            {cd => <TriggerLabel cd={cd} long />}
          </Cooldown.Trigger>
          <Cooldown.Announcer messages={messages} />
        </Cooldown.Root>
        <StatusPill status={cooldown.status} />
      </div>

      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 border-t border-dashed border-line pt-5 font-mono text-[12px]">
        <dt className="col-span-2 mb-1 text-faint">{tl('liveTitle')}</dt>
        <dt className="text-faint">status</dt>
        <dd className="text-fg">{cooldown.status}</dd>
        <dt className="text-faint">remaining</dt>
        <dd className="text-fg tabular-nums">
          {cooldown.status === 'counting' ? formatRemaining(cooldown.remaining) : '—'}
        </dd>
        <dt className="text-faint">attempt</dt>
        <dd className="text-fg tabular-nums">
          {cooldown.attempt} / {(cooldown.attemptsLeft ?? 0) + cooldown.attempt}
        </dd>
      </dl>

      <p className="mt-5 text-[12.5px] leading-relaxed text-faint">
        {t('hint')}{' '}
        <button type="button" className="text-button" onClick={cooldown.reset}>
          {t('reset')}
        </button>
      </p>
    </div>
  )
}

function Slot({ char, isActive, hasFakeCaret }: SlotProps) {
  return (
    <div className="slot" data-active={isActive || undefined}>
      {char}
      {hasFakeCaret && <span className="caret" />}
    </div>
  )
}

/** The same cooldown again at the end of the page: both stay in sync through `storageKey`. */
export function CtaWordmark() {
  const t = useTranslations('landing')
  const cooldown = useHeroCooldown()
  return <PixelWordmark cd={cooldown} label={t('wordmarkLabel')} />
}

'use client'

import { Cooldown, useCooldown, type CooldownApi } from 'input-cooldown'
import { motion } from 'motion/react'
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
      <section className="px-5 pt-4 pb-8 sm:px-10">
        <PixelWordmark cd={cooldown} label={t('wordmarkLabel')} />
        <p className="mt-6 text-center text-[13px] text-faint">{t('wordmarkHint')}</p>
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

      <div className="mt-6 border-t border-dashed border-line pt-5">
        <p className="text-[12px] text-faint">{tl('liveTitle')}</p>
        <LiveAttributes cd={cooldown} />
      </div>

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


/** The attributes <Cooldown.Trigger> puts on the button, live. */
export function LiveAttributes({ cd }: { cd: CooldownApi }) {
  const attrs: [string, string | undefined][] = [
    ['data-state', cd.status],
    ['data-remaining', cd.status === 'counting' ? String(cd.remaining) : undefined],
    ['aria-disabled', cd.canResend ? undefined : 'true'],
    ['aria-busy', cd.status === 'loading' ? 'true' : undefined],
  ]
  return (
    <pre className="mt-2 overflow-x-auto font-mono text-[12px] leading-6 text-faint">
      <span>{'<button'}</span>
      {attrs.map(([name, value]) => (
        <span key={name} className="block pl-4">
          {value === undefined ? (
            <span className="line-through opacity-40">{name}</span>
          ) : (
            <>
              <span className="text-muted">{name}</span>=
              <motion.span
                key={value}
                initial={{ opacity: 0.3 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
                className="text-fg"
              >
                &quot;{value}&quot;
              </motion.span>
            </>
          )}
        </span>
      ))}
      <span>{'>'}</span>
    </pre>
  )
}

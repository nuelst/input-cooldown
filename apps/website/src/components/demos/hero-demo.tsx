'use client'

import { Cooldown, useCooldown } from 'input-cooldown'
import { OTPInput, type SlotProps } from 'input-otp'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { fakeSend, StatusPill, TriggerLabel, useAnnouncerMessages } from './shared'

export function HeroDemo() {
  const t = useTranslations('demo')
  const messages = useAnnouncerMessages()
  const [otp, setOtp] = useState('')
  const cooldown = useCooldown({
    storageKey: 'site:hero',
    duration: [15, 30, 60],
    maxAttempts: 4,
    autoStart: true,
    expiresAfter: 120,
    onResend: () => fakeSend('ok'),
  })

  return (
    <div className="hero-demo">
      <p className="hero-demo-label">{t('heroLabel', { email: 'you@example.com' })}</p>
      <OTPInput
        maxLength={6}
        value={otp}
        onChange={setOtp}
        aria-label={t('otpLabel')}
        containerClassName="otp"
        render={({ slots }) => (
          <div className="slots">
            {slots.slice(0, 3).map((s, i) => (
              <Slot key={i} {...s} />
            ))}
            <span className="slot-sep" aria-hidden />
            {slots.slice(3).map((s, i) => (
              <Slot key={i} {...s} />
            ))}
          </div>
        )}
      />
      <div className="hero-demo-row">
        <Cooldown.Root cooldown={cooldown}>
          <Cooldown.Trigger className="link-trigger">
            {cd => <TriggerLabel cd={cd} long />}
          </Cooldown.Trigger>
          <Cooldown.Announcer messages={messages} />
        </Cooldown.Root>
        <StatusPill status={cooldown.status} />
      </div>
      <p className="hero-demo-hint">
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

'use client'

import { Cooldown, useCooldown } from 'input-cooldown'
import { OTPInput, type SlotProps } from 'input-otp'
import { useState } from 'react'

import { fakeSend, StatusPill } from './shared'

export function HeroDemo() {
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
      <p className="hero-demo-label">Enter the code sent to you@example.com</p>
      <OTPInput
        maxLength={6}
        value={otp}
        onChange={setOtp}
        aria-label="One-time code"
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
            {cd => {
              switch (cd.status) {
                case 'hydrating':
                  return <span className="skeleton">Resend code</span>
                case 'loading':
                  return 'Sending…'
                case 'counting':
                  return (
                    <>
                      Resend code in <Cooldown.Value />
                    </>
                  )
                case 'exhausted':
                  return 'No attempts left'
                default:
                  return 'Resend code'
              }
            }}
          </Cooldown.Trigger>
          <Cooldown.Announcer />
        </Cooldown.Root>
        <StatusPill status={cooldown.status} />
      </div>
      <p className="hero-demo-hint">
        Reload the page or open it in another tab. The countdown keeps going.{' '}
        <button type="button" className="text-button" onClick={cooldown.reset}>
          Reset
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

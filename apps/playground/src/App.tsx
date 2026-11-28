import { Cooldown, useCooldown } from 'input-cooldown'
import { OTPInput, type SlotProps } from 'input-otp'
import { useState } from 'react'

import { RateLimitError, resetServer, sendCode } from './fake-server'

export function App() {
  const [otp, setOtp] = useState('')
  const [lastCode, setLastCode] = useState<string | null>(null)
  const [fail, setFail] = useState(false)
  const [rateLimit429, setRateLimit429] = useState(false)

  const cooldown = useCooldown({
    storageKey: 'otp:demo@example.com',
    duration: [10, 20, 40],
    maxAttempts: 5,
    autoStart: true, // a code was "sent" when this page opened
    onResend: async () => {
      try {
        const res = await sendCode({ fail, serverCooldown: rateLimit429 ? 60 : 0 })
        setLastCode(res.code)
      } catch (e) {
        // The server's word wins: start the cooldown it asked for.
        if (e instanceof RateLimitError) return { retryAfter: e.retryAfter }
        throw e
      }
    },
  })

  return (
    <main>
      <h1>input-cooldown</h1>
      <p className="muted">
        Reload the page, open a second tab, or switch tabs for a while: the
        countdown stays correct.
      </p>

      <section className="card">
        <label htmlFor="otp">Enter the code we sent to demo@example.com</label>
        <OTPInput
          id="otp"
          maxLength={6}
          value={otp}
          onChange={setOtp}
          containerClassName="otp"
          render={({ slots }) => (
            <div className="slots">
              {slots.map((slot, i) => (
                <Slot key={i} {...slot} />
              ))}
            </div>
          )}
        />
        {lastCode && <p className="muted">Fake code: {lastCode}</p>}

        <Cooldown.Root cooldown={cooldown}>
          <Cooldown.Trigger className="resend">
            {cd => {
              switch (cd.status) {
                case 'hydrating':
                  return '…'
                case 'loading':
                  return 'Sending…'
                case 'counting':
                  return (
                    <>
                      Resend in <Cooldown.Value />
                    </>
                  )
                case 'error':
                  return 'Failed. Try again'
                case 'exhausted':
                  return 'No attempts left'
                default:
                  return 'Resend code'
              }
            }}
          </Cooldown.Trigger>
          <Cooldown.Announcer />
        </Cooldown.Root>
      </section>

      <section className="card debug">
        <h2>Debug</h2>
        <pre>
          {JSON.stringify(
            {
              status: cooldown.status,
              remaining: cooldown.remaining,
              attempt: cooldown.attempt,
              attemptsLeft: cooldown.attemptsLeft,
              endsAt: cooldown.endsAt && new Date(cooldown.endsAt).toLocaleTimeString(),
            },
            null,
            2,
          )}
        </pre>
        <label>
          <input type="checkbox" checked={fail} onChange={e => setFail(e.target.checked)} />{' '}
          Next send fails (network error)
        </label>
        <label>
          <input
            type="checkbox"
            checked={rateLimit429}
            onChange={e => setRateLimit429(e.target.checked)}
          />{' '}
          Server enforces 60s (next send after this one → 429 Retry-After)
        </label>
        <div className="row">
          <button onClick={() => cooldown.start({ retryAfter: 90, countAttempt: false })}>
            Simulate 429 (90s)
          </button>
          <button
            onClick={() => {
              cooldown.reset()
              resetServer()
            }}
          >
            Reset
          </button>
        </div>
      </section>
    </main>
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

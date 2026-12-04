'use client'

import * as React from 'react'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import type { ResendResult } from 'input-cooldown'

import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui/input-otp'
import { ResendButton } from '@/components/ui/resend-button'

export interface OtpVerificationProps {
  /** Who the code was sent to. Also scopes the cooldown. */
  email: string
  /** Check the code. Return false (or throw) when it's wrong. */
  onVerify: (code: string) => boolean | void | Promise<boolean | void>
  /**
   * Send a new code. Return `{ retryAfter }` when your API answers 429:
   *
   *   if (res.status === 429) return { retryAfter: Number(res.headers.get('Retry-After')) }
   */
  onResend: () => ResendResult | Promise<ResendResult>
  /** Seconds between resends, or a backoff list. Default: [30, 60, 120]. */
  duration?: number | number[]
  /** Default: 5. */
  maxAttempts?: number
}

/**
 * A 6-digit code input with a resend button below it. The first code was
 * just sent, so the cooldown starts on its own, and survives reloads.
 */
export function OtpVerification({
  email,
  onVerify,
  onResend,
  duration = [30, 60, 120],
  maxAttempts = 5,
}: OtpVerificationProps) {
  const [code, setCode] = React.useState('')
  const [state, setState] = React.useState<'idle' | 'verifying' | 'invalid'>('idle')

  async function verify(value: string) {
    if (state === 'verifying') return
    setState('verifying')
    try {
      const ok = await onVerify(value)
      setState(ok === false ? 'invalid' : 'idle')
    } catch {
      setState('invalid')
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-sm text-muted-foreground">
        Enter the code we sent to <span className="font-medium text-foreground">{email}</span>
      </p>
      <InputOTP
        maxLength={6}
        pattern={REGEXP_ONLY_DIGITS}
        value={code}
        onChange={value => {
          setCode(value)
          if (state === 'invalid') setState('idle')
        }}
        onComplete={verify}
        // Not disabled while verifying: that would drop focus, and the user
        // couldn't fix a wrong code without clicking back in.
        aria-busy={state === 'verifying' || undefined}
        aria-invalid={state === 'invalid' || undefined}
      >
        <InputOTPGroup>
          <InputOTPSlot index={0} aria-invalid={state === 'invalid' || undefined} />
          <InputOTPSlot index={1} aria-invalid={state === 'invalid' || undefined} />
          <InputOTPSlot index={2} aria-invalid={state === 'invalid' || undefined} />
        </InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>
          <InputOTPSlot index={3} aria-invalid={state === 'invalid' || undefined} />
          <InputOTPSlot index={4} aria-invalid={state === 'invalid' || undefined} />
          <InputOTPSlot index={5} aria-invalid={state === 'invalid' || undefined} />
        </InputOTPGroup>
      </InputOTP>
      {state === 'invalid' && (
        <p role="alert" className="text-sm text-destructive">
          That code isn't right. Check it and try again.
        </p>
      )}
      <ResendButton
        storageKey={`otp:${email}`}
        duration={duration}
        maxAttempts={maxAttempts}
        autoStart
        onResend={onResend}
        variant="link"
        size="sm"
      />
    </div>
  )
}

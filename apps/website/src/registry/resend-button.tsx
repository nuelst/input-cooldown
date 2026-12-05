'use client'

import * as React from 'react'
import {
  Cooldown,
  formatRemaining,
  useCooldown,
  type CooldownApi,
  type UseCooldownOptions,
} from 'input-cooldown'
import { cn } from 'cn'

import { Button } from '@/components/ui/button'

export interface ResendButtonLabels {
  idle?: React.ReactNode
  /** Receives the time left, already formatted as `m:ss`. */
  counting?: (time: React.ReactNode) => React.ReactNode
  loading?: React.ReactNode
  error?: React.ReactNode
  exhausted?: React.ReactNode
}

const DEFAULT_LABELS: Required<ResendButtonLabels> = {
  idle: 'Resend code',
  counting: time => <>Resend in {time}</>,
  loading: 'Sending…',
  error: 'Try again',
  exhausted: 'No attempts left',
}

export type ResendButtonProps = UseCooldownOptions &
  Pick<React.ComponentProps<typeof Button>, 'variant' | 'size' | 'className'> & {
    labels?: ResendButtonLabels
    /** Speak status changes to screen readers. Default: true. */
    announce?: boolean
  }

function label(cd: CooldownApi, labels: Required<ResendButtonLabels>) {
  switch (cd.status) {
    case 'counting':
      return labels.counting(<span className="tabular-nums">{formatRemaining(cd.remaining)}</span>)
    case 'loading':
      return labels.loading
    case 'error':
      return labels.error
    case 'exhausted':
      return labels.exhausted
    default:
      return labels.idle
  }
}

/**
 * A resend button with a persisted, drift-free cooldown, built on
 * input-cooldown and your shadcn/ui Button (Radix or Base UI).
 *
 * It wires the Button with `useCooldown` directly (no Slot), so it works with
 * every Button style, including the Base UI one.
 */
export function ResendButton({
  variant = 'outline',
  size,
  className,
  labels,
  announce = true,
  ...options
}: ResendButtonProps) {
  const merged = { ...DEFAULT_LABELS, ...labels }
  const cd = useCooldown(options)
  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        // aria-disabled, not disabled: it stays focusable and readable
        aria-disabled={!cd.canResend || undefined}
        aria-busy={cd.status === 'loading' || undefined}
        data-state={cd.status}
        data-remaining={cd.status === 'counting' ? cd.remaining : undefined}
        onClick={() => {
          if (cd.canResend) void cd.trigger()
        }}
        className={cn(
          'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
          cd.status === 'hydrating' && 'invisible',
          className,
        )}
      >
        {label(cd, merged)}
      </Button>
      {announce && (
        <Cooldown.Root cooldown={cd}>
          <Cooldown.Announcer />
        </Cooldown.Root>
      )}
    </>
  )
}

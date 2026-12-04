import * as React from 'react'

import { initialProgress, watchProgress, type ProgressSource } from './core'
import { CooldownContext } from './context'

export type CooldownProgressSource = ProgressSource

/**
 * How much of the cooldown has elapsed, from 0 to 1, updated on every
 * animation frame while counting (the snapshot itself only changes once a
 * second). Returns 1 whenever the cooldown isn't counting, including during
 * SSR and hydration.
 *
 * Pass a cooldown from `useCooldown`, or call it inside `<Cooldown.Root>`.
 */
export function useCooldownProgress(cooldown?: CooldownProgressSource): number {
  const ctx = React.useContext(CooldownContext)
  const cd = cooldown ?? ctx
  if (!cd) {
    throw new Error(
      'input-cooldown: useCooldownProgress() needs a cooldown, or a <Cooldown.Root> around it.',
    )
  }
  const { status, remaining, startedAt, endsAt } = cd
  const counting = status === 'counting' && startedAt != null && endsAt != null

  // First value from the snapshot only (no Date.now()), so the server HTML
  // and the hydration render agree. The frame loop refines it right after.
  const [progress, setProgress] = React.useState(() =>
    initialProgress({ status, remaining, startedAt, endsAt }),
  )

  React.useEffect(() => {
    if (!counting) return
    return watchProgress({ startedAt, endsAt }, setProgress)
  }, [counting, startedAt, endsAt])

  return counting ? progress : 1
}

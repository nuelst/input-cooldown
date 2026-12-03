import * as React from 'react'

import { progressAt } from './core'
import { CooldownContext } from './context'
import type { CooldownApi } from './use-cooldown'

export type CooldownProgressSource = Pick<CooldownApi, 'status' | 'remaining' | 'startedAt' | 'endsAt'>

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
    counting ? Math.min(1, Math.max(0, 1 - (remaining * 1000) / (endsAt - startedAt))) : 1,
  )

  React.useEffect(() => {
    if (!counting) return
    const state = { startedAt, endsAt }
    let frame = 0
    const loop = () => {
      const p = progressAt(state, Date.now())
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(frame)
  }, [counting, startedAt, endsAt])

  return counting ? progress : 1
}

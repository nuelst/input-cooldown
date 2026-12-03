import type { CooldownSnapshot, CooldownStatus } from './types'

/** What to say per status. A function gets the snapshot; null stays silent. */
export type AnnouncerMessages<S extends CooldownSnapshot = CooldownSnapshot> = Partial<
  Record<CooldownStatus, ((snapshot: S) => string | null) | string | null>
>

export const DEFAULT_ANNOUNCER_MESSAGES: AnnouncerMessages = {
  counting: s => `You can request a new code in ${s.remaining} seconds.`,
  ready: 'You can request a new code now.',
  error: 'Could not send the code. Try again.',
  exhausted: 'No more attempts left.',
}

/**
 * The attributes a resend trigger should carry, for any framework.
 * `aria-disabled` (not `disabled`) keeps the button focusable while it
 * can't resend. Absent attributes are `undefined`.
 */
export function triggerAttributes(
  snapshot: Pick<CooldownSnapshot, 'status' | 'remaining' | 'canResend'>,
  options: { disabled?: boolean } = {},
) {
  const blocked = Boolean(options.disabled) || !snapshot.canResend
  return {
    'aria-disabled': blocked ? (true as const) : undefined,
    'aria-busy': snapshot.status === 'loading' ? (true as const) : undefined,
    'data-state': snapshot.status,
    'data-remaining': snapshot.status === 'counting' ? snapshot.remaining : undefined,
  }
}

/**
 * Decides what a live region should say. Call it with every new snapshot:
 * it returns a message only when the status changes (never every second),
 * and stays silent on the first call and when leaving `hydrating`.
 *
 *   const announce = createAnnouncer()
 *   store.subscribe(() => {
 *     const text = announce(store.getSnapshot())
 *     if (text) liveRegion.textContent = text
 *   })
 */
export function createAnnouncer<S extends CooldownSnapshot = CooldownSnapshot>(
  defaults?: AnnouncerMessages<S>,
) {
  let last: CooldownStatus | undefined
  return (snapshot: S, messages: AnnouncerMessages<S> | undefined = defaults): string | null => {
    const prev = last
    last = snapshot.status
    if (prev === undefined || prev === snapshot.status || prev === 'hydrating') return null
    const merged = { ...(DEFAULT_ANNOUNCER_MESSAGES as AnnouncerMessages<S>), ...messages }
    const entry = merged[snapshot.status]
    return (typeof entry === 'function' ? entry(snapshot) : entry) || null
  }
}

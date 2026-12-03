import type { PersistedCooldown } from './types'

/** Seconds for the given attempt (1-based) from a fixed or backoff duration. */
export function durationFor(
  duration: number | readonly number[],
  attempt: number,
): number {
  if (typeof duration === 'number') return duration
  if (duration.length === 0) return 0
  const index = Math.min(Math.max(attempt, 1), duration.length) - 1
  return duration[index] ?? 0
}

/**
 * Milliseconds left, derived from absolute timestamps (no drift).
 * If the system clock moved backwards (now < startedAt), the remaining
 * time is clamped to the full cooldown instead of growing.
 */
export function remainingMs(state: PersistedCooldown, now: number): number {
  const total = state.endsAt - state.startedAt
  const left = state.endsAt - now
  return Math.max(0, Math.min(left, total))
}

/**
 * How much of the cooldown has elapsed, from 0 (just started) to 1 (over).
 * Use it for smooth progress bars between the 1s ticks.
 */
export function progressAt(
  state: Pick<PersistedCooldown, 'startedAt' | 'endsAt'>,
  now: number,
): number {
  const total = state.endsAt - state.startedAt
  if (total <= 0) return 1
  return Math.min(1, Math.max(0, (now - state.startedAt) / total))
}

/**
 * Delay until the displayed second changes. When the tab is hidden nothing
 * is rendered, so wake up only once, when the cooldown ends.
 */
export function nextTickDelay(msLeft: number, hidden: boolean): number {
  if (msLeft <= 0) return 0
  if (hidden) return msLeft
  return msLeft % 1000 || 1000
}

/** 75 → "1:15", 9 → "0:09". */
export function formatRemaining(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

import { progressAt } from './time'
import type { CooldownSnapshot } from './types'

export type ProgressSource = Pick<CooldownSnapshot, 'status' | 'remaining' | 'startedAt' | 'endsAt'>

/**
 * The progress to render first, from the snapshot alone (no clock), so the
 * server HTML and the hydration render agree. 1 when not counting.
 */
export function initialProgress(s: ProgressSource): number {
  if (s.status !== 'counting' || s.startedAt == null || s.endsAt == null) return 1
  const total = s.endsAt - s.startedAt
  if (total <= 0) return 1
  return Math.min(1, Math.max(0, 1 - (s.remaining * 1000) / total))
}

/**
 * Calls `onFrame` with the progress (0 to 1) on every animation frame until
 * it reaches 1. Returns a function that stops it.
 */
export function watchProgress(
  state: { startedAt: number; endsAt: number },
  onFrame: (progress: number) => void,
  now: () => number = Date.now,
): () => void {
  const raf =
    typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame
      : (cb: () => void) => setTimeout(cb, 16) as unknown as number
  const caf = typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : clearTimeout
  let frame = 0
  let stopped = false
  const loop = () => {
    if (stopped) return
    const p = progressAt(state, now())
    onFrame(p)
    if (p < 1) frame = raf(loop)
  }
  loop()
  return () => {
    stopped = true
    caf(frame)
  }
}

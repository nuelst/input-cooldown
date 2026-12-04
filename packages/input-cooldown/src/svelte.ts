// Svelte adapter. It implements the store contract (a `subscribe` that
// calls back right away and returns an unsubscribe), so it works with
// `$cd` in Svelte 4 and 5 without depending on svelte.
import {
  createCooldownStore,
  initialProgress,
  watchProgress,
  type CooldownOptions,
  type CooldownSnapshot,
  type StartOptions,
} from './core'

/** Svelte's `Readable` contract. */
export interface Readable<T> {
  subscribe(run: (value: T) => void): () => void
}

export interface CooldownReadable extends Readable<CooldownSnapshot> {
  trigger: () => Promise<boolean>
  start: (options?: StartOptions) => void
  reset: () => void
}

const isBrowser = () => typeof window !== 'undefined'

/** A minimal readable: notifies only on new values, starts on first subscriber. */
function readable<T>(initial: T, start: (set: (value: T) => void) => () => void): Readable<T> {
  let value = initial
  let stop: (() => void) | undefined
  const runs = new Set<(value: T) => void>()
  const set = (next: T) => {
    if (Object.is(next, value)) return
    value = next
    runs.forEach(run => run(value))
  }
  return {
    subscribe(run) {
      runs.add(run)
      if (runs.size === 1) stop = start(set)
      run(value)
      return () => {
        runs.delete(run)
        if (runs.size === 0) {
          stop?.()
          stop = undefined
        }
      }
    },
  }
}

/**
 * A cooldown as a Svelte store: `$cd.status`, `$cd.remaining`, plus
 * `cd.trigger()`, `cd.start()` and `cd.reset()`. Create it once per
 * component (or module) with the same options as `useCooldown()`.
 *
 * Subscribers first get the server snapshot (`hydrating`, or the cookie
 * state with `serverState`), so SSR and hydration match. The real state
 * follows in a microtask, after hydration and before the browser paints.
 */
export function cooldown(options: CooldownOptions): CooldownReadable {
  const store = createCooldownStore(options)
  const { subscribe } = readable(store.getServerSnapshot(), set => {
    if (!isBrowser()) return () => {}
    let unsubscribe: (() => void) | undefined
    let stopped = false
    queueMicrotask(() => {
      if (stopped) return
      unsubscribe = store.subscribe(() => set(store.getSnapshot()))
      set(store.getSnapshot())
    })
    return () => {
      stopped = true
      unsubscribe?.()
    }
  })
  return {
    subscribe,
    trigger: () => store.trigger(),
    start: startOptions => store.start(startOptions),
    reset: () => store.reset(),
  }
}

/**
 * How much of the cooldown has elapsed, from 0 to 1, as a store updated
 * every animation frame while counting. 1 otherwise.
 *
 *   const cd = cooldown({ storageKey: 'otp' })
 *   const p = progress(cd)   // <progress value={$p} />
 */
export function progress(cd: Readable<CooldownSnapshot>): Readable<number> {
  let first = 1
  cd.subscribe(s => (first = initialProgress(s)))()
  return readable(first, set => {
    let stop: (() => void) | undefined
    let key = ''
    let run = 0
    const unsubscribe = cd.subscribe(s => {
      const counting = s.status === 'counting' && s.startedAt != null && s.endsAt != null
      const next = counting ? `${s.startedAt}:${s.endsAt}` : ''
      if (next === key) return
      key = next
      stop?.()
      stop = undefined
      const id = ++run
      if (!counting || !isBrowser()) return set(initialProgress(s))
      // Like the cooldown itself: the clock only takes over after a
      // microtask, so the hydration render still sees the first value.
      queueMicrotask(() => {
        if (id === run) stop = watchProgress({ startedAt: s.startedAt!, endsAt: s.endsAt! }, set)
      })
    })
    return () => {
      run++
      stop?.()
      unsubscribe()
    }
  })
}

export { triggerAttributes, createAnnouncer, formatRemaining, formatDuration } from './core'

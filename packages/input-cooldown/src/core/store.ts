import { getDefaultStorage } from './storage'
import { durationFor, nextTickDelay, remainingMs } from './time'
import { checkOptions } from './warn'
import type {
  CooldownOptions,
  CooldownSnapshot,
  PersistedCooldown,
  StartOptions,
  VisibilitySource,
} from './types'

const DEFAULT_DURATION = 30
const DEFAULT_EXPIRES_AFTER = 900

/** Rendered on the server and during hydration, so markup always matches. */
export const HYDRATING_SNAPSHOT: CooldownSnapshot = Object.freeze({
  status: 'hydrating',
  remaining: 0,
  endsAt: null,
  startedAt: null,
  attempt: 0,
  attemptsLeft: null,
  canResend: false,
  error: undefined,
})

export interface CooldownStore {
  getSnapshot(): CooldownSnapshot
  getServerSnapshot(): CooldownSnapshot
  subscribe(listener: () => void): () => void
  /** Calls `onResend`, then starts the cooldown. Resolves to whether it sent. */
  trigger(): Promise<boolean>
  /** Starts a cooldown without calling `onResend` (e.g. server said 429). */
  start(options?: StartOptions): void
  /** Forgets everything for this key. */
  reset(): void
  /** Updates options other than `storageKey` and `storage`. */
  setOptions(options: Partial<Omit<CooldownOptions, 'storageKey' | 'storage'>>): void
}

const isBrowser = () => typeof window !== 'undefined'

/** The default visibility: the document's, when there is one. */
const documentVisibility: VisibilitySource | undefined =
  typeof document === 'undefined'
    ? undefined
    : {
        hidden: () => document.visibilityState === 'hidden',
        subscribe(onChange) {
          document.addEventListener('visibilitychange', onChange)
          return () => document.removeEventListener('visibilitychange', onChange)
        },
      }

function sameSnapshot(a: CooldownSnapshot, b: CooldownSnapshot) {
  return (
    a.status === b.status &&
    a.remaining === b.remaining &&
    a.endsAt === b.endsAt &&
    a.startedAt === b.startedAt &&
    a.attempt === b.attempt &&
    a.attemptsLeft === b.attemptsLeft &&
    a.error === b.error
  )
}

export function createCooldownStore(initial: CooldownOptions): CooldownStore {
  let opts = { ...initial }
  const key = opts.storageKey
  const storage = opts.storage ?? getDefaultStorage()
  // Development only. Bundlers replace process.env.NODE_ENV, so production
  // builds drop this. The try keeps it safe where `process` doesn't exist.
  try {
    if (process.env.NODE_ENV !== 'production') checkOptions(opts, storage)
  } catch {
    // no process (native ESM in a browser): skip the checks
  }

  const listeners = new Set<() => void>()
  let loading = false
  let hasError = false
  let error: unknown = undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let cleanups: (() => void)[] = []

  const now = () => (opts.now ?? Date.now)()
  const visibility = opts.visibility ?? documentVisibility
  const isHidden = () => visibility?.hidden() ?? false
  // autoStart waits until an async storage has loaded the key.
  let autoStartPending = Boolean(opts.autoStart)
  const isPending = () => storage.pending?.(key) ?? false

  /** Reads persisted state, dropping it once it expired. */
  function read(at: number): PersistedCooldown | null {
    const p = storage.get(key)
    if (!p) return null
    const expiresAfter = (opts.expiresAfter ?? DEFAULT_EXPIRES_AFTER) * 1000
    if (at > p.endsAt + expiresAfter) {
      storage.remove(key)
      return null
    }
    if (at < p.startedAt) {
      // The system clock moved backwards. We can't know how much time really
      // passed, so restart the full cooldown from now: still capped, and it
      // keeps counting down instead of freezing until the clock catches up.
      const rebased = { ...p, startedAt: at, endsAt: at + (p.endsAt - p.startedAt) }
      storage.set(key, rebased)
      return rebased
    }
    return p
  }

  /** The snapshot for a persisted state at a given time. */
  function build(p: PersistedCooldown | null, at: number, live: boolean): CooldownSnapshot {
    const attempt = p?.attempt ?? 0
    const msLeft = p ? remainingMs(p, at) : 0
    const max = opts.maxAttempts
    const attemptsLeft = max == null ? null : Math.max(0, max - attempt)
    const failed = live && hasError

    const status: CooldownSnapshot['status'] =
      live && loading
        ? 'loading'
        : msLeft > 0
          ? 'counting'
          : attemptsLeft === 0
            ? 'exhausted'
            : failed
              ? 'error'
              : attempt > 0
                ? 'ready'
                : 'idle'

    return {
      status,
      remaining: Math.ceil(msLeft / 1000),
      endsAt: p?.endsAt ?? null,
      startedAt: p?.startedAt ?? null,
      attempt,
      attemptsLeft,
      canResend:
        status === 'idle' || status === 'ready' || status === 'error',
      error: failed ? error : undefined,
    }
  }

  function compute(): CooldownSnapshot {
    if (isPending()) return HYDRATING_SNAPSHOT
    const at = now()
    return build(read(at), at, true)
  }

  /** Runs autoStart once the persisted state is known. */
  function maybeAutoStart(): boolean {
    if (!autoStartPending || !isBrowser() || isPending()) return false
    autoStartPending = false
    if (read(now())) return false
    start()
    return true
  }

  // Rendered on the server and during hydration. With serverState, both use
  // the same cookie value and the same server time, so the markup matches
  // and can already show the real status.
  const serverSnapshot: CooldownSnapshot = opts.serverState
    ? Object.freeze(build(opts.serverState.cooldown, opts.serverState.now, false))
    : HYDRATING_SNAPSHOT

  let snapshot = isBrowser() ? compute() : HYDRATING_SNAPSHOT

  function schedule() {
    clearTimeout(timer)
    timer = undefined
    if (listeners.size === 0 || snapshot.status !== 'counting') return
    const p = storage.get(key)
    if (!p) return
    const delay = nextTickDelay(remainingMs(p, now()), isHidden())
    timer = setTimeout(refresh, delay)
  }

  function refresh() {
    if (maybeAutoStart()) return // start() refreshed already
    const next = compute()
    const prev = snapshot
    if (!sameSnapshot(prev, next)) {
      snapshot = next
      listeners.forEach(l => l())
      if (prev.status === 'counting' && next.status === 'ready') {
        opts.onReady?.()
      }
    }
    schedule()
  }

  function start(options: StartOptions = {}) {
    const at = now()
    const prev = read(at)
    const prevAttempt = prev?.attempt ?? 0
    const attempt =
      options.countAttempt === false ? Math.max(prevAttempt, 1) : prevAttempt + 1
    const endsAt =
      options.endsAt ??
      (options.retryAfter != null
        ? at + options.retryAfter * 1000
        : at + durationFor(opts.duration ?? DEFAULT_DURATION, attempt) * 1000)

    hasError = false
    error = undefined
    storage.set(key, { startedAt: at, endsAt, attempt })
    refresh()
  }

  async function trigger(): Promise<boolean> {
    refresh()
    if (!snapshot.canResend) return false
    loading = true
    hasError = false
    error = undefined
    refresh()
    try {
      const result = await opts.onResend?.()
      loading = false
      start(result ?? {})
      return true
    } catch (e) {
      loading = false
      hasError = true
      error = e
      refresh()
      opts.onError?.(e)
      return false
    }
  }

  function reset() {
    loading = false
    hasError = false
    error = undefined
    storage.remove(key)
    refresh()
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    if (listeners.size === 1 && isBrowser()) {
      if (storage.subscribe) cleanups.push(storage.subscribe(key, refresh))
      // Hidden tabs keep real time running (the server's rate limit does);
      // we only skip renders, then catch up here.
      if (visibility) cleanups.push(visibility.subscribe(refresh))
    }
    refresh()
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) {
        clearTimeout(timer)
        timer = undefined
        cleanups.forEach(c => c())
        cleanups = []
      }
    }
  }

  maybeAutoStart()

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => serverSnapshot,
    subscribe,
    trigger,
    start,
    reset,
    setOptions(next) {
      opts = { ...opts, ...next, storageKey: key, storage }
      if (isBrowser()) refresh()
    },
  }
}

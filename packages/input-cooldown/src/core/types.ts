export type CooldownStatus =
  /** Server render / before the client read persisted state. Render a skeleton. */
  | 'hydrating'
  /** Nothing was sent yet. */
  | 'idle'
  /** `onResend` is in flight. */
  | 'loading'
  /** Waiting for the cooldown to end. */
  | 'counting'
  /** Cooldown over, can resend. */
  | 'ready'
  /** Last `onResend` failed. Can retry right away. */
  | 'error'
  /** `maxAttempts` reached. */
  | 'exhausted'

/** What is persisted. Absolute timestamps, never "seconds left". */
export interface PersistedCooldown {
  /** Epoch ms when the current cooldown started. */
  startedAt: number
  /** Epoch ms when the current cooldown ends. */
  endsAt: number
  /** How many sends happened (1 after the first send). */
  attempt: number
}

export interface CooldownSnapshot {
  status: CooldownStatus
  /** Whole seconds left (ceil). 0 when not counting. */
  remaining: number
  /** Epoch ms when the cooldown ends, or null. Use it for smooth progress bars. */
  endsAt: number | null
  startedAt: number | null
  attempt: number
  /** null when there is no `maxAttempts`. */
  attemptsLeft: number | null
  canResend: boolean
  error: unknown
}

/** What `onResend` may return. The server is the source of truth. */
export type ResendResult =
  | void
  | undefined
  | {
      /** Seconds until the next send is allowed (e.g. a `Retry-After` header). */
      retryAfter?: number
      /** Epoch ms when the next send is allowed. */
      endsAt?: number
    }

export interface StartOptions {
  retryAfter?: number
  endsAt?: number
  /** Count this as a new send. Default: true. */
  countAttempt?: boolean
}

export interface StorageAdapter {
  get(key: string): PersistedCooldown | null
  set(key: string, value: PersistedCooldown): void
  remove(key: string): void
  /** Called when another store (same page) or another tab changes the key. */
  subscribe?(key: string, onChange: () => void): () => void
  /**
   * For async storages (e.g. AsyncStorage): true while `key` is still
   * loading. The cooldown stays `hydrating` (and can't resend) until it
   * returns false; call the `subscribe` listeners once loaded.
   */
  pending?(key: string): boolean
}

/** Whether the app is in the background, e.g. from React Native's AppState. */
export interface VisibilitySource {
  hidden(): boolean
  subscribe(onChange: () => void): () => void
}

export interface CooldownOptions {
  /**
   * Persistence and cross-tab sync key, e.g. `otp:${email}`.
   * (Not `key`: React reserves that prop on components.)
   */
  storageKey: string
  /**
   * Seconds. An array is a backoff schedule per attempt:
   * `[30, 60, 120]` → 1st send 30s, 2nd 60s, 3rd+ 120s.
   * Default: 30.
   */
  duration?: number | readonly number[]
  /** Max number of sends. After that the status is `exhausted`. */
  maxAttempts?: number
  /**
   * Seconds after the cooldown ends before the persisted state (attempt count)
   * is forgotten. Default: 900 (15 min).
   */
  expiresAfter?: number
  /** Default: localStorage (falls back to memory). */
  storage?: StorageAdapter
  /** Sends the code. Its result can override the cooldown. */
  onResend?: () => ResendResult | Promise<ResendResult>
  /**
   * Start counting right away if nothing is persisted. Use it on an OTP page
   * reached right after the first code was sent. Default: false.
   */
  autoStart?: boolean
  onReady?: () => void
  onError?: (error: unknown) => void
  /** Clock, for tests. Default: Date.now. */
  now?: () => number
  /**
   * Where "the page is hidden" comes from. Default: `document.visibilityState`.
   * While hidden, the timer only wakes up at the end. Read once, when the
   * store is created.
   */
  visibility?: VisibilitySource
  /**
   * What the server read from the request cookie, from `getServerCooldown()`.
   * With it, the server HTML and the hydration render show the real status
   * (e.g. `counting`) instead of `hydrating`. Use it with
   * `createCookieStorage()`, so the client reads the same cookie.
   */
  serverState?: ServerCooldownState
}

/** The cooldown as the server saw it while rendering. */
export interface ServerCooldownState {
  /** Persisted state from the cookie, or null when there is none. */
  cooldown: PersistedCooldown | null
  /** Server time when it was read, in epoch ms. */
  now: number
}

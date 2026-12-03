import { withBroadcast } from './broadcast'
import type { PersistedCooldown, ServerCooldownState, StorageAdapter } from './types'

const PREFIX = 'input-cooldown_'
const DEFAULT_EXPIRES_AFTER = 900

export interface CooldownCookieOptions {
  /** Cookie name prefix. Default: 'input-cooldown_'. */
  prefix?: string
  /**
   * Seconds the cookie outlives the cooldown, like the `expiresAfter` option.
   * Default: 900 (15 min).
   */
  expiresAfter?: number
  /** Default: '/'. */
  path?: string
  domain?: string
  /** Default: 'lax'. */
  sameSite?: 'lax' | 'strict' | 'none'
  /** Default: true on https pages (in the browser), false otherwise. */
  secure?: boolean
}

/**
 * The cookie name for a storage key. Cookie names can't hold characters
 * like `:` or `(`, so the key is percent-encoded.
 */
export function cooldownCookieName(storageKey: string, prefix = PREFIX): string {
  return (
    prefix +
    encodeURIComponent(storageKey).replace(
      /[!'()*]/g,
      c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
    )
  )
}

/** `startedAt.endsAt.attempt`: short and cookie-safe, no encoding needed. */
function encode(state: PersistedCooldown): string {
  return `${state.startedAt}.${state.endsAt}.${state.attempt}`
}

/** Parses a cookie value. Anything malformed is null. */
export function parseCooldownCookie(value: string | null | undefined): PersistedCooldown | null {
  if (!value) return null
  const parts = value.split('.')
  if (parts.length !== 3) return null
  const [startedAt, endsAt, attempt] = parts.map(Number) as [number, number, number]
  if (![startedAt, endsAt, attempt].every(Number.isFinite)) return null
  return { startedAt, endsAt, attempt }
}

function maxAgeFor(state: PersistedCooldown, expiresAfter: number, now: number): number {
  return Math.max(0, Math.ceil((state.endsAt - now) / 1000) + expiresAfter)
}

/**
 * The cookie for a cooldown, as an object for APIs like Next.js
 * `cookies().set(…)`: `{ name, value, path, maxAge, sameSite, secure?, domain? }`.
 * Not httpOnly: the browser has to read it.
 */
export function cooldownCookie(
  storageKey: string,
  state: PersistedCooldown,
  options: CooldownCookieOptions = {},
) {
  const { prefix, expiresAfter = DEFAULT_EXPIRES_AFTER, path = '/', domain, sameSite = 'lax', secure } = options
  return {
    name: cooldownCookieName(storageKey, prefix),
    value: encode(state),
    path,
    maxAge: maxAgeFor(state, expiresAfter, Date.now()),
    sameSite,
    ...(secure != null && { secure }),
    ...(domain != null && { domain }),
  }
}

/** The same cookie as a `Set-Cookie` header value. */
export function serializeCooldownCookie(
  storageKey: string,
  state: PersistedCooldown,
  options: CooldownCookieOptions = {},
): string {
  const c = cooldownCookie(storageKey, state, options)
  let header = `${c.name}=${c.value}; Path=${c.path}; Max-Age=${c.maxAge}; SameSite=${c.sameSite[0]!.toUpperCase()}${c.sameSite.slice(1)}`
  if (c.domain) header += `; Domain=${c.domain}`
  if (c.secure) header += '; Secure'
  return header
}

/**
 * Reads a cooldown on the server, for SSR. Pass a function that returns a
 * request cookie by name; the result goes to the `serverState` option.
 *
 *   // Next.js App Router, in a server component
 *   const jar = await cookies()
 *   const serverState = getServerCooldown('otp', name => jar.get(name)?.value)
 */
export function getServerCooldown(
  storageKey: string,
  getCookie: (name: string) => string | null | undefined,
  options: Pick<CooldownCookieOptions, 'prefix' | 'expiresAfter'> = {},
): ServerCooldownState {
  const now = Date.now()
  const { prefix, expiresAfter = DEFAULT_EXPIRES_AFTER } = options
  let cooldown = parseCooldownCookie(getCookie(cooldownCookieName(storageKey, prefix)))
  if (cooldown && now > cooldown.endsAt + expiresAfter * 1000) cooldown = null
  return { cooldown, now }
}

/** Same-page listeners, so stores with the same key stay in sync. */
function createBus() {
  const listeners = new Map<string, Set<() => void>>()
  return {
    emit: (key: string) => listeners.get(key)?.forEach(cb => cb()),
    on(key: string, cb: () => void) {
      let set = listeners.get(key)
      if (!set) listeners.set(key, (set = new Set()))
      set.add(cb)
      return () => {
        set.delete(cb)
        if (set.size === 0) listeners.delete(key)
      }
    },
  }
}

/**
 * Stores the cooldown in a cookie, so the server can read it and render
 * the real state (see `getServerCooldown()`). Other tabs are kept in sync
 * with a BroadcastChannel. If cookies are blocked, it behaves like memory
 * storage for this page.
 */
export function createCookieStorage(options: CooldownCookieOptions = {}): StorageAdapter {
  const fallback = new Map<string, PersistedCooldown>()
  const bus = createBus()
  const hasDocument = () => typeof document !== 'undefined'

  const readCookie = (name: string): string | undefined => {
    for (const part of document.cookie.split('; ')) {
      const eq = part.indexOf('=')
      if (part.slice(0, eq) === name) return part.slice(eq + 1)
    }
    return undefined
  }

  const write = (key: string, state: PersistedCooldown | null) => {
    const secure =
      options.secure ?? (typeof location !== 'undefined' && location.protocol === 'https:')
    const header = state
      ? serializeCooldownCookie(key, state, { ...options, secure })
      : `${cooldownCookieName(key, options.prefix)}=; Path=${options.path ?? '/'}; Max-Age=0${options.domain ? `; Domain=${options.domain}` : ''}`
    document.cookie = header
  }

  const base: StorageAdapter = {
    get(key) {
      if (!hasDocument()) return fallback.get(key) ?? null
      try {
        const raw = readCookie(cooldownCookieName(key, options.prefix))
        if (raw === undefined) return fallback.get(key) ?? null
        return parseCooldownCookie(raw)
      } catch {
        return fallback.get(key) ?? null
      }
    },
    set(key, value) {
      fallback.set(key, value)
      try {
        if (hasDocument()) write(key, value)
      } catch {
        // cookies blocked: the memory fallback has it
      }
      bus.emit(key)
    },
    remove(key) {
      fallback.delete(key)
      try {
        if (hasDocument()) write(key, null)
      } catch {
        // ignore
      }
      bus.emit(key)
    },
    subscribe: bus.on,
  }
  return withBroadcast(base, 'input-cooldown:cookie')
}

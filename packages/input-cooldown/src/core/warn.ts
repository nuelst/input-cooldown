import type { CooldownOptions, StorageAdapter } from './types'

const warned = new Set<string>()

/** Prints a warning once per id. */
export function warnOnce(id: string, message: string): void {
  if (warned.has(id)) return
  warned.add(id)
  console.warn(`input-cooldown: ${message}`)
}

/** For tests. */
export function resetWarnings(): void {
  warned.clear()
}

/** Options that change the persisted state, per storage and key. */
const seen = new WeakMap<StorageAdapter, Map<string, string>>()

export function checkOptions(opts: CooldownOptions, storage: StorageAdapter): void {
  const key = opts.storageKey
  if (!key.trim()) {
    warnOnce(
      'empty-key',
      'storageKey is empty, so every cooldown without a key shares one state. Use something unique, like `otp:${email}`.',
    )
  }

  const { duration, maxAttempts } = opts
  if (Array.isArray(duration) && maxAttempts != null && duration.length > maxAttempts) {
    warnOnce(
      `unused-durations:${key}`,
      `storageKey "${key}": duration has ${duration.length} steps but maxAttempts is ${maxAttempts}, so the last ${duration.length - maxAttempts} are never used.`,
    )
  }

  const signature = JSON.stringify([duration ?? null, maxAttempts ?? null, opts.expiresAfter ?? null])
  let keys = seen.get(storage)
  if (!keys) seen.set(storage, (keys = new Map()))
  const previous = keys.get(key)
  if (previous === undefined) keys.set(key, signature)
  else if (previous !== signature) {
    warnOnce(
      `mismatch:${key}`,
      `storageKey "${key}" is used with different duration, maxAttempts or expiresAfter. Cooldowns with the same key share one state, so give them the same options or different keys.`,
    )
  }
}

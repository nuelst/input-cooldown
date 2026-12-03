import type { PersistedCooldown, StorageAdapter } from './types'

const PREFIX = 'input-cooldown:'

function isPersisted(value: unknown): value is PersistedCooldown {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.startedAt === 'number' &&
    typeof v.endsAt === 'number' &&
    typeof v.attempt === 'number'
  )
}

/** Same-page listeners, so two stores with the same key stay in sync. */
function createLocalBus() {
  const listeners = new Map<string, Set<() => void>>()
  return {
    emit(key: string) {
      listeners.get(key)?.forEach(cb => cb())
    },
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

export function createMemoryStorage(): StorageAdapter {
  const data = new Map<string, PersistedCooldown>()
  const bus = createLocalBus()
  return {
    get: key => data.get(key) ?? null,
    set(key, value) {
      data.set(key, value)
      bus.emit(key)
    },
    remove(key) {
      data.delete(key)
      bus.emit(key)
    },
    subscribe: bus.on,
  }
}

/**
 * localStorage adapter. Every access is wrapped: private mode, blocked
 * cookies or a full quota must never break the button — it then behaves
 * like memory storage for this page.
 */
export function createLocalStorage(prefix = PREFIX): StorageAdapter {
  const fallback = new Map<string, PersistedCooldown>()
  const bus = createLocalBus()

  const ls = (): Storage | null => {
    try {
      return typeof window === 'undefined' ? null : window.localStorage
    } catch {
      return null
    }
  }

  return {
    get(key) {
      try {
        const raw = ls()?.getItem(prefix + key)
        if (raw == null) return fallback.get(key) ?? null
        const parsed: unknown = JSON.parse(raw)
        return isPersisted(parsed) ? parsed : null
      } catch {
        return fallback.get(key) ?? null
      }
    },
    set(key, value) {
      fallback.set(key, value)
      try {
        ls()?.setItem(prefix + key, JSON.stringify(value))
      } catch {
        // quota / blocked: memory fallback already holds it
      }
      bus.emit(key)
    },
    remove(key) {
      fallback.delete(key)
      try {
        ls()?.removeItem(prefix + key)
      } catch {
        // ignore
      }
      bus.emit(key)
    },
    subscribe(key, onChange) {
      const off = bus.on(key, onChange)
      // No window events in React Native and other non-browser runtimes.
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return off
      // `storage` only fires in *other* tabs — exactly the cross-tab case.
      const onStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === prefix + key) {
          if (e.key !== null && e.newValue === null) fallback.delete(key)
          onChange()
        }
      }
      window.addEventListener('storage', onStorage)
      return () => {
        off()
        window.removeEventListener('storage', onStorage)
      }
    },
  }
}

let defaultStorage: StorageAdapter | null = null
/** One shared instance per page, so same-key stores share the local bus. */
export function getDefaultStorage(): StorageAdapter {
  return (defaultStorage ??= createLocalStorage())
}

import type { PersistedCooldown, StorageAdapter } from './types'

interface BroadcastMessage {
  source: string
  key: string
  value: PersistedCooldown | null
}

/**
 * Syncs any storage across tabs with a BroadcastChannel. Local writes are
 * posted to the other tabs, which apply them to their own storage and
 * notify their cooldowns. Use it for storages that have no cross-tab event
 * of their own, like memory or cookies:
 *
 *   const storage = withBroadcast(createMemoryStorage())
 *
 * Where BroadcastChannel doesn't exist (the server, old browsers), the
 * storage is returned as it is.
 */
export function withBroadcast(
  storage: StorageAdapter,
  channelName = 'input-cooldown',
): StorageAdapter {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return storage
  }

  const source = Math.random().toString(36).slice(2)
  const listeners = new Map<string, Set<() => void>>()
  let channel: BroadcastChannel | null = null

  // Opened on first use, so creating the adapter at module level is free
  const open = () => {
    if (channel) return channel
    channel = new BroadcastChannel(channelName)
    channel.onmessage = (event: MessageEvent<BroadcastMessage>) => {
      const msg = event.data
      if (!msg || msg.source === source || typeof msg.key !== 'string') return
      // Apply to the local storage without posting it back
      if (msg.value) storage.set(msg.key, msg.value)
      else storage.remove(msg.key)
      // Storages with their own subscribe already told their listeners
      if (!storage.subscribe) listeners.get(msg.key)?.forEach(cb => cb())
    }
    return channel
  }

  const post = (key: string, value: PersistedCooldown | null) => {
    open().postMessage({ source, key, value } satisfies BroadcastMessage)
  }

  return {
    get: key => storage.get(key),
    set(key, value) {
      storage.set(key, value)
      post(key, value)
    },
    remove(key) {
      storage.remove(key)
      post(key, null)
    },
    subscribe(key, onChange) {
      open()
      if (storage.subscribe) return storage.subscribe(key, onChange)
      let set = listeners.get(key)
      if (!set) listeners.set(key, (set = new Set()))
      set.add(onChange)
      return () => {
        set.delete(onChange)
        if (set.size === 0) listeners.delete(key)
      }
    },
  }
}

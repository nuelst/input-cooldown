// React Native adapter: the React hooks, with AppState instead of the
// document's visibility, an AsyncStorage adapter and spoken announcements.
import * as React from 'react'
import { AccessibilityInfo, AppState } from 'react-native'

import {
  createAnnouncer,
  createMemoryStorage,
  type AnnouncerMessages,
  type PersistedCooldown,
  type StorageAdapter,
  type VisibilitySource,
} from './core'
import { useCooldown as useCooldownBase, type CooldownApi, type UseCooldownOptions } from './use-cooldown'

export { useCooldownProgress } from './use-cooldown-progress'
export type { CooldownApi, UseCooldownOptions } from './use-cooldown'
export { triggerAttributes, createAnnouncer, formatRemaining, formatDuration } from './core'

/** The app counts as hidden whenever it isn't in the foreground. */
export const appStateVisibility: VisibilitySource = {
  hidden: () => AppState.currentState != null && AppState.currentState !== 'active',
  subscribe(onChange) {
    const subscription = AppState.addEventListener('change', onChange)
    return () => subscription.remove()
  },
}

/** What `createAsyncStorage` needs: AsyncStorage, or anything like it. */
export interface AsyncStorageLike {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<unknown>
  removeItem(key: string): Promise<unknown>
}

function parse(raw: string | null): PersistedCooldown | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Record<string, unknown>
    return typeof v.startedAt === 'number' && typeof v.endsAt === 'number' && typeof v.attempt === 'number'
      ? (v as unknown as PersistedCooldown)
      : null
  } catch {
    return null
  }
}

/**
 * A storage adapter over AsyncStorage (or MMKV, SecureStore… with the same
 * three methods). Each key is loaded on first use; until then the cooldown
 * is `hydrating`. Writes go to memory first, so the UI never waits.
 *
 *   import AsyncStorage from '@react-native-async-storage/async-storage'
 *   const storage = createAsyncStorage(AsyncStorage)   // once, at module level
 */
export function createAsyncStorage(
  asyncStorage: AsyncStorageLike,
  options: { prefix?: string } = {},
): StorageAdapter {
  const prefix = options.prefix ?? 'input-cooldown:'
  const cache = new Map<string, PersistedCooldown | null>()
  const loading = new Set<string>()
  const listeners = new Map<string, Set<() => void>>()
  const emit = (key: string) => listeners.get(key)?.forEach(cb => cb())

  const load = (key: string) => {
    if (cache.has(key) || loading.has(key)) return
    loading.add(key)
    asyncStorage
      .getItem(prefix + key)
      .then(parse, () => null)
      .then(value => {
        loading.delete(key)
        if (!cache.has(key)) cache.set(key, value) // a write while loading wins
        emit(key)
      })
  }
  const ignore = () => {}

  return {
    get(key) {
      load(key)
      return cache.get(key) ?? null
    },
    set(key, value) {
      cache.set(key, value)
      asyncStorage.setItem(prefix + key, JSON.stringify(value)).catch(ignore)
      emit(key)
    },
    remove(key) {
      cache.set(key, null)
      asyncStorage.removeItem(prefix + key).catch(ignore)
      emit(key)
    },
    pending(key) {
      load(key)
      return !cache.has(key)
    },
    subscribe(key, onChange) {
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

const memory = createMemoryStorage()

/**
 * `useCooldown` for React Native: pauses renders while the app is in the
 * background (AppState) and keeps real time. Pass a `createAsyncStorage()`
 * to survive app restarts; the default keeps state in memory.
 */
export function useCooldown(options: UseCooldownOptions): CooldownApi {
  return useCooldownBase({ storage: memory, visibility: appStateVisibility, ...options })
}

/**
 * Speaks status changes with the screen reader (VoiceOver, TalkBack), never
 * every second. The React Native counterpart of `Cooldown.Announcer`.
 */
export function useCooldownAnnouncer(cooldown: CooldownApi, messages?: AnnouncerMessages<CooldownApi>): void {
  const [announce] = React.useState(() => createAnnouncer<CooldownApi>())
  const latest = React.useRef({ cooldown, messages })
  latest.current = { cooldown, messages }

  React.useEffect(() => {
    const text = announce(latest.current.cooldown, latest.current.messages)
    if (text) AccessibilityInfo.announceForAccessibility(text)
  }, [cooldown.status, announce])
}

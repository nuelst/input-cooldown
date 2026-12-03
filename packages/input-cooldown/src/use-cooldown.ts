import * as React from 'react'

// Always import the core through its barrel: the React build marks it as
// external, so dist/index.js shares dist/core.js instead of bundling a copy.
import {
  createCooldownStore,
  type CooldownOptions,
  type CooldownSnapshot,
  type CooldownStore,
  type StartOptions,
} from './core'
import { useSyncExternalStore } from './use-sync-external-store'

export interface CooldownApi extends CooldownSnapshot {
  trigger: () => Promise<boolean>
  start: (options?: StartOptions) => void
  reset: () => void
}

export type UseCooldownOptions = CooldownOptions

export function useCooldown(options: UseCooldownOptions): CooldownApi {
  const { storageKey: key, storage } = options

  // One store per key/storage. Changing the key swaps the store
  // (setState during render is React's documented pattern for this).
  const [holder, setHolder] = React.useState(() => ({
    key,
    storage,
    store: createCooldownStore(options),
  }))
  let store: CooldownStore = holder.store
  if (holder.key !== key || holder.storage !== storage) {
    const next = { key, storage, store: createCooldownStore(options) }
    setHolder(next)
    store = next.store
  }

  // Keep callbacks and settings fresh without recreating the store.
  const {
    duration,
    maxAttempts,
    expiresAfter,
    onResend,
    onReady,
    onError,
    now,
  } = options
  React.useEffect(() => {
    store.setOptions({
      duration,
      maxAttempts,
      expiresAfter,
      onResend,
      onReady,
      onError,
      now,
    })
  })

  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  )

  return React.useMemo(
    () => ({
      ...snapshot,
      trigger: store.trigger,
      start: store.start,
      reset: store.reset,
    }),
    [snapshot, store],
  )
}

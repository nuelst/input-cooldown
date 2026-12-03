// Solid adapter: signals over the framework-agnostic store.
import { createEffect, createSignal, onCleanup, onMount, type Accessor } from 'solid-js'

import {
  createCooldownStore,
  initialProgress,
  watchProgress,
  type CooldownOptions,
  type CooldownSnapshot,
  type ProgressSource,
  type StartOptions,
} from './core'

export interface CooldownApi extends Readonly<CooldownSnapshot> {
  /** The whole snapshot as an accessor. */
  snapshot: Accessor<CooldownSnapshot>
  trigger: () => Promise<boolean>
  start: (options?: StartOptions) => void
  reset: () => void
}

const FIELDS = [
  'status',
  'remaining',
  'endsAt',
  'startedAt',
  'attempt',
  'attemptsLeft',
  'canResend',
  'error',
] as const satisfies readonly (keyof CooldownSnapshot)[]

/**
 * The cooldown with reactive fields: read `cd.status` or `cd.remaining` in
 * JSX like props, and call `cd.trigger()`. Use it inside a component (or a
 * `createRoot`).
 *
 * Starts from the server snapshot (`hydrating`, or the cookie state with
 * `serverState`), so SSR and hydration match; the real state takes over
 * on mount.
 */
export function createCooldown(options: CooldownOptions): CooldownApi {
  const store = createCooldownStore(options)
  const [snapshot, setSnapshot] = createSignal(store.getServerSnapshot())

  onMount(() => {
    const sync = () => setSnapshot(store.getSnapshot())
    onCleanup(store.subscribe(sync))
    sync()
  })

  const api = {
    snapshot,
    trigger: () => store.trigger(),
    start: (startOptions?: StartOptions) => store.start(startOptions),
    reset: () => store.reset(),
  } as CooldownApi
  for (const field of FIELDS) {
    Object.defineProperty(api, field, { enumerable: true, get: () => snapshot()[field] })
  }
  return api
}

/**
 * How much of the cooldown has elapsed, from 0 to 1, updated every
 * animation frame while counting. 1 otherwise, and on the server.
 */
export function createCooldownProgress(cooldown: ProgressSource): Accessor<number> {
  const [progress, setProgress] = createSignal(initialProgress(cooldown))
  onMount(() => {
    createEffect(() => {
      const { status, startedAt, endsAt } = cooldown
      if (status === 'counting' && startedAt != null && endsAt != null) {
        onCleanup(watchProgress({ startedAt, endsAt }, setProgress))
      } else {
        setProgress(1)
      }
    })
  })
  return progress
}

export { triggerAttributes, createAnnouncer, formatRemaining, formatDuration } from './core'

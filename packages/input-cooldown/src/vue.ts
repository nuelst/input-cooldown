// Vue 3 adapter: composables over the framework-agnostic store.
import {
  getCurrentInstance,
  onMounted,
  onScopeDispose,
  readonly,
  ref,
  shallowReactive,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import {
  createCooldownStore,
  initialProgress,
  watchProgress,
  type CooldownOptions,
  type CooldownSnapshot,
  type CooldownStore,
  type ProgressSource,
  type StartOptions,
} from './core'

export interface UseCooldownOptions extends Omit<CooldownOptions, 'storageKey'> {
  /** A string, a ref or a getter. Changing it switches to that key's state. */
  storageKey: MaybeRefOrGetter<string>
}

export interface CooldownApi extends CooldownSnapshot {
  trigger: () => Promise<boolean>
  start: (options?: StartOptions) => void
  reset: () => void
}

/**
 * Returns false until the component is mounted. Outside a component (an
 * `effectScope` in the browser), it is mounted right away.
 */
function useMounted(): Ref<boolean> {
  const mounted = ref(!getCurrentInstance() && typeof window !== 'undefined')
  if (getCurrentInstance()) onMounted(() => (mounted.value = true))
  return mounted
}

/**
 * The cooldown state as a reactive object: use `cd.status`, `cd.remaining`
 * and `cd.trigger()` in templates. Call it in `setup()` (or an
 * `effectScope`).
 *
 * The server and the hydration render use the server snapshot (`hydrating`,
 * or the cookie state with `serverState`), so the markup matches. The real
 * state takes over once mounted.
 */
export function useCooldown(options: UseCooldownOptions): Readonly<CooldownApi> {
  const create = (storageKey: string) => createCooldownStore({ ...options, storageKey })
  let store: CooldownStore = create(toValue(options.storageKey))

  const state = shallowReactive<CooldownApi>({
    ...store.getServerSnapshot(),
    trigger: () => store.trigger(),
    start: startOptions => store.start(startOptions),
    reset: () => store.reset(),
  })

  let unsubscribe = () => {}
  const sync = () => {
    Object.assign(state, store.getSnapshot())
  }
  const mounted = useMounted()

  watch(
    [() => toValue(options.storageKey), mounted],
    ([key, isMounted], [prevKey] = [key, false]) => {
      unsubscribe()
      unsubscribe = () => {}
      if (key !== prevKey) store = create(key)
      if (!isMounted) return
      unsubscribe = store.subscribe(sync)
      sync()
    },
    { immediate: true, flush: 'sync' },
  )
  onScopeDispose(() => unsubscribe())

  return readonly(state) as Readonly<CooldownApi>
}

/**
 * How much of the cooldown has elapsed, from 0 to 1, updated every
 * animation frame while counting. 1 otherwise, and on the server.
 */
export function useCooldownProgress(cooldown: ProgressSource): Readonly<Ref<number>> {
  const progress = ref(initialProgress(cooldown))
  const mounted = useMounted()
  let stop: (() => void) | undefined

  watch(
    () => [mounted.value, cooldown.status, cooldown.startedAt, cooldown.endsAt] as const,
    ([isMounted, status, startedAt, endsAt]) => {
      stop?.()
      stop = undefined
      if (!isMounted) return
      if (status === 'counting' && startedAt != null && endsAt != null) {
        stop = watchProgress({ startedAt, endsAt }, p => (progress.value = p))
      } else {
        progress.value = 1
      }
    },
    { immediate: true },
  )
  onScopeDispose(() => stop?.())

  return readonly(progress)
}

export { triggerAttributes, createAnnouncer, formatRemaining, formatDuration } from './core'

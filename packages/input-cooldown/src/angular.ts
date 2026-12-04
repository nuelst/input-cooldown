// Angular adapter (19+): signals over the framework-agnostic store. No
// decorators, so it builds like the other adapters.
import {
  afterNextRender,
  assertInInjectionContext,
  computed,
  DestroyRef,
  effect,
  inject,
  Injector,
  runInInjectionContext,
  signal,
  type Signal,
} from '@angular/core'

import {
  createCooldownStore,
  initialProgress,
  triggerAttributes,
  watchProgress,
  type CooldownOptions,
  type CooldownSnapshot,
  type CooldownStatus,
  type StartOptions,
} from './core'

export interface InjectOptions {
  /** Call it outside an injection context, e.g. in `ngOnInit`. */
  injector?: Injector
}

export interface CooldownRef {
  /** The whole snapshot. */
  state: Signal<CooldownSnapshot>
  status: Signal<CooldownStatus>
  remaining: Signal<number>
  canResend: Signal<boolean>
  /** `aria-disabled`, `aria-busy`, `data-state` and `data-remaining` for the trigger. */
  attributes: Signal<ReturnType<typeof triggerAttributes>>
  trigger: () => Promise<boolean>
  start: (options?: StartOptions) => void
  reset: () => void
}

function inContext<T>(fn: () => T, caller: (...args: never[]) => unknown, options?: InjectOptions): T {
  if (options?.injector) return runInInjectionContext(options.injector, fn)
  assertInInjectionContext(caller)
  return fn()
}

/**
 * A cooldown as signals. Call it in an injection context: a field
 * initializer or the constructor of a component, directive or service.
 *
 * The server and the hydration render use the server snapshot
 * (`hydrating`, or the cookie state with `serverState`); the real state
 * takes over after the first render in the browser.
 */
export function injectCooldown(options: CooldownOptions, injectOptions?: InjectOptions): CooldownRef {
  return inContext(
    () => {
      const store = createCooldownStore(options)
      const state = signal(store.getServerSnapshot())
      let unsubscribe: (() => void) | undefined

      afterNextRender(() => {
        const sync = () => state.set(store.getSnapshot())
        unsubscribe = store.subscribe(sync)
        sync()
      })
      inject(DestroyRef).onDestroy(() => unsubscribe?.())

      return {
        state: state.asReadonly(),
        status: computed(() => state().status),
        remaining: computed(() => state().remaining),
        canResend: computed(() => state().canResend),
        attributes: computed(() => triggerAttributes(state())),
        trigger: () => store.trigger(),
        start: (startOptions?: StartOptions) => store.start(startOptions),
        reset: () => store.reset(),
      }
    },
    injectCooldown,
    injectOptions,
  )
}

/**
 * How much of the cooldown has elapsed, from 0 to 1, updated every
 * animation frame while counting. 1 otherwise, and on the server.
 */
export function injectCooldownProgress(cooldown: Pick<CooldownRef, 'state'>, injectOptions?: InjectOptions): Signal<number> {
  return inContext(
    () => {
      const progress = signal(initialProgress(cooldown.state()))
      const rendered = signal(false)
      afterNextRender(() => rendered.set(true))

      effect(onCleanup => {
        if (!rendered()) return
        const { status, startedAt, endsAt } = cooldown.state()
        if (status === 'counting' && startedAt != null && endsAt != null) {
          onCleanup(watchProgress({ startedAt, endsAt }, p => progress.set(p)))
        } else {
          progress.set(1)
        }
      })
      return progress.asReadonly()
    },
    injectCooldownProgress,
    injectOptions,
  )
}

export { triggerAttributes, createAnnouncer, formatRemaining, formatDuration } from './core'

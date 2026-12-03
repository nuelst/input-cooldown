// A real (zoneless) Angular application. Angular's own packages ship
// partially compiled, so tests load the JIT compiler first.
import '@angular/compiler'
import {
  provideZonelessChangeDetection,
  runInInjectionContext,
  type ApplicationRef,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'

import { createMemoryStorage, type StorageAdapter } from '../src/core'
import { injectCooldown, injectCooldownProgress } from '../src/angular'

let app: ApplicationRef
const inApp = <T>(fn: () => T) => runInInjectionContext(app.injector, fn)

describe('angular: injectCooldown', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] })
    vi.setSystemTime(1_000_000)
    app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  })
  afterEach(() => {
    if (!app.destroyed) app.destroy()
    vi.useRealTimers()
  })

  it('server snapshot until the first render, then the real state', () => {
    const cd = inApp(() => injectCooldown({ storageKey: 'otp', storage: createMemoryStorage() }))
    expect(cd.status()).toBe('hydrating')
    app.tick()
    expect(cd.status()).toBe('idle')
    expect(cd.attributes()['data-state']).toBe('idle')
  })

  it('triggers and counts down', async () => {
    const onResend = vi.fn()
    const cd = inApp(() => injectCooldown({ storageKey: 'otp', storage: createMemoryStorage(), duration: 5, onResend }))
    app.tick()
    await cd.trigger()
    expect(onResend).toHaveBeenCalledTimes(1)
    expect(cd.remaining()).toBe(5)
    expect(cd.attributes()).toMatchObject({ 'aria-disabled': true, 'data-remaining': 5 })
    vi.advanceTimersByTime(5_000)
    expect(cd.status()).toBe('ready')
    expect(cd.canResend()).toBe(true)
  })

  it('serverState renders the cookie state first', () => {
    const cooldown = { startedAt: 1_000_000, endsAt: 1_020_000, attempt: 1 }
    const storage = createMemoryStorage()
    storage.set('otp', cooldown)
    vi.setSystemTime(1_002_000)
    const cd = inApp(() => injectCooldown({ storageKey: 'otp', storage, serverState: { cooldown, now: 1_000_000 } }))
    expect(cd.remaining()).toBe(20)
    app.tick()
    expect(cd.remaining()).toBe(18)
  })

  it('stops listening on destroy', () => {
    const inner = createMemoryStorage()
    let active = 0
    const storage: StorageAdapter = {
      ...inner,
      subscribe(key, cb) {
        active++
        const off = inner.subscribe!(key, cb)
        return () => {
          active--
          off()
        }
      },
    }
    inApp(() => injectCooldown({ storageKey: 'otp', storage }))
    app.tick()
    expect(active).toBe(1)
    app.destroy()
    expect(active).toBe(0)
  })

  it('needs an injection context, or an injector', () => {
    expect(() => injectCooldown({ storageKey: 'x', storage: createMemoryStorage() })).toThrow(/injection context/)
    const cd = injectCooldown({ storageKey: 'x', storage: createMemoryStorage() }, { injector: app.injector })
    expect(cd.status()).toBe('hydrating')
  })

  it('injectCooldownProgress follows the clock', () => {
    const { progress } = inApp(() => {
      const cd = injectCooldown({ storageKey: 'p', storage: createMemoryStorage(), duration: 10, autoStart: true })
      return { progress: injectCooldownProgress(cd) }
    })
    expect(progress()).toBe(1) // server snapshot: hydrating
    app.tick()
    app.tick() // the effect runs on the next change detection
    expect(progress()).toBe(0)
    vi.advanceTimersByTime(5_000)
    expect(progress()).toBeCloseTo(0.5, 1)
    vi.advanceTimersByTime(6_000)
    expect(progress()).toBe(1)
  })
})

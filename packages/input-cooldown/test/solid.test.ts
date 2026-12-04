// solid-js resolves to its server build in Node; the client build is
// aliased in vitest.config.ts for this file's imports.
import { createEffect, createRoot } from 'solid-js'

import { createMemoryStorage, type StorageAdapter } from '../src/core'
import { createCooldown, createCooldownProgress } from '../src/solid'

describe('solid: createCooldown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  it('starts from the server snapshot, then the real state on mount', () => {
    let before = ''
    const { cd, dispose } = createRoot(dispose => {
      const cd = createCooldown({ storageKey: 'otp', storage: createMemoryStorage() })
      before = cd.status
      return { cd, dispose }
    })
    expect(before).toBe('hydrating')
    expect(cd.status).toBe('idle')
    dispose()
  })

  it('fields are reactive: triggers and counts down', async () => {
    const onResend = vi.fn()
    const seen: string[] = []
    const { cd, dispose } = createRoot(dispose => {
      const cd = createCooldown({ storageKey: 'otp', storage: createMemoryStorage(), duration: 5, onResend })
      createEffect(() => seen.push(`${cd.status}:${cd.remaining}`))
      return { cd, dispose }
    })
    await cd.trigger()
    expect(onResend).toHaveBeenCalledTimes(1)
    expect(cd.remaining).toBe(5)
    vi.advanceTimersByTime(2_000)
    expect(seen.at(-1)).toBe('counting:3')
    vi.advanceTimersByTime(3_000)
    expect(seen.at(-1)).toBe('ready:0')
    expect(cd.snapshot().canResend).toBe(true)
    expect(Object.keys(cd)).toContain('status')
    dispose()
  })

  it('serverState renders the cookie state first', () => {
    const cooldown = { startedAt: 1_000_000, endsAt: 1_020_000, attempt: 1 }
    const storage = createMemoryStorage()
    storage.set('otp', cooldown)
    vi.setSystemTime(1_002_000)
    let first = 0
    const { cd, dispose } = createRoot(dispose => {
      const cd = createCooldown({ storageKey: 'otp', storage, serverState: { cooldown, now: 1_000_000 } })
      first = cd.remaining
      return { cd, dispose }
    })
    expect(first).toBe(20)
    expect(cd.remaining).toBe(18)
    dispose()
  })

  it('dispose stops listening', () => {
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
    const dispose = createRoot(dispose => {
      createCooldown({ storageKey: 'otp', storage })
      return dispose
    })
    expect(active).toBe(1)
    dispose()
    expect(active).toBe(0)
  })
})

describe('solid: createCooldownProgress', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  it('follows the clock, then stays at 1', () => {
    const { progress, dispose } = createRoot(dispose => {
      const cd = createCooldown({ storageKey: 'p', storage: createMemoryStorage(), duration: 10, autoStart: true })
      return { progress: createCooldownProgress(cd), dispose }
    })
    expect(progress()).toBe(0)
    vi.advanceTimersByTime(5_000)
    expect(progress()).toBeCloseTo(0.5, 1)
    vi.advanceTimersByTime(6_000)
    expect(progress()).toBe(1)
    dispose()
  })
})

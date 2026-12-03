import { createCooldownStore, createMemoryStorage } from '../src/core'

function setVisibility(state: 'hidden' | 'visible') {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('createCooldownStore', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => {
    vi.useRealTimers()
    setVisibility('visible')
  })

  it('idle → loading → counting → ready', async () => {
    let resolve!: () => void
    const onResend = vi.fn(() => new Promise<void>(r => (resolve = r)))
    const onReady = vi.fn()
    const store = createCooldownStore({
      storageKey: 'k',
      storage: createMemoryStorage(),
      duration: 3,
      onResend,
      onReady,
    })
    store.subscribe(() => {})

    expect(store.getSnapshot().status).toBe('idle')
    const p = store.trigger()
    expect(store.getSnapshot().status).toBe('loading')
    expect(store.getSnapshot().canResend).toBe(false)
    resolve()
    await p

    expect(store.getSnapshot()).toMatchObject({ status: 'counting', remaining: 3, attempt: 1 })
    vi.advanceTimersByTime(1000)
    expect(store.getSnapshot().remaining).toBe(2)
    vi.advanceTimersByTime(2000)
    expect(store.getSnapshot()).toMatchObject({ status: 'ready', canResend: true })
    expect(onReady).toHaveBeenCalledTimes(1)
  })

  it('ignores triggers while counting or loading', async () => {
    const onResend = vi.fn()
    const store = createCooldownStore({ storageKey: 'k', storage: createMemoryStorage(), onResend })
    store.subscribe(() => {})
    await Promise.all([store.trigger(), store.trigger()])
    expect(await store.trigger()).toBe(false)
    expect(onResend).toHaveBeenCalledTimes(1)
  })

  it('survives a reload: a new store reads the same endsAt', async () => {
    const storage = createMemoryStorage()
    const a = createCooldownStore({ storageKey: 'k', storage, duration: 30 })
    a.start()
    vi.setSystemTime(1_000_000 + 12_000) // 12s later, new page load
    const b = createCooldownStore({ storageKey: 'k', storage, duration: 30 })
    expect(b.getSnapshot()).toMatchObject({ status: 'counting', remaining: 18 })
  })

  it('does not drift: remaining follows the wall clock, not tick count', () => {
    const store = createCooldownStore({ storageKey: 'k', storage: createMemoryStorage(), duration: 10 })
    store.subscribe(() => {})
    store.start()
    // Simulate a throttled tab: time jumps 7s but no timer ran.
    vi.setSystemTime(1_000_000 + 7_000)
    setVisibility('visible')
    expect(store.getSnapshot().remaining).toBe(3)
  })

  it('hidden tab keeps counting real time and only wakes up at the end', () => {
    const listener = vi.fn()
    const store = createCooldownStore({ storageKey: 'k', storage: createMemoryStorage(), duration: 10 })
    store.subscribe(listener)
    store.start()
    setVisibility('hidden')
    listener.mockClear()
    vi.advanceTimersByTime(9_000)
    expect(listener).not.toHaveBeenCalled() // no per-second renders
    vi.advanceTimersByTime(1_000)
    expect(store.getSnapshot().status).toBe('ready')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('backoff per attempt and maxAttempts', async () => {
    const store = createCooldownStore({
      storageKey: 'k',
      storage: createMemoryStorage(),
      duration: [5, 10],
      maxAttempts: 3,
      onResend: () => {},
    })
    store.subscribe(() => {})
    await store.trigger()
    expect(store.getSnapshot()).toMatchObject({ remaining: 5, attemptsLeft: 2 })
    vi.advanceTimersByTime(5_000)
    await store.trigger()
    expect(store.getSnapshot().remaining).toBe(10)
    vi.advanceTimersByTime(10_000)
    await store.trigger()
    expect(store.getSnapshot()).toMatchObject({ remaining: 10, attemptsLeft: 0 })
    vi.advanceTimersByTime(10_000)
    expect(store.getSnapshot()).toMatchObject({ status: 'exhausted', canResend: false })
  })

  it('server result overrides the duration (429 Retry-After)', async () => {
    const store = createCooldownStore({
      storageKey: 'k',
      storage: createMemoryStorage(),
      duration: 30,
      onResend: () => ({ retryAfter: 90 }),
    })
    await store.trigger()
    expect(store.getSnapshot().remaining).toBe(90)
  })

  it('onResend error → status error, can retry immediately, no attempt counted', async () => {
    const onError = vi.fn()
    const store = createCooldownStore({
      storageKey: 'k',
      storage: createMemoryStorage(),
      onResend: () => Promise.reject(new Error('boom')),
      onError,
    })
    expect(await store.trigger()).toBe(false)
    expect(store.getSnapshot()).toMatchObject({ status: 'error', canResend: true, attempt: 0 })
    expect(onError).toHaveBeenCalledWith(expect.any(Error))
  })

  it('two stores with the same key stay in sync', () => {
    const storage = createMemoryStorage()
    const a = createCooldownStore({ storageKey: 'k', storage })
    const b = createCooldownStore({ storageKey: 'k', storage })
    b.subscribe(() => {})
    a.start()
    expect(b.getSnapshot().status).toBe('counting')
  })

  it('persisted state expires after expiresAfter', () => {
    const storage = createMemoryStorage()
    createCooldownStore({ storageKey: 'k', storage, duration: 10, expiresAfter: 60 }).start()
    vi.setSystemTime(1_000_000 + 10_000 + 61_000)
    const s = createCooldownStore({ storageKey: 'k', storage, duration: 10, expiresAfter: 60 })
    expect(s.getSnapshot()).toMatchObject({ status: 'idle', attempt: 0 })
  })

  it('autoStart only when nothing is persisted', () => {
    const storage = createMemoryStorage()
    const a = createCooldownStore({ storageKey: 'k', storage, duration: 10, autoStart: true })
    expect(a.getSnapshot()).toMatchObject({ status: 'counting', attempt: 1 })
    vi.setSystemTime(1_000_000 + 4_000)
    const b = createCooldownStore({ storageKey: 'k', storage, duration: 10, autoStart: true })
    expect(b.getSnapshot()).toMatchObject({ remaining: 6, attempt: 1 })
  })

  it('two autoStart stores with the same key start a single cooldown', () => {
    const storage = createMemoryStorage()
    const opts = { storageKey: 'k', storage, duration: 10, autoStart: true }
    const a = createCooldownStore(opts)
    const b = createCooldownStore(opts)
    a.subscribe(() => {})
    b.subscribe(() => {})
    expect(a.getSnapshot()).toMatchObject({ status: 'counting', attempt: 1, remaining: 10 })
    expect(b.getSnapshot()).toEqual(a.getSnapshot())

    // A third one mounting later joins the running cooldown, it doesn't restart it
    vi.advanceTimersByTime(4_000)
    const c = createCooldownStore(opts)
    expect(c.getSnapshot()).toMatchObject({ remaining: 6, attempt: 1, endsAt: a.getSnapshot().endsAt })

    vi.advanceTimersByTime(6_000)
    expect(a.getSnapshot().status).toBe('ready')
    expect(b.getSnapshot().status).toBe('ready')
  })

  it('clock moved backwards mid-cooldown: capped, and still counts down', () => {
    const storage = createMemoryStorage()
    const store = createCooldownStore({ storageKey: 'k', storage, duration: 10 })
    store.subscribe(() => {})
    store.start()
    vi.advanceTimersByTime(3_000)
    expect(store.getSnapshot().remaining).toBe(7)

    // The system clock jumps one hour back (manual change, NTP correction…)
    vi.setSystemTime(Date.now() - 3_600_000)
    setVisibility('visible')
    expect(store.getSnapshot()).toMatchObject({ status: 'counting' })
    expect(store.getSnapshot().remaining).toBeLessThanOrEqual(10)

    // …and must not stay frozen until the clock catches up again
    vi.advanceTimersByTime(10_000)
    expect(store.getSnapshot().status).toBe('ready')
  })

  it('reset forgets everything', () => {
    const store = createCooldownStore({ storageKey: 'k', storage: createMemoryStorage() })
    store.start()
    store.reset()
    expect(store.getSnapshot()).toMatchObject({ status: 'idle', attempt: 0 })
  })
})

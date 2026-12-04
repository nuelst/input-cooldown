import { createMemoryStorage, type CooldownSnapshot } from '../src/core'
import { cooldown, progress } from '../src/svelte'

const tick = () => new Promise<void>(r => queueMicrotask(r))

describe('svelte: cooldown()', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  it('follows the store contract: sync first value, then the real state after a microtask', async () => {
    const cd = cooldown({ storageKey: 'otp', storage: createMemoryStorage(), duration: 5 })
    const seen: string[] = []
    const off = cd.subscribe(s => seen.push(s.status))
    expect(seen).toEqual(['hydrating']) // called synchronously
    await tick()
    expect(seen).toEqual(['hydrating', 'idle'])
    off()
  })

  it('serverState is the first value, then the live clock', async () => {
    const cooldown_ = { startedAt: 1_000_000, endsAt: 1_020_000, attempt: 1 }
    const storage = createMemoryStorage()
    storage.set('otp', cooldown_)
    vi.setSystemTime(1_002_000)
    const cd = cooldown({ storageKey: 'otp', storage, serverState: { cooldown: cooldown_, now: 1_000_000 } })
    const values: number[] = []
    cd.subscribe(s => values.push(s.remaining))
    expect(values).toEqual([20])
    await tick()
    expect(values).toEqual([20, 18])
  })

  it('triggers, counts down, and several subscribers share it', async () => {
    const onResend = vi.fn()
    const cd = cooldown({ storageKey: 'otp', storage: createMemoryStorage(), duration: 5, onResend })
    let a!: CooldownSnapshot
    let b!: CooldownSnapshot
    const offA = cd.subscribe(s => (a = s))
    const offB = cd.subscribe(s => (b = s))
    await tick()
    await cd.trigger()
    expect(onResend).toHaveBeenCalledTimes(1)
    expect(a).toMatchObject({ status: 'counting', remaining: 5 })
    vi.advanceTimersByTime(2_000)
    expect(a.remaining).toBe(3)
    expect(b).toBe(a)
    offA()
    offB()
  })

  it('the last unsubscribe stops the timers', async () => {
    const cd = cooldown({ storageKey: 'otp', storage: createMemoryStorage(), duration: 5 })
    const run = vi.fn()
    const off = cd.subscribe(run)
    await tick()
    cd.start()
    off()
    run.mockClear()
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(5_000)
    expect(run).not.toHaveBeenCalled()
  })

  it('unsubscribing before the microtask never connects', async () => {
    const storage = createMemoryStorage()
    const subscribe = vi.spyOn(storage, 'subscribe')
    const cd = cooldown({ storageKey: 'otp', storage })
    cd.subscribe(() => {})()
    await tick()
    expect(subscribe).not.toHaveBeenCalled()
  })
})

describe('svelte: progress()', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
  })
  afterEach(() => vi.useRealTimers())

  it('starts from the snapshot, then follows the clock', async () => {
    const storage = createMemoryStorage()
    const state = { startedAt: 1_000_000, endsAt: 1_010_000, attempt: 1 }
    storage.set('p', state)
    vi.setSystemTime(1_005_000)
    const cd = cooldown({ storageKey: 'p', storage, serverState: { cooldown: state, now: 1_002_000 } })
    const p = progress(cd)
    const values: number[] = []
    const off = p.subscribe(v => values.push(v))
    expect(values).toHaveLength(1)
    expect(values[0]).toBeCloseTo(0.2, 5) // from the server snapshot: 8s of 10 left
    await tick()
    await tick()
    expect(values.at(-1)).toBeCloseTo(0.5, 2)
    vi.advanceTimersByTime(6_000)
    expect(values.at(-1)).toBe(1)
    off()
  })

  it('is 1 when not counting', () => {
    const cd = cooldown({ storageKey: 'idle', storage: createMemoryStorage() })
    let v = 0
    progress(cd).subscribe(x => (v = x))()
    expect(v).toBe(1)
  })
})

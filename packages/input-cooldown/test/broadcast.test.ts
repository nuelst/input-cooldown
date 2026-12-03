import { createCooldownStore, createLocalStorage, createMemoryStorage, withBroadcast } from '../src/core'

/** In-memory BroadcastChannel: delivers to every other instance with the same name, async. */
class FakeChannel {
  static all = new Set<FakeChannel>()
  onmessage: ((e: { data: unknown }) => void) | null = null
  posted = 0
  constructor(public name: string) {
    FakeChannel.all.add(this)
  }
  postMessage(data: unknown) {
    this.posted++
    for (const other of FakeChannel.all) {
      if (other !== this && other.name === this.name) queueMicrotask(() => other.onmessage?.({ data }))
    }
  }
  close() {
    FakeChannel.all.delete(this)
  }
}

const flush = () => new Promise(r => setTimeout(r, 0))

describe('withBroadcast', () => {
  beforeEach(() => {
    FakeChannel.all.clear()
    vi.stubGlobal('BroadcastChannel', FakeChannel)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('syncs memory storage between two "tabs"', async () => {
    const tabA = withBroadcast(createMemoryStorage())
    const tabB = withBroadcast(createMemoryStorage())
    const a = createCooldownStore({ storageKey: 'otp', storage: tabA, duration: 30 })
    const b = createCooldownStore({ storageKey: 'otp', storage: tabB, duration: 30 })
    const onB = vi.fn()
    a.subscribe(() => {})
    b.subscribe(onB)

    a.start()
    await flush()
    expect(b.getSnapshot()).toMatchObject({ status: 'counting', attempt: 1 })
    expect(b.getSnapshot().endsAt).toBe(a.getSnapshot().endsAt)
    expect(onB).toHaveBeenCalled()

    b.reset()
    await flush()
    expect(a.getSnapshot()).toMatchObject({ status: 'idle', attempt: 0 })
  })

  it('does not echo messages back', async () => {
    const tabA = withBroadcast(createMemoryStorage())
    const tabB = withBroadcast(createMemoryStorage())
    tabA.subscribe!('k', () => {})
    tabB.subscribe!('k', () => {})
    tabA.set('k', { startedAt: 1, endsAt: 2, attempt: 1 })
    await flush()
    await flush()
    const [chA, chB] = [...FakeChannel.all]
    expect(chA!.posted).toBe(1)
    expect(chB!.posted).toBe(0)
    expect(tabB.get('k')).toEqual({ startedAt: 1, endsAt: 2, attempt: 1 })
  })

  it('works with storages that have no subscribe of their own', async () => {
    const data = new Map()
    const bare = { get: (k: string) => data.get(k) ?? null, set: (k: string, v: unknown) => data.set(k, v), remove: (k: string) => data.delete(k) }
    const tabA = withBroadcast(bare as never)
    const tabB = withBroadcast({ ...bare, set: () => {}, remove: () => {} } as never)
    const cb = vi.fn()
    tabB.subscribe!('k', cb)
    tabA.set('k', { startedAt: 1, endsAt: 2, attempt: 1 })
    await flush()
    expect(cb).toHaveBeenCalledTimes(1)
  })

  it('opens the channel lazily and returns the storage as is without BroadcastChannel', () => {
    const storage = createLocalStorage('t:')
    withBroadcast(storage)
    expect(FakeChannel.all.size).toBe(0)
    vi.stubGlobal('BroadcastChannel', undefined)
    expect(withBroadcast(storage)).toBe(storage)
  })
})

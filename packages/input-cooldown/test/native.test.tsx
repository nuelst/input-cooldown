// react-native is aliased to test/stubs/react-native.ts (vitest.config.ts).
import { act, render, screen } from '@testing-library/react'
import * as React from 'react'
import { AccessibilityInfo, AppState } from 'react-native'

import {
  createAsyncStorage,
  useCooldown,
  useCooldownAnnouncer,
  type AsyncStorageLike,
} from '../src/native'

type StubAppState = typeof AppState & { __set(state: string): void; __listeners: Set<unknown> }
const appState = AppState as StubAppState

function fakeAsyncStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  let release!: () => void
  const gate = new Promise<void>(r => (release = r))
  const storage: AsyncStorageLike = {
    getItem: async key => {
      await gate
      return data.get(key) ?? null
    },
    setItem: async (key, value) => void data.set(key, value),
    removeItem: async key => void data.delete(key),
  }
  return { storage, data, release }
}

describe('native: createAsyncStorage', () => {
  it('pending until loaded, then the stored value; writes are immediate', async () => {
    const saved = { startedAt: 1, endsAt: 2, attempt: 3 }
    const { storage, data, release } = fakeAsyncStorage({ 'input-cooldown:k': JSON.stringify(saved) })
    const adapter = createAsyncStorage(storage)
    const loaded = vi.fn()
    adapter.subscribe!('k', loaded)

    expect(adapter.pending!('k')).toBe(true)
    expect(adapter.get('k')).toBeNull()
    release()
    await vi.waitFor(() => expect(loaded).toHaveBeenCalledTimes(1))
    expect(adapter.pending!('k')).toBe(false)
    expect(adapter.get('k')).toEqual(saved)

    adapter.set('k', { startedAt: 5, endsAt: 6, attempt: 1 })
    expect(adapter.get('k')).toEqual({ startedAt: 5, endsAt: 6, attempt: 1 })
    await Promise.resolve()
    expect(JSON.parse(data.get('input-cooldown:k')!)).toEqual({ startedAt: 5, endsAt: 6, attempt: 1 })
    adapter.remove('k')
    expect(adapter.get('k')).toBeNull()
  })

  it('a write while loading wins; bad JSON and read errors count as empty', async () => {
    const { storage, release } = fakeAsyncStorage({ 'input-cooldown:k': '{"startedAt":1,"endsAt":2,"attempt":1}', 'input-cooldown:bad': '{nope' })
    const adapter = createAsyncStorage(storage)
    adapter.get('k')
    adapter.set('k', { startedAt: 9, endsAt: 10, attempt: 2 })
    adapter.get('bad')
    release()
    await vi.waitFor(() => expect(adapter.pending!('bad')).toBe(false))
    expect(adapter.get('k')).toEqual({ startedAt: 9, endsAt: 10, attempt: 2 })
    expect(adapter.get('bad')).toBeNull()

    const failing = createAsyncStorage({ ...storage, getItem: () => Promise.reject(new Error('io')) })
    failing.get('x')
    await vi.waitFor(() => expect(failing.pending!('x')).toBe(false))
    expect(failing.get('x')).toBeNull()
  })
})

describe('native: useCooldown', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    vi.setSystemTime(1_000_000)
    appState.currentState = 'active'
  })
  afterEach(() => vi.useRealTimers())

  function View({ storage, autoStart }: { storage?: ReturnType<typeof createAsyncStorage>; autoStart?: boolean }) {
    const cd = useCooldown({ storageKey: 'otp', storage, duration: 10, autoStart })
    useCooldownAnnouncer(cd)
    return <i data-testid="v">{`${cd.status}:${cd.remaining}:${cd.attempt}`}</i>
  }
  const text = () => screen.getByTestId('v').textContent

  it('hydrating while AsyncStorage loads, then the restored cooldown', async () => {
    const { storage, release } = fakeAsyncStorage({
      'input-cooldown:otp': JSON.stringify({ startedAt: 1_000_000, endsAt: 1_006_000, attempt: 2 }),
    })
    const view = render(<View storage={createAsyncStorage(storage)} autoStart />)
    expect(text()).toBe('hydrating:0:0')
    await act(async () => release())
    await vi.waitFor(() => expect(text()).toBe('counting:6:2')) // restored, autoStart didn't restart it
    view.unmount()
  })

  it('autoStart runs once an empty key has loaded', async () => {
    const { storage, release } = fakeAsyncStorage()
    const view = render(<View storage={createAsyncStorage(storage)} autoStart />)
    expect(text()).toBe('hydrating:0:0')
    await act(async () => release())
    await vi.waitFor(() => expect(text()).toBe('counting:10:1'))
    view.unmount()
  })

  it('listens to AppState and stops when unmounted', () => {
    const view = render(<View autoStart />)
    expect(appState.__listeners.size).toBe(1)
    act(() => appState.__set('background'))
    act(() => vi.advanceTimersByTime(4_000))
    expect(text()).toBe('counting:10:1') // no renders in the background
    act(() => appState.__set('active'))
    expect(text()).toBe('counting:6:1') // caught up on return
    view.unmount()
    expect(appState.__listeners.size).toBe(0)
  })

  it('announces status changes with AccessibilityInfo, silent when leaving hydrating', async () => {
    const announce = vi.spyOn(AccessibilityInfo, 'announceForAccessibility')
    const { storage, release } = fakeAsyncStorage()
    const view = render(<View storage={createAsyncStorage(storage)} autoStart />)
    await act(async () => release())
    await vi.waitFor(() => expect(text()).toBe('counting:10:1'))
    expect(announce).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(10_000))
    expect(announce).toHaveBeenCalledTimes(1)
    expect(announce).toHaveBeenCalledWith('You can request a new code now.')
    view.unmount()
  })
})

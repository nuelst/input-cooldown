import {
  createAnnouncer,
  initialProgress,
  triggerAttributes,
  watchProgress,
  type CooldownSnapshot,
} from '../src/core'

const base: CooldownSnapshot = {
  status: 'idle',
  remaining: 0,
  endsAt: null,
  startedAt: null,
  attempt: 0,
  attemptsLeft: null,
  canResend: true,
  error: undefined,
}
const snap = (over: Partial<CooldownSnapshot>) => ({ ...base, ...over })

describe('triggerAttributes', () => {
  it('idle: only data-state', () => {
    expect(triggerAttributes(base)).toEqual({
      'aria-disabled': undefined,
      'aria-busy': undefined,
      'data-state': 'idle',
      'data-remaining': undefined,
    })
  })
  it('counting: blocked with the seconds left', () => {
    expect(triggerAttributes(snap({ status: 'counting', remaining: 7, canResend: false }))).toMatchObject({
      'aria-disabled': true,
      'data-remaining': 7,
    })
  })
  it('loading is busy; disabled blocks', () => {
    expect(triggerAttributes(snap({ status: 'loading', canResend: false }))['aria-busy']).toBe(true)
    expect(triggerAttributes(base, { disabled: true })['aria-disabled']).toBe(true)
  })
})

describe('createAnnouncer', () => {
  it('speaks only on status changes, never on the first call or after hydrating', () => {
    const announce = createAnnouncer()
    expect(announce(snap({ status: 'hydrating' }))).toBeNull()
    expect(announce(snap({ status: 'counting', remaining: 9 }))).toBeNull() // leaving hydrating
    expect(announce(snap({ status: 'counting', remaining: 8 }))).toBeNull() // same status
    expect(announce(snap({ status: 'ready' }))).toBe('You can request a new code now.')
    expect(announce(snap({ status: 'counting', remaining: 30 }))).toContain('30 seconds')
  })
  it('takes custom messages, and null stays silent', () => {
    const announce = createAnnouncer({ ready: 'Pronto', counting: null })
    announce(base)
    expect(announce(snap({ status: 'counting' }))).toBeNull()
    expect(announce(snap({ status: 'ready' }))).toBe('Pronto')
    expect(announce(snap({ status: 'error' }), { error: s => `falhou (${s.status})` })).toBe('falhou (error)')
  })
})

describe('progress', () => {
  it('initialProgress comes from the snapshot only', () => {
    expect(initialProgress(base)).toBe(1)
    expect(initialProgress(snap({ status: 'counting', remaining: 5, startedAt: 0, endsAt: 20_000 }))).toBe(0.75)
  })

  it('watchProgress runs every frame until 1, and stops', () => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
    const frames: number[] = []
    const stop = watchProgress({ startedAt: 0, endsAt: 1_000 }, p => frames.push(p))
    expect(frames).toEqual([0])
    vi.advanceTimersByTime(500)
    expect(frames.at(-1)).toBeCloseTo(0.5, 1)
    vi.advanceTimersByTime(600)
    expect(frames.at(-1)).toBe(1)
    const count = frames.length
    vi.advanceTimersByTime(500)
    expect(frames.length).toBe(count) // stopped by itself at 1
    stop()

    const other: number[] = []
    const stop2 = watchProgress({ startedAt: 2_000, endsAt: 10_000 }, p => other.push(p))
    stop2()
    vi.advanceTimersByTime(1_000)
    expect(other).toHaveLength(1)
    vi.useRealTimers()
  })
})

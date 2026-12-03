import { durationFor, formatRemaining, nextTickDelay, progressAt, remainingMs } from '../src/core'

describe('time helpers', () => {
  it('durationFor: fixed and backoff', () => {
    expect(durationFor(30, 1)).toBe(30)
    expect(durationFor([30, 60, 120], 1)).toBe(30)
    expect(durationFor([30, 60, 120], 2)).toBe(60)
    expect(durationFor([30, 60, 120], 9)).toBe(120)
  })

  it('remainingMs clamps when the clock goes backwards', () => {
    const state = { startedAt: 10_000, endsAt: 40_000, attempt: 1 }
    expect(remainingMs(state, 20_000)).toBe(20_000)
    expect(remainingMs(state, 0)).toBe(30_000) // clock moved back
    expect(remainingMs(state, 50_000)).toBe(0)
  })

  it('nextTickDelay aligns to the next whole second, or the end when hidden', () => {
    expect(nextTickDelay(4300, false)).toBe(300)
    expect(nextTickDelay(4000, false)).toBe(1000)
    expect(nextTickDelay(4300, true)).toBe(4300)
  })

  it('progressAt: elapsed fraction, clamped', () => {
    const state = { startedAt: 10_000, endsAt: 20_000 }
    expect(progressAt(state, 10_000)).toBe(0)
    expect(progressAt(state, 15_000)).toBe(0.5)
    expect(progressAt(state, 25_000)).toBe(1)
    expect(progressAt(state, 0)).toBe(0) // clock moved back
    expect(progressAt({ startedAt: 5, endsAt: 5 }, 5)).toBe(1)
  })

  it('formatRemaining', () => {
    expect(formatRemaining(75)).toBe('1:15')
    expect(formatRemaining(9)).toBe('0:09')
  })
})

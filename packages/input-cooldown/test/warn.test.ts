import { createCooldownStore, createMemoryStorage } from '../src/core'
import { resetWarnings } from '../src/core/warn'

describe('development warnings', () => {
  let warn: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    resetWarnings()
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => vi.unstubAllEnvs())

  it('empty storageKey', () => {
    createCooldownStore({ storageKey: ' ', storage: createMemoryStorage() })
    createCooldownStore({ storageKey: '', storage: createMemoryStorage() })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toMatch(/storageKey is empty/)
  })

  it('backoff steps that maxAttempts never reaches', () => {
    createCooldownStore({ storageKey: 'a', storage: createMemoryStorage(), duration: [30, 60, 120], maxAttempts: 2 })
    expect(warn.mock.calls[0]![0]).toMatch(/last 1 are never used/)
    // More attempts than steps is fine: the last step repeats
    warn.mockClear()
    createCooldownStore({ storageKey: 'b', storage: createMemoryStorage(), duration: [30, 60], maxAttempts: 5 })
    expect(warn).not.toHaveBeenCalled()
  })

  it('same key, same storage, different options', () => {
    const storage = createMemoryStorage()
    createCooldownStore({ storageKey: 'otp', storage, duration: 30 })
    createCooldownStore({ storageKey: 'otp', storage, duration: 30 })
    expect(warn).not.toHaveBeenCalled()

    createCooldownStore({ storageKey: 'otp', storage, duration: 60 })
    createCooldownStore({ storageKey: 'otp', storage, duration: 90 })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]![0]).toMatch(/"otp" is used with different/)

    // Another storage is another state: no warning
    createCooldownStore({ storageKey: 'otp', storage: createMemoryStorage(), duration: 10 })
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('silent in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    createCooldownStore({ storageKey: '', storage: createMemoryStorage() })
    expect(warn).not.toHaveBeenCalled()
  })
})

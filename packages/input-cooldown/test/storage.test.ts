import { createLocalStorage, createMemoryStorage } from '../src/core'

const value = { startedAt: 1, endsAt: 2, attempt: 1 }

describe('storage', () => {
  beforeEach(() => localStorage.clear())

  it('localStorage round-trip', () => {
    const s = createLocalStorage('t:')
    s.set('k', value)
    expect(JSON.parse(localStorage.getItem('t:k')!)).toEqual(value)
    expect(s.get('k')).toEqual(value)
    s.remove('k')
    expect(s.get('k')).toBeNull()
  })

  it('ignores corrupted data', () => {
    localStorage.setItem('t:k', '{nope')
    expect(createLocalStorage('t:').get('k')).toBeNull()
    localStorage.setItem('t:k', '{"endsAt":"x"}')
    expect(createLocalStorage('t:').get('k')).toBeNull()
  })

  it('falls back to memory when localStorage throws', () => {
    const s = createLocalStorage('t:')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    expect(() => s.set('k', value)).not.toThrow()
    expect(s.get('k')).toEqual(value)
  })

  it('notifies on other tabs via the storage event', () => {
    const s = createLocalStorage('t:')
    const cb = vi.fn()
    const off = s.subscribe!('k', cb)
    window.dispatchEvent(new StorageEvent('storage', { key: 't:other' }))
    expect(cb).not.toHaveBeenCalled()
    window.dispatchEvent(new StorageEvent('storage', { key: 't:k' }))
    expect(cb).toHaveBeenCalledTimes(1)
    off()
    window.dispatchEvent(new StorageEvent('storage', { key: 't:k' }))
    expect(cb).toHaveBeenCalledTimes(1)
  })

  it('memory storage notifies same-page subscribers', () => {
    const s = createMemoryStorage()
    const cb = vi.fn()
    s.subscribe!('k', cb)
    s.set('k', value)
    expect(cb).toHaveBeenCalledTimes(1)
  })
})

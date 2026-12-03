import { formatDuration } from '../src/core'

describe('formatDuration', () => {
  it('uses Intl.DurationFormat when available', () => {
    expect(formatDuration(65, { locale: 'en' })).toBe('1 min, 5 sec')
    expect(formatDuration(65, { locale: 'pt-PT' })).toBe('1 min e 5 s')
    expect(formatDuration(65, { locale: 'zh-Hans' })).toBe('1分钟5秒')
    expect(formatDuration(9, { locale: 'en', style: 'long' })).toBe('9 seconds')
    expect(formatDuration(9, { locale: 'en', style: 'narrow' })).toBe('9s')
  })

  it('leaves zero units out, but never returns an empty string', () => {
    expect(formatDuration(120, { locale: 'en' })).toBe('2 min')
    expect(formatDuration(3_605, { locale: 'en' })).toBe('1 hr, 5 sec')
    expect(formatDuration(0, { locale: 'en' })).toBe('0 sec')
    expect(formatDuration(4.2, { locale: 'en' })).toBe('5 sec') // rounds up, like remaining
  })

  it('falls back to Intl.NumberFormat units', () => {
    const intl = Intl as unknown as { DurationFormat?: unknown }
    const original = intl.DurationFormat
    delete intl.DurationFormat
    try {
      expect(formatDuration(65, { locale: 'en' })).toBe('1 min 5 sec')
      expect(formatDuration(65, { locale: 'en', style: 'long' })).toBe('1 minute 5 seconds')
      expect(formatDuration(0, { locale: 'pt-PT' })).toBe('0 s')
    } finally {
      intl.DurationFormat = original
    }
  })
})

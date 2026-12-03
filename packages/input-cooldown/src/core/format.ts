export interface FormatDurationOptions {
  /** BCP 47 locale, e.g. 'pt-PT'. Default: the runtime's locale. */
  locale?: string | readonly string[]
  /** 'long' → "1 minute, 5 seconds", 'short' → "1 min, 5 sec" (default), 'narrow' → "1m 5s". */
  style?: 'long' | 'short' | 'narrow'
}

// Intl.DurationFormat isn't in TypeScript's lib yet.
interface DurationFormatLike {
  format(duration: { hours?: number; minutes?: number; seconds?: number }): string
}
type DurationFormatConstructor = new (
  locale?: string | readonly string[],
  options?: { style?: string; secondsDisplay?: 'always' | 'auto' },
) => DurationFormatLike

/**
 * Localised remaining time, e.g. "1 min, 5 sec" in English or "1 min e 5 s"
 * in Portuguese. Uses Intl.DurationFormat when the runtime has it and falls
 * back to Intl.NumberFormat units. Zero units are left out.
 *
 *   <Cooldown.Value format={s => formatDuration(s, { locale: 'pt-PT' })} />
 */
export function formatDuration(
  seconds: number,
  options: FormatDurationOptions = {},
): string {
  const { locale, style = 'short' } = options
  const total = Math.max(0, Math.ceil(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60

  const DurationFormat = (Intl as unknown as { DurationFormat?: DurationFormatConstructor })
    .DurationFormat
  if (DurationFormat) {
    const duration: { hours?: number; minutes?: number; seconds?: number } = {}
    if (hours) duration.hours = hours
    if (minutes) duration.minutes = minutes
    if (secs || total === 0) duration.seconds = secs
    return new DurationFormat(locale, {
      style,
      // Without this, a zero duration formats as an empty string
      secondsDisplay: total === 0 ? 'always' : 'auto',
    }).format(duration)
  }

  const unit = (value: number, name: 'hour' | 'minute' | 'second') =>
    new Intl.NumberFormat(locale as string | string[] | undefined, {
      style: 'unit',
      unit: name,
      unitDisplay: style,
    }).format(value)
  const parts: string[] = []
  if (hours) parts.push(unit(hours, 'hour'))
  if (minutes) parts.push(unit(minutes, 'minute'))
  if (secs || total === 0) parts.push(unit(secs, 'second'))
  return parts.join(' ')
}

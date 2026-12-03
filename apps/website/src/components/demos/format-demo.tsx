'use client'

import { Cooldown, createMemoryStorage, formatDuration, formatRemaining } from 'input-cooldown'
import { useLocale } from 'next-intl'

import { htmlLang, type Locale } from '@/i18n/routing'

const storage = createMemoryStorage()

/** The same cooldown, formatted as m:ss and with formatDuration in the page's language. */
export function FormatDemo() {
  const locale = htmlLang[useLocale() as Locale]
  return (
    <Cooldown.Root storageKey="format-demo" storage={storage} duration={75}>
      {cd => (
        <div className="my-6 grid gap-3 rounded-xl border border-line bg-subtle p-4 font-mono text-sm sm:grid-cols-[auto_1fr_1fr] sm:items-center">
          <Cooldown.Trigger className="btn">{cd.status === 'counting' ? '…' : '▶ 75 s'}</Cooldown.Trigger>
          <div>
            <div className="text-faint">formatRemaining</div>
            <Cooldown.Value className="text-fg" format={formatRemaining} />
          </div>
          <div>
            <div className="text-faint">{`formatDuration · ${locale}`}</div>
            <Cooldown.Value className="text-fg" format={s => formatDuration(s, { locale })} />
          </div>
        </div>
      )}
    </Cooldown.Root>
  )
}

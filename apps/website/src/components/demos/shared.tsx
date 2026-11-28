'use client'

import type { ReactNode } from 'react'

export type ServerMode = 'ok' | '429' | 'error'

/** Fake API: waits, then succeeds, rate-limits or fails. */
export async function fakeSend(mode: ServerMode = 'ok', retryAfter = 20) {
  await new Promise(r => setTimeout(r, 650))
  if (mode === 'error') throw new Error('Network error')
  if (mode === '429') return { retryAfter }
  return undefined
}

/** Option chips + live preview + code that follows the selected option. */
export function Demo<K extends string>({
  options,
  value,
  onChange,
  code,
  children,
  label,
}: {
  options: { value: K; label: string }[]
  value: K
  onChange: (v: K) => void
  code: Record<K, string>
  children: ReactNode
  label: string
}) {
  return (
    <div className="demo">
      <div className="chips" role="radiogroup" aria-label={label}>
        {options.map(o => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className="chip"
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="demo-preview">{children}</div>
      <div className="code">
        <div className="code-body" dangerouslySetInnerHTML={{ __html: code[value] }} />
      </div>
    </div>
  )
}

export function StatusPill({ status }: { status: string }) {
  return (
    <span className="status-pill" data-state={status}>
      {status}
    </span>
  )
}

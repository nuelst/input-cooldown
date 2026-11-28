'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

export function CopyButton({ value }: { value: string }) {
  const t = useTranslations('code')
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="copy"
      aria-label={copied ? t('copied') : t('copy')}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          // clipboard blocked: nothing to do
        }
      }}
    >
      {copied ? (
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
          <path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
          <rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}
    </button>
  )
}

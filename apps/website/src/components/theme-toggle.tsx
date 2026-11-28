'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark' | 'system'
const STORAGE_KEY = 'theme'

function apply(theme: Theme) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
}

/** Runs before paint (inlined in <head>) to avoid a flash of the wrong theme. */
export const themeScript = `try{var t=localStorage.getItem('${STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`

export function ThemeToggle() {
  const t = useTranslations('header')
  const [theme, setTheme] = useState<Theme>('system')

  useEffect(() => {
    try {
      const t = localStorage.getItem(STORAGE_KEY)
      if (t === 'light' || t === 'dark') setTheme(t)
    } catch {
      // storage blocked
    }
  }, [])

  const options: Theme[] = ['light', 'system', 'dark']
  return (
    <div className="theme-toggle" role="radiogroup" aria-label={t('theme')}>
      {options.map(o => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={theme === o}
          title={t(o)}
          aria-label={t(o)}
          onClick={() => {
            setTheme(o)
            apply(o)
            try {
              if (o === 'system') localStorage.removeItem(STORAGE_KEY)
              else localStorage.setItem(STORAGE_KEY, o)
            } catch {
              // storage blocked
            }
          }}
        >
          {o === 'light' ? <SunIcon /> : o === 'dark' ? <MoonIcon /> : <SystemIcon />}
        </button>
      ))}
    </div>
  )
}

const iconProps = {
  viewBox: '0 0 24 24',
  width: 14,
  height: 14,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  'aria-hidden': true,
} as const

function SunIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}
function MoonIcon() {
  return (
    <svg {...iconProps}>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  )
}
function SystemIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  )
}

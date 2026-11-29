'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

type Theme = 'light' | 'dark' | 'system'
const STORAGE_KEY = 'theme'

function apply(theme: Theme) {
  const root = document.documentElement
  if (theme === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', theme)
}

/** Runs before paint (inlined in <head>) to avoid a flash of the wrong theme. */
export const themeScript = `try{var t=localStorage.getItem('${STORAGE_KEY}');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`

const options = [
  { value: 'light', Icon: Sun },
  { value: 'system', Icon: Monitor },
  { value: 'dark', Icon: Moon },
] as const

export function ThemeToggle() {
  const t = useTranslations('header')
  // null until mounted: the stored theme is unknown on the server
  const [theme, setTheme] = useState<Theme | null>(null)

  useEffect(() => {
    let stored: Theme = 'system'
    try {
      const v = localStorage.getItem(STORAGE_KEY)
      if (v === 'light' || v === 'dark') stored = v
    } catch {
      // storage blocked
    }
    setTheme(stored)
  }, [])

  return (
    <div
      role="radiogroup"
      aria-label={t('theme')}
      className="flex items-center rounded-full border border-line p-0.5"
    >
      {options.map(({ value, Icon }) => {
        const active = theme === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={t(value)}
            title={t(value)}
            className={cn(
              'relative grid size-6 place-items-center rounded-full transition-colors',
              active ? 'text-fg' : 'text-faint hover:text-muted',
            )}
            onClick={() => {
              setTheme(value)
              apply(value)
              try {
                if (value === 'system') localStorage.removeItem(STORAGE_KEY)
                else localStorage.setItem(STORAGE_KEY, value)
              } catch {
                // storage blocked
              }
            }}
          >
            {active && (
              <motion.span
                layoutId="theme-pill"
                transition={springs.indicator}
                className="absolute inset-0 rounded-full bg-subtle ring-1 ring-line"
              />
            )}
            <Icon className="relative size-3" aria-hidden />
          </button>
        )
      })}
    </div>
  )
}

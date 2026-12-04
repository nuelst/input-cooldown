'use client'

import { Terminal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, useSyncExternalStore } from 'react'

import { packageManagers, type PackageManager } from '@/lib/package-manager'
import { cn } from '@/lib/utils'

import { CopyButton } from './copy-button'

const KEY = 'package-manager'
const DEFAULT: PackageManager = 'pnpm'
const listeners = new Set<() => void>()

function read(): PackageManager {
  try {
    const v = localStorage.getItem(KEY)
    return packageManagers.includes(v as PackageManager) ? (v as PackageManager) : DEFAULT
  } catch {
    return DEFAULT
  }
}

function choose(pm: PackageManager) {
  try {
    localStorage.setItem(KEY, pm)
  } catch {
    // storage blocked: the choice lasts until reload
  }
  current = pm
  listeners.forEach(l => l())
}

let current: PackageManager | null = null

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      current = read()
      cb()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

/** One choice for every command on the site, remembered across pages and tabs. */
function usePackageManager() {
  return useSyncExternalStore(
    subscribe,
    () => (current ??= read()),
    () => DEFAULT,
  )
}

/** A terminal command with a tab per package manager. Highlighted on the server. */
export function PackageCommand({
  commands,
  html,
}: {
  commands: Record<PackageManager, string>
  html: Record<PackageManager, string>
}) {
  const t = useTranslations('code')
  const pm = usePackageManager()
  const id = useId()
  return (
    <figure className="code">
      <figcaption className="code-title pm-tabs">
        <Terminal className="size-3.5" aria-hidden />
        <div role="tablist" aria-label={t('packageManager')} className="flex gap-1">
          {packageManagers.map(p => (
            <button
              key={p}
              type="button"
              role="tab"
              id={`${id}-${p}`}
              aria-selected={p === pm}
              aria-controls={`${id}-panel`}
              tabIndex={p === pm ? 0 : -1}
              onClick={() => choose(p)}
              onKeyDown={e => {
                const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
                if (!step) return
                e.preventDefault()
                const next = packageManagers[(packageManagers.indexOf(pm) + step + packageManagers.length) % packageManagers.length]!
                choose(next)
                document.getElementById(`${id}-${next}`)?.focus()
              }}
              className={cn('pm-tab', p === pm && 'pm-tab-active')}
            >
              {p}
            </button>
          ))}
        </div>
      </figcaption>
      <div className="code-body" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${pm}`}>
        <div dangerouslySetInnerHTML={{ __html: html[pm] }} />
        <CopyButton value={commands[pm]} />
      </div>
    </figure>
  )
}

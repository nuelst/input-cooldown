'use client'

import { Terminal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'

import { packageManagers, type PackageManager } from '@/lib/package-manager'
import { choosePackageManager, usePackageManager } from '@/lib/use-package-manager'
import { cn } from '@/lib/utils'

import { CopyButton } from './copy-button'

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
              onClick={() => choosePackageManager(p)}
              onKeyDown={e => {
                const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
                if (!step) return
                e.preventDefault()
                const next = packageManagers[(packageManagers.indexOf(pm) + step + packageManagers.length) % packageManagers.length]!
                choosePackageManager(next)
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

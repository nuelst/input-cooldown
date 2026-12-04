'use client'

import { commandVariants } from '@/lib/package-manager'
import { usePackageManager } from '@/lib/use-package-manager'

import { CopyButton } from './copy-button'

const commands = commandVariants('npm install input-cooldown')!

/** Follows the package manager picked in the docs (pnpm until one is picked). */
export function InstallCommand() {
  const command = commands[usePackageManager()]
  return (
    <div className="flex h-10 items-center gap-3 rounded-full border border-line bg-subtle pr-1 pl-4 font-mono text-[13px] text-muted">
      <span>
        <span className="text-faint select-none">$ </span>
        {command}
      </span>
      <CopyButton value={command} className="static size-8 rounded-full border-0 bg-transparent opacity-100 hover:bg-bg" />
    </div>
  )
}

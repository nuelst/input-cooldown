import { CopyButton } from './copy-button'

const command = 'npm install input-cooldown'

export function InstallCommand() {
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

import { FileCode2, Terminal } from 'lucide-react'

import { highlight } from '@/lib/highlight'
import { commandVariants } from '@/lib/package-manager'

import { CopyButton } from './copy-button'
import { PackageCommand } from './package-command'

/** Server component: highlighted at build time. */
export async function Code({
  code,
  lang = 'tsx',
  title,
}: {
  code: string
  lang?: string
  title?: string
}) {
  const commands = lang === 'bash' || lang === 'sh' ? commandVariants(code) : null
  if (commands) return <PackageCommand commands={commands} html={await highlightVariants(commands, lang)} />

  const html = await highlight(code, lang)
  return (
    <figure className="code">
      {title && (
        <figcaption className="code-title">
          {lang === 'bash' || lang === 'sh' ? (
            <Terminal className="size-3.5" aria-hidden />
          ) : (
            <FileCode2 className="size-3.5" aria-hidden />
          )}
          {title}
        </figcaption>
      )}
      <div className="code-body">
        <div dangerouslySetInnerHTML={{ __html: html }} />
        <CopyButton value={code.trim()} />
      </div>
    </figure>
  )
}

/** Pre-highlights several variants so a client demo can switch between them. */
export async function highlightVariants<K extends string>(
  variants: Record<K, string>,
  lang = 'tsx',
): Promise<Record<K, string>> {
  const entries = await Promise.all(
    Object.entries(variants).map(
      async ([k, v]) => [k, await highlight(v as string, lang)] as const,
    ),
  )
  return Object.fromEntries(entries) as Record<K, string>
}

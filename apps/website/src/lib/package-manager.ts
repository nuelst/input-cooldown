export const packageManagers = ['pnpm', 'npm', 'yarn', 'bun'] as const
export type PackageManager = (typeof packageManagers)[number]

/**
 * The same command for every package manager, or null when it isn't a single
 * `npm install …` / `npx …` line (those stay plain code blocks).
 */
export function commandVariants(code: string): Record<PackageManager, string> | null {
  const line = code.trim()
  if (line.includes('\n')) return null
  const install = /^npm (?:install|i) (.+)$/.exec(line)
  if (install) {
    const args = install[1]
    return { pnpm: `pnpm add ${args}`, npm: `npm install ${args}`, yarn: `yarn add ${args}`, bun: `bun add ${args}` }
  }
  const run = /^npx (.+)$/.exec(line)
  if (run) {
    const args = run[1]
    return { pnpm: `pnpm dlx ${args}`, npm: `npx ${args}`, yarn: `yarn dlx ${args}`, bun: `bunx --bun ${args}` }
  }
  return null
}

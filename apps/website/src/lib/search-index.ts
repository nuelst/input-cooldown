import fs from 'node:fs'
import path from 'node:path'

import GithubSlugger from 'github-slugger'

import { docSlugs } from './site'

/** One searchable unit: a page intro, or one of its ## / ### sections. */
export interface SearchEntry {
  /** `/slug` or `/slug#heading-id`, without the locale. */
  href: string
  page: string
  heading?: string
  text: string
}

const CONTENT = path.join(process.cwd(), 'src/content')

const quoted = (key: string) => new RegExp(`${key}:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"((?:[^"\\\\]|\\\\.)*)")`)

function field(source: string, key: string) {
  const m = quoted(key).exec(source)
  return (m?.[1] ?? m?.[2] ?? '').replace(/\\(.)/g, '$1')
}

/** Markdown/MDX → plain text: no code blocks, no JSX, no markup. */
function plain(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    // PropsTable rows → "name: description"
    .replace(/<PropsTable[\s\S]*?\/>/g, block =>
      [...block.matchAll(/\{[^{}]*\}/g)]
        .map(row => `${field(row[0], 'name')}: ${field(row[0], 'description')}`)
        .join('. '),
    )
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`|\*\*?/g, '')
    .replace(/^\s*[-|>]+|\|/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function entriesFor(locale: string, slug: string): SearchEntry[] {
  let file = path.join(CONTENT, locale, `${slug}.mdx`)
  if (!fs.existsSync(file)) file = path.join(CONTENT, 'en', `${slug}.mdx`)
  const source = fs.readFileSync(file, 'utf8')

  const metaEnd = source.indexOf('\n}\n')
  const meta = source.slice(0, metaEnd)
  const page = field(meta, 'title')
  const body = source.slice(metaEnd + 3)

  const slugger = new GithubSlugger()
  const parts = body.split(/^(#{2,3}) (.+)$/m)
  const entries: SearchEntry[] = [
    { href: `/${slug}`, page, text: `${field(meta, 'lead')} ${plain(parts[0] ?? '')}`.trim() },
  ]
  for (let i = 1; i < parts.length; i += 3) {
    const heading = plain(parts[i + 1] ?? '')
    entries.push({ href: `/${slug}#${slugger.slug(heading)}`, page, heading, text: plain(parts[i + 2] ?? '') })
  }
  return entries
}

export function searchIndex(locale: string): SearchEntry[] {
  return docSlugs.flatMap(slug => entriesFor(locale, slug))
}

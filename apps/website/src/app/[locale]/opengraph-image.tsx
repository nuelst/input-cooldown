import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { ImageResponse } from 'next/og'
import { getTranslations } from 'next-intl/server'

import { routing } from '@/i18n/routing'
import { site } from '@/lib/site'

// Rendered once per locale at build time (fonts are read from node_modules).
export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }))
}

export const alt = 'input-cooldown'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const colors = { bg: '#0c0c0e', fg: '#ececef', muted: '#a0a0aa', faint: '#2a2a30' }

/**
 * A 5×9 pixel font with just the glyphs of "input-cooldown" (rows 0–1 are
 * ascenders, 2–6 the x-height, 7–8 descenders). The site's wordmark rasterises
 * Geist Mono on a canvas, which satori can't do, so this mirrors it by hand.
 */
const glyphs: Record<string, string[]> = {
  i: ['..#..', '.....', '.##..', '..#..', '..#..', '..#..', '.###.'],
  n: ['', '', '####.', '#...#', '#...#', '#...#', '#...#'],
  p: ['', '', '####.', '#...#', '#...#', '#...#', '####.', '#....', '#....'],
  u: ['', '', '#...#', '#...#', '#...#', '#...#', '.####'],
  t: ['.#...', '.#...', '####.', '.#...', '.#...', '.#..#', '..##.'],
  '-': ['', '', '', '', '.###.'],
  c: ['', '', '.###.', '#...#', '#....', '#...#', '.###.'],
  o: ['', '', '.###.', '#...#', '#...#', '#...#', '.###.'],
  l: ['.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  d: ['....#', '....#', '.####', '#...#', '#...#', '#...#', '.####'],
  w: ['', '', '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'],
}
const ROWS = 9

/** Column-major mask for a word: mask[col][row]. */
function rasterise(text: string): boolean[][] {
  const cols: boolean[][] = []
  ;[...text].forEach((ch, i) => {
    if (i > 0) cols.push(Array(ROWS).fill(false))
    const g = glyphs[ch] ?? []
    for (let x = 0; x < 5; x++) {
      cols.push(Array.from({ length: ROWS }, (_, y) => g[y]?.[x] === '#'))
    }
  })
  return cols
}

const font = (path: string) => readFile(join(process.cwd(), 'node_modules/geist/dist/fonts', path))

/** Only the glyphs we need, from Google Fonts. Returns null when offline. */
async function cjkFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400&text=${encodeURIComponent(text)}`,
    ).then(r => r.text())
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1]
    return url ? await fetch(url).then(r => r.arrayBuffer()) : null
  } catch {
    return null
  }
}

export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  let description = (await getTranslations({ locale, namespace: 'meta' }))('description')
  const [regular, mono] = await Promise.all([
    font('geist-sans/Geist-Regular.ttf'),
    font('geist-mono/GeistMono-SemiBold.ttf'),
  ])

  const fonts: { name: string; data: ArrayBuffer | Buffer; weight: 400 | 600 }[] = [
    { name: 'Geist', data: regular, weight: 400 },
    { name: 'Geist Mono', data: mono, weight: 600 },
  ]
  if (/[^\u0000-ɏ -⁯]/.test(description)) {
    const cjk = await cjkFont(description)
    if (cjk) fonts.push({ name: 'Noto Sans SC', data: cjk, weight: 400 })
    else description = (await getTranslations({ locale: 'en', namespace: 'meta' }))('description')
  }

  const mask = rasterise('input-cooldown')
  const cell = 12
  // Like the live wordmark mid-cooldown: the left part has already gone dark.
  const drained = Math.round(mask.length * 0.3)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 80,
          background: colors.bg,
          color: colors.fg,
          fontFamily: 'Geist, "Noto Sans SC"',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <svg viewBox="0 0 24 24" width="40" height="40" fill="none" strokeWidth="2.5">
            <circle cx="12" cy="12" r="9" stroke={colors.fg} strokeOpacity="0.2" />
            <path d="M12 3a9 9 0 0 1 9 9" stroke={colors.fg} strokeLinecap="round" />
          </svg>
          <div style={{ display: 'flex', fontFamily: 'Geist Mono', fontSize: 28, fontWeight: 600 }}>{site.name}</div>
          <div style={{ display: 'flex', fontFamily: 'Geist Mono', fontSize: 24, color: colors.muted }}>{`v${site.version}`}</div>
        </div>

        <div style={{ display: 'flex' }}>
          {mask.map((col, x) => (
            <div key={x} style={{ display: 'flex', flexDirection: 'column' }}>
              {col.map((on, y) => (
                <div key={y} style={{ display: 'flex', width: cell, height: cell, padding: 1 }}>
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 2,
                      background: on ? (x < drained ? colors.faint : colors.fg) : 'transparent',
                    }}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', fontSize: 32, lineHeight: 1.4, color: colors.muted, maxWidth: 1040 }}>
            {description}
          </div>
          <div style={{ display: 'flex', fontFamily: 'Geist Mono', fontSize: 24, color: colors.fg }}>
            {new URL(site.url).host}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}

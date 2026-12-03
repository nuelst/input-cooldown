'use client'

import { progressAt, type CooldownApi } from 'input-cooldown'
import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

/** 4×4 Bayer matrix, normalised to 0..1: gives the draining edge its dither. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16)
const bayer = (c: number, r: number) => BAYER[(r % 4) * 4 + (c % 4)]!

/** Width of the dithered band at the draining edge, as a share of the wordmark. */
const EDGE = 0.08

interface Grid {
  cols: number
  rows: number
  mask: Uint8Array
}

/** Rasterises the text into a coarse grid of on/off cells. */
function rasterise(text: string, fontFamily: string): Grid {
  const size = 22
  const font = `600 ${size}px ${fontFamily}`
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = font
  const cols = Math.ceil(probe.measureText(text).width) + 2
  const rows = size + 2
  const canvas = document.createElement('canvas')
  canvas.width = cols
  canvas.height = rows
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.font = font
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#000'
  ctx.fillText(text, 1, rows / 2 + 1)
  const data = ctx.getImageData(0, 0, cols, rows).data
  const mask = new Uint8Array(cols * rows)
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3]! > 128 ? 1 : 0
  return { cols, rows, mask }
}

/** How much of the wordmark is drained (0 = all lit, 1 = all dark) for a snapshot. */
function drainedFor(cd: CooldownApi, now: number) {
  if (cd.status === 'counting' && cd.startedAt != null && cd.endsAt != null) {
    return progressAt({ startedAt: cd.startedAt, endsAt: cd.endsAt }, now)
  }
  if (cd.status === 'hydrating' || cd.status === 'loading') return 0
  return 1
}

function readColors(el: Element) {
  const s = getComputedStyle(el)
  return {
    lit: s.getPropertyValue('--fg').trim() || '#000',
    dim: s.getPropertyValue('--border-strong').trim() || '#ccc',
    dust: s.getPropertyValue('--border').trim() || '#eee',
  }
}

/**
 * "input-cooldown" drawn in pixels, driven by a real cooldown: the cells go dark
 * from left to right as the time runs out and light up again on the next send.
 * The whole wordmark is the resend button.
 */
export function PixelWordmark({
  cd,
  label,
  text = 'input-cooldown',
  className,
}: {
  cd: CooldownApi
  label: string
  text?: string
  className?: string
}) {
  const wrapRef = useRef<HTMLButtonElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cdRef = useRef(cd)
  cdRef.current = cd
  // Pokes the loop when the snapshot changes (also covers reduced motion)
  const redrawRef = useRef<() => void>(() => {})

  useEffect(() => {
    redrawRef.current()
  }, [cd.status, cd.remaining, cd.startedAt, cd.endsAt])

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let grid: Grid | null = null
    let colors = readColors(document.documentElement)
    let cell = 0
    let shown = drainedFor(cdRef.current, Date.now())
    let visible = true
    let raf = 0
    let disposed = false

    const resize = () => {
      if (!grid) return
      const width = wrap.clientWidth
      cell = width / grid.cols
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(grid.rows * cell * dpr)
      canvas.style.height = `${grid.rows * cell}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (time: number) => {
      if (!grid) return
      const { cols, rows, mask } = grid
      const status = cdRef.current.status
      const idle = status === 'ready' || status === 'idle' || status === 'error'
      const size = Math.max(1, cell * 0.8)
      const inset = (cell - size) / 2
      // A soft light sweeps across the dark cells when it's time to click
      const sweep = idle && !reduce.matches ? ((time / 2600) % 1) * 1.4 - 0.2 : -1

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cell + inset
          const y = r * cell + inset
          const b = bayer(c, r)
          if (!mask[r * cols + c]) {
            if (b < 0.12) {
              ctx.globalAlpha = 0.5
              ctx.fillStyle = colors.dust
              ctx.fillRect(x + size * 0.3, y + size * 0.3, size * 0.4, size * 0.4)
            }
            continue
          }
          const u = c / cols
          const dark = shown >= 1 || (shown > 0 && u < shown + (b - 0.5) * EDGE)
          if (!dark) {
            ctx.globalAlpha = 1
            ctx.fillStyle = colors.lit
          } else {
            const glow = sweep < 0 ? 0 : Math.max(0, 1 - Math.abs(u - sweep) / 0.12)
            ctx.globalAlpha = 0.9
            ctx.fillStyle = glow > b ? colors.lit : colors.dim
            if (glow > b) ctx.globalAlpha = 0.35 + glow * 0.4
          }
          ctx.fillRect(x, y, size, size)
        }
      }
      ctx.globalAlpha = 1
    }

    const frame = (time: number) => {
      raf = 0
      const target = drainedFor(cdRef.current, Date.now())
      // Draining follows the clock; refilling eases in, so a send "pours" back
      if (reduce.matches || target >= shown) shown = target
      else shown += (target - shown) * 0.12
      if (Math.abs(target - shown) < 0.002) shown = target
      draw(time)
      const status = cdRef.current.status
      const moving = status === 'counting' || shown !== target
      const sweeping = status === 'ready' || status === 'idle' || status === 'error'
      if (visible && !reduce.matches && (moving || sweeping)) raf = requestAnimationFrame(frame)
    }

    const kick = () => {
      if (disposed || raf || !grid) return
      raf = requestAnimationFrame(frame)
    }
    redrawRef.current = kick

    const ro = new ResizeObserver(() => {
      resize()
      kick()
    })
    const io = new IntersectionObserver(([entry]) => {
      visible = entry!.isIntersecting
      if (visible) kick()
    })
    const theme = new MutationObserver(() => {
      colors = readColors(document.documentElement)
      kick()
    })
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    const onScheme = () => {
      colors = readColors(document.documentElement)
      kick()
    }

    // Wait for Geist Mono, so the grid is drawn from the real glyphs
    document.fonts.ready.then(() => {
      if (disposed) return
      const family = getComputedStyle(wrap).getPropertyValue('--font-geist-mono').trim() || 'monospace'
      grid = rasterise(text, family)
      resize()
      ro.observe(wrap)
      io.observe(wrap)
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
      scheme.addEventListener('change', onScheme)
      reduce.addEventListener('change', kick)
      kick()
    })

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      theme.disconnect()
      scheme.removeEventListener('change', onScheme)
      reduce.removeEventListener('change', kick)
      redrawRef.current = () => {}
    }
  }, [text])

  return (
    <button
      ref={wrapRef}
      type="button"
      aria-label={label}
      aria-disabled={!cd.canResend || undefined}
      data-state={cd.status}
      onClick={() => {
        if (cd.canResend) void cd.trigger()
      }}
      className={cn(
        'block w-full touch-manipulation rounded-lg outline-offset-8',
        cd.canResend ? 'cursor-pointer' : 'cursor-default',
        className,
      )}
    >
      <canvas ref={canvasRef} aria-hidden className="block aspect-[15/2] w-full" />
    </button>
  )
}

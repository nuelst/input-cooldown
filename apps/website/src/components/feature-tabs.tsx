'use client'

import { motion } from 'motion/react'
import { useId, useRef, useState, type ReactNode } from 'react'

import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

export interface FeatureTab {
  key: string
  title: string
  text: ReactNode
  demo: ReactNode
}

/** Tabs with automatic activation: arrows move and select, Home/End jump. */
export function FeatureTabs({ items, label }: { items: FeatureTab[]; label: string }) {
  const id = useId()
  const [index, setIndex] = useState(0)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])

  const select = (i: number) => {
    setIndex(i)
    tabsRef.current[i]?.focus()
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0"
        onKeyDown={e => {
          const last = items.length - 1
          const next =
            e.key === 'ArrowRight' ? (index >= last ? 0 : index + 1)
            : e.key === 'ArrowLeft' ? (index <= 0 ? last : index - 1)
            : e.key === 'Home' ? 0
            : e.key === 'End' ? last
            : null
          if (next === null) return
          e.preventDefault()
          select(next)
        }}
      >
        {items.map((item, i) => {
          const active = i === index
          return (
            <button
              key={item.key}
              ref={el => {
                tabsRef.current[i] = el
              }}
              id={`${id}-tab-${item.key}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`${id}-panel-${item.key}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setIndex(i)}
              className={cn(
                'relative h-9 shrink-0 rounded-full px-4 text-[14px] font-medium transition-colors',
                active ? 'text-fg' : 'text-faint hover:text-muted',
              )}
            >
              {active && (
                <motion.span
                  layoutId={`${id}-pill`}
                  transition={springs.indicator}
                  className="absolute inset-0 rounded-full bg-subtle ring-1 ring-line"
                />
              )}
              <span className="relative">{item.title}</span>
            </button>
          )
        })}
      </div>

      {/* Every panel stays mounted, so a demo keeps its state across tabs */}
      {items.map((item, i) => {
        const active = i === index
        return (
          <div
            key={item.key}
            id={`${id}-panel-${item.key}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${item.key}`}
            hidden={!active}
            inert={!active}
            className="mt-8"
          >
            <motion.div
              initial={false}
              animate={active ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 8, filter: 'blur(4px)' }}
              transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
              className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14"
            >
              <div className="lg:pt-2">
                <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-fg">{item.title}</h3>
                <p className="mt-2 max-w-[360px] text-[15px] leading-relaxed text-muted">{item.text}</p>
              </div>
              <div className="min-w-0">{item.demo}</div>
            </motion.div>
          </div>
        )
      })}
    </div>
  )
}

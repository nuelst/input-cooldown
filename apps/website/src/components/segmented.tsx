'use client'

import { motion } from 'motion/react'
import { useId } from 'react'

import { springs } from '@/lib/motion'
import { cn } from '@/lib/utils'

/** Radio group drawn as a segmented control, with a pill that slides to the choice. */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: { value: K; label: string }[]
  value: K
  onChange: (v: K) => void
  label: string
  className?: string
}) {
  const id = useId()
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex max-w-full flex-wrap gap-0.5 rounded-full border border-line bg-subtle p-0.5', className)}
    >
      {options.map(o => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative h-7 rounded-full px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors',
              active ? 'text-fg' : 'text-faint hover:text-muted',
            )}
          >
            {active && (
              <motion.span
                layoutId={`${id}-pill`}
                transition={springs.indicator}
                className="absolute inset-0 rounded-full bg-bg shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-line"
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}

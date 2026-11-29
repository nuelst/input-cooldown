'use client'

import { motion } from 'motion/react'
import type { ReactNode } from 'react'

import { springs } from '@/lib/motion'

/** Fades and lifts its children once, the first time they enter the viewport. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ ...springs.reveal, delay }}
    >
      {children}
    </motion.div>
  )
}

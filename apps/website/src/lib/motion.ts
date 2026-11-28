/** Shared springs, so everything on the site moves with the same weight. */
export const springs = {
  /** Indicators that follow a target (active bar, active pill). */
  indicator: { type: 'spring', stiffness: 800, damping: 40 },
  /** Small things that grow or slide (ticks, labels). */
  snappy: { type: 'spring', stiffness: 700, damping: 30 },
  /** Blocks entering the viewport. */
  reveal: { type: 'spring', stiffness: 180, damping: 26, mass: 0.9 },
} as const

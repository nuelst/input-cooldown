import * as React from 'react'

import type { CooldownApi } from './use-cooldown'

export const CooldownContext = React.createContext<CooldownApi | null>(null)

export function useCooldownContext(): CooldownApi {
  const ctx = React.useContext(CooldownContext)
  if (!ctx) {
    throw new Error(
      'input-cooldown: <Cooldown.*> parts must be rendered inside <Cooldown.Root>.',
    )
  }
  return ctx
}

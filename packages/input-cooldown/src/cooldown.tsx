import * as React from 'react'

import {
  createAnnouncer,
  formatRemaining,
  triggerAttributes,
  type AnnouncerMessages,
} from './core'
import { CooldownContext, useCooldownContext } from './context'
import { Slot } from './slot'
import { useCooldown, type CooldownApi, type UseCooldownOptions } from './use-cooldown'

export { CooldownContext, useCooldownContext } from './context'

type Children = React.ReactNode | ((cooldown: CooldownApi) => React.ReactNode)

function renderChildren(children: Children, api: CooldownApi) {
  return typeof children === 'function' ? children(api) : children
}

/* ------------------------------------------------------------------ Root */

export type CooldownRootProps =
  | ({ cooldown: CooldownApi; children?: Children } & {
      [K in keyof UseCooldownOptions]?: never
    })
  | (UseCooldownOptions & { cooldown?: never; children?: Children })

/**
 * Either owns the state (pass options) or shares one you created with
 * `useCooldown` (pass `cooldown`). Children may be a render function.
 */
export function CooldownRoot(props: CooldownRootProps) {
  if (props.cooldown) {
    return (
      <CooldownContext.Provider value={props.cooldown}>
        {renderChildren(props.children, props.cooldown)}
      </CooldownContext.Provider>
    )
  }
  return <OwnedRoot {...(props as UseCooldownOptions & { children?: Children })} />
}

function OwnedRoot({
  children,
  ...options
}: UseCooldownOptions & { children?: Children }) {
  const api = useCooldown(options)
  return (
    <CooldownContext.Provider value={api}>
      {renderChildren(children, api)}
    </CooldownContext.Provider>
  )
}

/* --------------------------------------------------------------- Trigger */

export interface CooldownTriggerProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children?: Children
  /**
   * Render your own element instead of a `<button>`, e.g. your design
   * system's `<Button>` or a link. It must be a single element that
   * forwards props and ref; the trigger's props and state attributes are
   * merged into it.
   */
  asChild?: boolean
}

/**
 * A native button. Uses `aria-disabled` (not `disabled`) while it can't
 * resend, so it stays focusable and screen readers can still reach it.
 */
export const CooldownTrigger = React.forwardRef<
  HTMLButtonElement,
  CooldownTriggerProps
>(({ children, onClick, type, disabled, asChild, ...props }, ref) => {
  const api = useCooldownContext()
  const blocked = disabled || !api.canResend
  const triggerProps = {
    ...props,
    ...triggerAttributes(api, { disabled }),
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(e)
      if (e.defaultPrevented || blocked) return
      void api.trigger()
    },
  }
  const content = renderChildren(children, api)

  if (asChild) {
    return (
      <Slot ref={ref as React.Ref<HTMLElement>} {...triggerProps}>
        {content}
      </Slot>
    )
  }
  return (
    <button ref={ref} type={type ?? 'button'} {...triggerProps}>
      {content}
    </button>
  )
})
CooldownTrigger.displayName = 'Cooldown.Trigger'

/* ----------------------------------------------------------------- Value */

export interface CooldownValueProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Default: `m:ss`. */
  format?: (seconds: number) => React.ReactNode
}

/**
 * The remaining time. Not a live region, so it is never read out every
 * second; use `Cooldown.Announcer` for spoken updates.
 */
export const CooldownValue = React.forwardRef<HTMLSpanElement, CooldownValueProps>(
  ({ format = formatRemaining, style, ...props }, ref) => {
    const api = useCooldownContext()
    return (
      <span
        ref={ref}
        {...props}
        data-state={api.status}
        style={{ fontVariantNumeric: 'tabular-nums', ...style }}
      >
        {format(api.remaining)}
      </span>
    )
  },
)
CooldownValue.displayName = 'Cooldown.Value'

/* ------------------------------------------------------------- Announcer */

export interface CooldownAnnouncerProps {
  /** Message per status. Return null to stay silent. */
  messages?: AnnouncerMessages<CooldownApi>
}

const visuallyHidden: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
}

/**
 * A polite live region that speaks only on status changes — never every
 * second, which would flood screen readers.
 */
export function CooldownAnnouncer({ messages }: CooldownAnnouncerProps) {
  const api = useCooldownContext()
  const [message, setMessage] = React.useState('')
  const [announce] = React.useState(() => createAnnouncer<CooldownApi>())
  const latest = React.useRef({ api, messages })
  latest.current = { api, messages }

  React.useEffect(() => {
    const text = announce(latest.current.api, latest.current.messages)
    if (text) setMessage(text)
  }, [api.status, announce])

  return (
    <span role="status" aria-live="polite" style={visuallyHidden}>
      {message}
    </span>
  )
}

/* ------------------------------------------------------------- Namespace */

export const Cooldown = {
  Root: CooldownRoot,
  Trigger: CooldownTrigger,
  Value: CooldownValue,
  Announcer: CooldownAnnouncer,
}

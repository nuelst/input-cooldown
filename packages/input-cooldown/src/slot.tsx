import * as React from 'react'

type AnyProps = Record<string, unknown>

function setRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value)
  else if (ref) (ref as React.MutableRefObject<T | null>).current = value
}

function composeRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return (node: T | null) => refs.forEach(ref => setRef(ref, node))
}

/**
 * The child's own ref. React 19 passes `ref` as a prop and warns when you
 * read `element.ref`; React 18 and earlier keep it on the element. Same
 * approach as Radix's Slot.
 */
function getElementRef(element: React.ReactElement): React.Ref<unknown> | undefined {
  const props = element.props as AnyProps
  let getter = Object.getOwnPropertyDescriptor(props, 'ref')?.get as
    | { isReactWarning?: boolean }
    | undefined
  if (getter?.isReactWarning) return (element as unknown as { ref?: React.Ref<unknown> }).ref
  getter = Object.getOwnPropertyDescriptor(element, 'ref')?.get as
    | { isReactWarning?: boolean }
    | undefined
  if (getter?.isReactWarning) return props.ref as React.Ref<unknown> | undefined
  return (props.ref ?? (element as unknown as { ref?: React.Ref<unknown> }).ref) as
    | React.Ref<unknown>
    | undefined
}

/**
 * Slot props go under the child's: the child wins, except that event
 * handlers run both (child first, so it can call preventDefault()),
 * classNames are joined and styles are merged.
 */
function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const merged: AnyProps = { ...slotProps, ...childProps }
  for (const key of Object.keys(childProps)) {
    const slotValue = slotProps[key]
    const childValue = childProps[key]
    if (/^on[A-Z]/.test(key) && typeof slotValue === 'function' && typeof childValue === 'function') {
      merged[key] = (...args: unknown[]) => {
        childValue(...args)
        slotValue(...args)
      }
    } else if (key === 'style' && slotValue && childValue) {
      merged.style = { ...(slotValue as object), ...(childValue as object) }
    } else if (key === 'className' && slotValue && childValue) {
      merged.className = `${slotValue as string} ${childValue as string}`
    }
  }
  return merged
}

/** Renders its only child with the slot's props and ref merged in. */
export const Slot = React.forwardRef<HTMLElement, AnyProps & { children?: React.ReactNode }>(
  ({ children, ...slotProps }, forwardedRef) => {
    const child = React.Children.only(children)
    if (!React.isValidElement(child)) return null
    const childRef = getElementRef(child)
    return React.cloneElement(child as React.ReactElement<AnyProps>, {
      ...mergeProps(slotProps, child.props as AnyProps),
      ref: forwardedRef ? composeRefs(forwardedRef, childRef) : childRef,
    })
  },
)
Slot.displayName = 'Slot'

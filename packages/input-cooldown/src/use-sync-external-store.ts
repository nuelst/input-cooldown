import * as React from 'react'

type Subscribe = (onChange: () => void) => () => void

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect

/**
 * `useSyncExternalStore` for React 16.14 and 17, which don't have it.
 * Kept small instead of depending on `use-sync-external-store`.
 *
 * The first render always uses the server snapshot, so `hydrate()` sees the
 * same markup the server sent. A layout effect then switches to the real
 * snapshot before the browser paints, so a client-only render never shows
 * the server state either.
 */
export function useSyncExternalStoreShim<T>(
  subscribe: Subscribe,
  getSnapshot: () => T,
  getServerSnapshot: () => T,
): T {
  const [mounted, setMounted] = React.useState(false)
  const [, rerender] = React.useReducer((n: number) => n + 1, 0)
  const value = mounted ? getSnapshot() : getServerSnapshot()

  const last = React.useRef(value)
  useIsomorphicLayoutEffect(() => {
    last.current = value
  })
  useIsomorphicLayoutEffect(() => setMounted(true), [])

  React.useEffect(() => {
    const check = () => {
      if (!Object.is(last.current, getSnapshot())) rerender()
    }
    const unsubscribe = subscribe(check)
    check() // it may have changed between render and subscribe
    return unsubscribe
  }, [subscribe, getSnapshot])

  return value
}

// Read through a string key: bundlers would otherwise warn that React 17
// has no such export.
const native = (React as unknown as Record<string, unknown>)['useSyncExternalStore'] as
  | typeof useSyncExternalStoreShim
  | undefined

/** React's own hook on 18+, the shim on 16.14 and 17. */
export const useSyncExternalStore: typeof useSyncExternalStoreShim =
  native ?? useSyncExternalStoreShim

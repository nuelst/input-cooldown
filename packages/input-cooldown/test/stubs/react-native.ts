// A stand-in for react-native in tests (aliased in vitest.config.ts).
const listeners = new Set<(state: string) => void>()

export const AppState = {
  currentState: 'active' as string | null,
  addEventListener(_type: 'change', listener: (state: string) => void) {
    listeners.add(listener)
    return { remove: () => listeners.delete(listener) }
  },
  /** Test helper: move the app to another state. */
  __set(state: string) {
    AppState.currentState = state
    listeners.forEach(l => l(state))
  },
  __listeners: listeners,
}

export const AccessibilityInfo = {
  announceForAccessibility: (_text: string) => {},
}

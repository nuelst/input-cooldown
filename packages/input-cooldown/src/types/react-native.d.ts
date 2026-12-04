// The few React Native APIs the native adapter uses, so the package builds
// and type-checks without installing react-native. Stable since RN 0.65.
declare module 'react-native' {
  export const AppState: {
    currentState: string | null
    addEventListener(type: 'change', listener: (state: string) => void): { remove(): void }
  }
  export const AccessibilityInfo: {
    announceForAccessibility(announcement: string): void
  }
}

import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // solid-js resolves to its server build (no reactivity) under Node's
    // conditions; test the browser build.
    alias: [
      { find: /^solid-js$/, replacement: 'solid-js/dist/solid.js' },
      // react-native isn't installed; a small stub stands in for it.
      { find: /^react-native$/, replacement: new URL('./test/stubs/react-native.ts', import.meta.url).pathname },
    ],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    restoreMocks: true,
  },
})

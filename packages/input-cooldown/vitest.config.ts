import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // solid-js resolves to its server build (no reactivity) under Node's
    // conditions; test the browser build.
    alias: [{ find: /^solid-js$/, replacement: 'solid-js/dist/solid.js' }],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    restoreMocks: true,
  },
})

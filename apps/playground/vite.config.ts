import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Use the source directly so edits to the lib hot-reload.
    alias: {
      'input-cooldown': fileURLToPath(
        new URL('../../packages/input-cooldown/src/index.ts', import.meta.url),
      ),
    },
  },
})

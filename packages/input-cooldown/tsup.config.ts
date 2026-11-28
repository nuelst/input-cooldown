import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: { core: 'src/core.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    minify: true,
  },
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    minify: true,
    external: ['react'],
    // React adapter only: hooks + components must run on the client.
    banner: { js: "'use client'" },
  },
])

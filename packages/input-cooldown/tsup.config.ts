import { defineConfig, type Options } from 'tsup'

type Plugin = NonNullable<Options['esbuildPlugins']>[number]

/**
 * The React entry imports the core through `./core`. Mark that import as
 * external and point it at the built core file, so dist/index.* shares
 * dist/core.* (one store module, one default storage) instead of bundling
 * a second copy. No code splitting: the shared chunk would get the
 * 'use client' banner and the core must stay usable on the server.
 */
const externalCore: Plugin = {
  name: 'external-core',
  setup(build) {
    const ext = build.initialOptions.format === 'cjs' ? 'cjs' : 'js'
    build.onResolve({ filter: /^\.\/core$/ }, () => ({
      path: `./core.${ext}`,
      external: true,
    }))
  },
}

/**
 * A framework adapter (`input-cooldown/<name>`): its own entry, sharing the
 * core like the React build, with the framework left to the app.
 */
const adapter = (name: string, external: string[] = []): Options => ({
  entry: { [name]: `src/${name}.ts` },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  minify: true,
  external,
  esbuildPlugins: [externalCore],
})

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
    esbuildPlugins: [externalCore],
    // React adapter only: hooks + components must run on the client.
    banner: { js: "'use client'" },
  },
  adapter('element'),
  adapter('vue', ['vue']),
  adapter('svelte'),
  adapter('solid', ['solid-js']),
  adapter('angular', ['@angular/core']),
  adapter('native', ['react',  'react-native']),
])

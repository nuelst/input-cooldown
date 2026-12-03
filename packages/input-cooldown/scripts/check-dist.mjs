// The React entry must reuse the core build, not carry its own copy: an app
// that imports both `input-cooldown` and `input-cooldown/core` has to get one
// default storage, or same-key stores on the page stop syncing.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

const esmIndex = await import('../dist/index.js')
const esmCore = await import('../dist/core.js')
assert.equal(esmIndex.getDefaultStorage(), esmCore.getDefaultStorage(), 'ESM: index and core share the default storage')
assert.equal(esmIndex.createCooldownStore, esmCore.createCooldownStore, 'ESM: one createCooldownStore')

const cjsIndex = require('../dist/index.cjs')
const cjsCore = require('../dist/core.cjs')
assert.equal(cjsIndex.getDefaultStorage(), cjsCore.getDefaultStorage(), 'CJS: index and core share the default storage')
assert.equal(cjsIndex.createCooldownStore, cjsCore.createCooldownStore, 'CJS: one createCooldownStore')

// Framework adapters: each must load on the server (Node, no DOM) and
// import the core build instead of bundling it.
import { readFile } from 'node:fs/promises'

const adapters = ['element', 'vue', 'svelte', 'solid', 'angular', 'native']
// react-native isn't installed here, so `native` only gets the static checks.
const staticOnly = new Set(['native'])
for (const name of adapters) {
  if (!staticOnly.has(name)) {
    await import(`../dist/${name}.js`)
    require(`../dist/${name}.cjs`)
  }
  const esm = await readFile(new URL(`../dist/${name}.js`, import.meta.url), 'utf8')
  const cjs = await readFile(new URL(`../dist/${name}.cjs`, import.meta.url), 'utf8')
  assert.match(esm, /from\s*"\.\/core\.js"/, `${name}.js imports ./core.js`)
  assert.match(cjs, /require\("\.\/core\.cjs"\)/, `${name}.cjs requires ./core.cjs`)
  assert.doesNotMatch(esm, /addEventListener\("storage"/, `${name}.js has no copy of the storage code`)
}

console.log(`dist: index, core and ${adapters.length} adapter(s) share one core module (ESM and CJS)`)

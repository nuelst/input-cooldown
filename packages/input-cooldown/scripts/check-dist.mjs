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

console.log('dist: index and core share one core module (ESM and CJS)')

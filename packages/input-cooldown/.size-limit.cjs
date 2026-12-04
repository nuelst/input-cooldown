// Measured as a production build: bundlers replace process.env.NODE_ENV,
// which drops the development warnings.
const production = config => {
  config.transform = {
    ...config.transform,
    define: { ...config.transform?.define, 'process.env.NODE_ENV': '"production"' },
  }
  return config
}

module.exports = [
  {
    name: 'input-cooldown',
    path: 'dist/index.js',
    import: '*',
    ignore: ['react'],
    limit: '5 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/core',
    path: 'dist/core.js',
    import: '*',
    limit: '3.6 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown (Cooldown components only)',
    path: 'dist/index.js',
    import: '{ Cooldown }',
    ignore: ['react'],
    limit: '3.1 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/core (store only)',
    path: 'dist/core.js',
    import: '{ createCooldownStore }',
    limit: '1.65 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/element',
    path: 'dist/element.js',
    import: '{ defineCooldownElement }',
    limit: '2.85 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/vue',
    path: 'dist/vue.js',
    import: '{ useCooldown }',
    ignore: ['vue'],
    limit: '1.95 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/svelte',
    path: 'dist/svelte.js',
    import: '{ cooldown }',
    limit: '1.8 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/solid',
    path: 'dist/solid.js',
    import: '{ createCooldown }',
    ignore: ['solid-js'],
    limit: '1.85 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/angular',
    path: 'dist/angular.js',
    import: '{ injectCooldown }',
    ignore: ['@angular/core'],
    limit: '1.95 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/native',
    path: 'dist/native.js',
    import: '{ useCooldown, createAsyncStorage }',
    ignore: ['react', 'react-native'],
    limit: '2.45 kB',
    modifyRolldownConfig: production,
  },
]

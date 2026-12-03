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
    limit: '3.6 kB',
    modifyRolldownConfig: production,
  },
  {
    name: 'input-cooldown/core',
    path: 'dist/core.js',
    import: '*',
    limit: '2.2 kB',
    modifyRolldownConfig: production,
  },
]

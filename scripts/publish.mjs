// Publishes packages/input-cooldown with the npm CLI, which does the OIDC
// exchange for npm Trusted Publishing (npm >= 11.5.1). Runs from the release
// workflow when there are no pending changesets; skips if the version is
// already on the registry, so pushes to main without a release are no-ops.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const dir = new URL('../packages/input-cooldown/', import.meta.url)
const { name, version } = JSON.parse(readFileSync(new URL('package.json', dir), 'utf8'))

let published = false
try {
  published = execFileSync('npm', ['view', `${name}@${version}`, 'version'], {
    encoding: 'utf8',
  }).trim() === version
} catch {
  // E404: this version (or the package) isn't on the registry yet
}

if (published) {
  console.log(`${name}@${version} is already on npm, nothing to publish.`)
  process.exit(0)
}

// prepack copies README/LICENSE, builds and tests
execFileSync('npm', ['publish', '--provenance', '--access', 'public'], {
  cwd: dir,
  stdio: 'inherit',
})
// Creates the git tag; prints "New tag: input-cooldown@x.y.z", which
// changesets/action reads to push the tag and create the GitHub Release.
execFileSync('pnpm', ['changeset', 'tag'], { stdio: 'inherit' })

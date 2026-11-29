# Changesets

Every PR that changes the published package (`packages/input-cooldown`) needs a
changeset. Run `pnpm changeset`, pick the bump (patch / minor / major) and
write one or two lines for the changelog.

On merge to `main`, the release workflow opens a "Version Packages" PR that
bumps the version and updates `CHANGELOG.md`. Merging that PR publishes to npm
with provenance (npm Trusted Publishing, no tokens).

Changes to the docs site or the playground don't need a changeset.

# Contributing

Thanks for helping! This is a pnpm monorepo:

| Path | What |
|---|---|
| `packages/input-cooldown` | the published package |
| `apps/website` | docs site (Next.js), https://input-cooldown.vercel.app |
| `apps/playground` | Vite playground with input-otp |
| `docs/design.md` | design notes |

## Setup

Node 24 and pnpm (the version is pinned in `package.json`, so
`corepack enable` picks it up).

```sh
pnpm install
pnpm build          # the apps import the library from its dist/
pnpm test
pnpm type-check
pnpm check:package  # publint, arethetypeswrong and size-limit
pnpm dev            # playground
pnpm dev:website    # docs site on :3050
```

## Branches

- **`develop`** is where work lands. Open your PR against `develop`.
- **`main`** is what's released. It only receives PRs from `develop`, plus
  the automated "Version Packages" and "sync" PRs.

Branch names: `feat/…`, `fix/…`, `docs/…`, `chore/…`. Commit messages follow
[Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`,
`docs:`, `test:`, `chore:`, `ci:`), kept small and focused.

## Changesets

A PR that changes the published code (`packages/input-cooldown/src` or its
build config) needs a changeset, and CI checks for one:

```sh
pnpm changeset
```

Pick the bump and write one or two lines for the changelog, from the user's
point of view:

- **patch:** bug fixes and internal changes users don't notice;
- **minor:** new options, components or exports;
- **major:** anything that breaks existing code.

Changes to the docs site, the playground, tests, docs or tooling don't need
one.

## Releasing

Maintainers only. Nothing is published by hand: there are no npm tokens.

1. Open a PR from `develop` to `main` and merge it with a merge commit.
2. The **Release** workflow opens a "chore: version packages" PR on `main`.
   It bumps the version, writes `CHANGELOG.md` and removes the changesets.
3. Merge that PR. The workflow publishes to npm through
   [Trusted Publishing](https://docs.npmjs.com/trusted-publishers), with
   provenance, then creates the git tag and the GitHub Release.
4. The workflow opens a "chore: sync main into develop" PR. Merge it with a
   merge commit, so `develop` has the new version before the next release.

PRs opened by the workflow (steps 2 and 4) don't trigger CI on their own,
because GitHub doesn't run workflows for PRs created with `GITHUB_TOKEN`. To
run CI on one, close and reopen it.

A push to `main` without pending changesets (a docs-only release, for
example) runs the workflow too, but publishes nothing: the version is
already on npm.

## Docs site

The site content is translated on purpose
(`apps/website/src/content/<locale>/` and `apps/website/messages/`). When you
change an English page, change the other languages too, or open an issue so
someone can. Everything else in the repo (README, comments, commits, these
docs) is in English.

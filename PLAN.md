# input-cooldown: what's next

State on 2026-11-29: `input-cooldown@0.1.0` is on npm. The docs site
(https://input-cooldown.vercel.app) supports 5 languages and was redesigned on
`feat/redesign`. This file lists what we could improve later, grouped by area
and roughly ordered by value.

Tags: **[S]** small (an hour or two), **[M]** medium (a day), **[L]** large.

## 1. Housekeeping (do first)

- [x] **One language for the repo's Markdown: English.** **[S]**
  The README, code comments and commits are already in English, but
  `docs/design.md` is in Portuguese.
  - Translate `docs/design.md`.
  - From now on, write repo docs in English.
  - The site content (`apps/website/src/content/<locale>/*.mdx` and
    `messages/*.json`) stays translated on purpose. That is the product, not
    repo docs.
- [x] **Link the docs site.** Put https://input-cooldown.vercel.app in the
  README and in the package `homepage` (today it points to the GitHub
  README). **[S]**
- [x] **Favicon and Open Graph image.** `/favicon.ico` returns 404 today.
  Reuse the logo mark and the pixel wordmark. **[S]**
- [x] **Clean up merged local branches** (`feat/i18n`, then
  `feat/redesign` once it's merged). **[S]**

## 2. Release & quality

- [x] **CI on GitHub Actions:** install, type-check, test and build the
  library and the site on every PR. **[S]**
- [x] **npm Trusted Publishing** from a workflow on tag or release. This
  replaces personal tokens, so we never paste one again, and publishes with
  provenance. **[S]**
- [x] **Changesets** for versioning and a `CHANGELOG.md`. **[S]**
- [x] **Package checks:** `publint` and `@arethetypeswrong/cli` for the
  `exports` map and types (cjs/esm), and `size-limit` to keep the bundle small
  and show its size in the README. **[S]**
- [x] **More tests:**
  - SSR markup with `renderToString`;
  - two stores with the same `storageKey`, both using `autoStart`;
  - a clock that moves backwards;
  - private mode where `localStorage` throws. **[M]**
- [ ] **Native review of translations:** fr, es and zh were written without a
  native speaker. Also decide whether pt-BR is worth adding next to
  pt-PT. **[M]**
  - Done: a non-native review pass (fr, es, zh messages). Still open: native
    reviewers, through one "Native review" issue per language.
  - pt-BR: on hold until someone asks for it.

## 3. The component

Keep the API small. Add things only when a real use case asks for them.

- [x] **One copy of the core in the bundle.** `tsup` builds `index` and
  `core` separately, so `dist/index.js` has its own copy of the core. An app
  that imports both `input-cooldown` and `input-cooldown/core` gets two
  `getDefaultStorage()` singletons, and same-key stores on the page don't
  sync across the two imports. Fixed with an esbuild plugin that keeps
  `./core` external in the React build (no `splitting`, so the core never
  gets the `'use client'` banner), checked by `scripts/check-dist.mjs`.
  **[S]**
- [x] **`asChild` on `Cooldown.Trigger`**, to compose with any design-system
  button (Radix Slot pattern). **[M]**
- [x] **`useCooldownProgress()`:** a smooth 0–1 progress value driven by
  requestAnimationFrame, from `startedAt` and `endsAt`. The site's progress
  ring and pixel wordmark both rebuild this by hand. **[S]**
- [x] **Localised formatting:** a `formatRemaining` option based on
  `Intl.NumberFormat` and `Intl.DurationFormat` when available, for example
  "1 min 05 s". **[S]**
- [x] **SSR with a cookie:** the server reads the persisted state, so the
  first HTML already shows `counting` instead of `hydrating`. This needs a
  small server helper for Next.js (App Router), plus docs. **[M]**
- [x] **Development warnings:**
  - a backoff `duration` with more steps than `maxAttempts` (the extra steps
    are never used). The opposite, more attempts than steps, is documented
    behavior (the last step repeats), so it doesn't warn;
  - an empty `storageKey`;
  - the same `storageKey` used with different options. **[S]**
- [x] **`BroadcastChannel` sync** as an option, next to the `storage` event.
  It would also cover memory storage across tabs. **[S]**
- [x] **React 16.14 and 17 support** with a small `useSyncExternalStore`
  shim of our own instead of the `use-sync-external-store/shim` package, so
  there are still no dependencies. The floor is 16.14, not 16.8: the build
  uses `react/jsx-runtime`, which first shipped in 16.14. **[S]**

## 4. Other platforms

The core (`input-cooldown/core`) does not depend on React, so adapters stay
thin.

- [x] **Vanilla / web component:** `<cooldown-button>` and `bindTrigger()`
  at `input-cooldown/element`, plus a documented example that uses
  `createCooldownStore` directly. **[M]**
- [x] **Vue** (`input-cooldown/vue`, composables) and **Svelte**
  (`input-cooldown/svelte`, a store with no dependency on svelte). Shipped as
  subpath exports of the same package. **[M] each**
- [x] **Solid** (`input-cooldown/solid`) and **React Native**
  (`input-cooldown/native`: AsyncStorage adapter, AppState instead of
  `visibilitychange`). The core gained a `visibility` option and
  `StorageAdapter.pending()` for this. **[M] each**
- [x] **Angular** (`input-cooldown/angular`, signals), added to the original
  list. Angular 19+, see `docs/design.md` §3.11. **[M]**
- Shared by all of them: `triggerAttributes()`, `createAnnouncer()` and
  `initialProgress()` / `watchProgress()` in the core.

## 5. Ecosystem & adoption

- [x] **shadcn/ui registry:** `resend-button` (ui) and `otp-verification`
  (block), served from `/r/*.json` on the docs site and built by
  `shadcn build` before `next build`. Docs at `/recipes/shadcn`. **[M]**
  - Works with both the Radix and the Base UI styles. The button uses
    `useCooldown` directly instead of `Cooldown.Trigger asChild`, because the
    shadcn CLI strips `asChild` when it installs into a Base UI project
    (Base UI composes with `render`). In your own code, `asChild` still works
    with either Button.
  - No Base UI-style `render` prop on `Cooldown.Trigger` for now, to keep the
    API small. Add it if someone asks.
  - Registry code only uses APIs that are already on npm (0.2.0).
- [x] **Recipes in the docs:** Next.js server actions (Upstash Ratelimit,
  `reset` → `endsAt`), Supabase Auth, Clerk, Auth.js, and React Router &
  TanStack Start. Each was checked against the official docs. **[M]**
- [x] **Post:** `docs/post/post.mdx` (blog), `docs/post/thread.md` (LinkedIn
  and X/Bluesky) and `docs/post/reload.gif`, also in the README. Publishing is
  manual. **[S]**

## 6. Docs site

- [x] **Mobile table of contents:** below `xl`, a pill at the bottom shows the
  current section and opens a bottom sheet (Base UI `Drawer`). **[M]**
- [x] **Search** (⌘K, Ctrl+K or `/`) across the docs, per locale. The index is
  built at build time into `/search-index/<locale>.json` and loaded on first
  open; matching is accent-insensitive, with no search library. **[M]**
- [x] **Playground page** (`/playground`): every option as a control, a live
  preview against a fake server, and the generated code. **[M]**
- [x] **No-JS fallback for `Reveal`:** a `<noscript>` style shows the sections
  when JavaScript is off. **[S]**
- [x] **Keep demo state when switching feature tabs:** every panel stays
  mounted, the inactive ones are `hidden`. **[S]**
- [x] **Analytics** (Vercel Analytics), rendered only on Vercel builds. It
  starts collecting once Web Analytics is enabled in the Vercel project
  (Analytics → Enable) and the site is redeployed. **[S]**

## Suggested order

1. Section 1 and the first three items of section 2: cheap, and they make
   every next release safer.
2. `useCooldownProgress`, `asChild` and the shadcn registry item: the
   biggest gain in adoption for the effort.
3. SSR with a cookie, then other platforms, driven by what users ask for.

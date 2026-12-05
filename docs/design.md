# input-cooldown: analysis and design

`input-cooldown` is a headless primitive for the "resend code" button. It is
meant as a companion to
[`input-otp`](https://github.com/guilhermerodz/input-otp), by Guilherme Rodz.

## 1. What makes input-otp work

The whole package is about 840 lines, and almost all of it is in
`src/input.tsx`.

| Trait | How input-otp does it | How input-cooldown does it |
|---|---|---|
| Dependencies | None; React is only a peer dependency | None; React is an optional peer dependency (the core works without React) |
| Build | `tsup`, CJS + ESM, `'use client'` | Same; `'use client'` goes only on the React entry |
| Headless API | `render` prop **or** `children` + Context | `children` as a render function **or** compound parts (`Root/Trigger/Value/Announcer`) |
| Controlled or not | `value`/`onChange` or `defaultValue` | `Root` creates the state itself **or** takes `cooldown={useCooldown(...)}` |
| Styling | `data-input-otp-*` attributes | `data-state`, `data-remaining`, `aria-disabled` |
| Hard cases | iOS paste, password manager badge, `:autofill`, `<noscript>`, `translate="no"`, `nonce` for CSP | Drift, reload, multiple tabs, hidden tab, SSR, changed system clock, blocked localStorage |

The main lesson is that nobody picks input-otp for its API. They pick it
because it has already fixed the bugs you would only find in production.
input-cooldown follows the same recipe: a small API and a lot of care for the
hard cases.

## 2. Does something similar exist?

It does, but nothing that became the standard:

- [Auth0 `useResend`](https://auth0.com/docs/libraries/acul/react-sdk/API-Reference/Hooks/useResend): tied to the Auth0 SDK.
- [`@mzaleski/use-send-code`](https://www.npmjs.org/package/@mzaleski/use-send-code): restores state from a server cookie and has READY/COOLDOWN/SENDING/RESTORING states.
- [`@crup/react-timer-hook`](https://crup.github.io/react-timer-hook/use-cases/core): a generic timer with an OTP resend recipe.
- [react-countdown](https://docsearch.algolia.com/mcp/docs/repo/ndresx/react-countdown), [react-time-sync](https://github.com/peterjuras/react-time-sync) and [react-countdown-hook](https://www.npmjs.com/package/react-countdown-hook): generic countdowns, without resend semantics.

None of them combines headless, composable, SSR, cross-tab sync, the server
as the source of truth and accessibility. What sets this project apart is that
quality, not novelty.

## 3. Design decisions

### 3.1 Store the absolute `endsAt`, never the remaining seconds
What gets persisted is `{ startedAt, endsAt, attempt }`, in epoch ms. The
remaining time is always computed as `endsAt - Date.now()`. As a result:
- there is no `setInterval` drift;
- reload works without any extra code;
- background tab throttling no longer matters.

### 3.2 A hidden tab does **not** pause time
The original brief asked to "pause when the tab is hidden". That is wrong for
a resend cooldown: the server's rate limit counts wall-clock time. If the
timer pauses, the button says "wait 20s" when the server would already accept
the resend.

What the package does:
- when the tab becomes hidden, it stops re-rendering and schedules **a single**
  timeout for the end of the cooldown;
- on `visibilitychange`, it recomputes the state.

### 3.3 Tick aligned to the second
Instead of `setInterval(1000)`, the package schedules a
`setTimeout(remainingMs % 1000)`, which fires exactly when the displayed
number changes. This avoids jumps like 3 → 1 (see `nextTickDelay` in
`core/time.ts`).

### 3.4 The server is the source of truth
`onResend` can return `{ retryAfter }` (for example, the `Retry-After` header
of a 429) or `{ endsAt }`. That value takes precedence over `duration`. There
is also `start({ retryAfter })` for imperative cases. Client state is only
there for the user experience.

### 3.5 States
```
hydrating → idle ──trigger──▶ loading ──ok──▶ counting ──▶ ready ──trigger──▶ loading …
                                   └──error──▶ error (can retry right away; does not count as an attempt)
                                   counting ──(attempt = maxAttempts)──▶ exhausted
```
- `hydrating`: the snapshot on the server and during hydration. It makes the
  server-rendered HTML match the client's first render.
- `exhausted`: added on top of the original brief's states, for when
  `maxAttempts` is reached.

### 3.6 Persistence and sync
- The `localStorage` adapter wraps every access in try/catch. In private mode,
  with a full quota or with storage blocked, it falls back to memory and the
  button never breaks.
- Across tabs, sync uses the `storage` event, which only fires in the *other*
  tabs. That is exactly the case that matters.
- On the same page, an internal bus syncs components that share a
  `storageKey`.
- `expiresAfter` (15 min by default) discards old state. Without it, a login
  weeks later would start at step 3 of the backoff.

### 3.7 Changed system clock
If `now < startedAt`, meaning the clock moved back (by hand or an NTP
correction), the remaining time is capped at `endsAt - startedAt` instead of
growing. The store then rebases the persisted state to start from `now`, so
the countdown keeps going instead of freezing until the clock catches up.

### 3.8 Accessibility
- The button uses `aria-disabled` instead of `disabled`, so it stays
  focusable. It also uses `aria-busy` while sending.
- `Cooldown.Announcer` is a `role="status"` region with polite aria-live. It
  speaks **only when the status changes** (start, ready, error, exhausted),
  never every second.
- `Cooldown.Value` is not a live region, so the time shows up in the button's
  accessible name without being read aloud every second.

### 3.9 `storageKey`, not `key`
`key` is reserved by React: `<Cooldown.Root key="...">` would never arrive as
a prop. This came up in the first test and is why the name changed.

### 3.10 React 16.14 or newer
The adapter uses `useSyncExternalStore`, which is built in from React 18 on.
For 16.14 and 17 it falls back to a small shim of its own
(`src/use-sync-external-store.ts`) instead of depending on
`use-sync-external-store`. The shim's first render always uses the server
snapshot, so `hydrate()` matches the server HTML, then a layout effect
switches to the real snapshot before paint.

The floor is 16.14 and not 16.8 (where hooks arrived) because the build uses
the automatic JSX runtime, `react/jsx-runtime`, which first shipped in
16.14. CI runs `test/compat.test.tsx` on React 17 and 18; the main test job
runs everything on 19.

### 3.11 Adapters for other frameworks
Each framework gets a subpath of the same package (`input-cooldown/vue`,
`/svelte`, `/solid`, `/angular`, `/native`, `/element`) instead of its own
package: one version, one changelog, one Trusted Publisher. The frameworks
are optional peer dependencies.

- **One core.** Every adapter imports `./core`, which the build keeps
  external (the same esbuild plugin as the React entry), so all entries share
  `dist/core.*`: one default storage per page. `scripts/check-dist.mjs`
  checks this for every adapter.
- **Shared helpers, thin adapters.** The parts every UI needs live in the
  core: `triggerAttributes()` (ARIA and `data-*`), `createAnnouncer()` (speak
  only on status changes) and `initialProgress()` / `watchProgress()`. An
  adapter only maps the store to the framework's reactivity.
- **Server snapshot first, everywhere.** Like the React hook, every adapter
  renders `getServerSnapshot()` on the server and during hydration, then
  switches to the live state once mounted: Vue `onMounted`, Solid `onMount`,
  Angular `afterNextRender`, Svelte a microtask after the synchronous
  hydration. That is what keeps SSR without mismatches, with `serverState`
  too.
- **Two optional extension points in the core**, for React Native but not
  tied to it: a `visibility` option (`{ hidden, subscribe }`, default
  `document.visibilityState`) so AppState can drive the hidden-tab logic, and
  `StorageAdapter.pending(key)` for async storages, which keeps the cooldown
  `hydrating` and `autoStart` waiting until the key has loaded.
- **Angular 19+**, not 17: the progress signal is written inside an
  `effect`, which only became allowed by default in 19, and 17 and 18 are
  out of support. No decorators, so no `ng-packagr`.
- **Svelte has no dependency on svelte**: the store contract is a plain
  `subscribe`, which works with `$store` in Svelte 4 and 5.

## 4. API

```ts
useCooldown({
  storageKey: string,                // persistence and sync
  duration?: number | number[],      // seconds; array = backoff (default 30)
  maxAttempts?: number,
  expiresAfter?: number,             // seconds after the end (default 900)
  storage?: StorageAdapter,          // default localStorage → memory
  onResend?: () => void | { retryAfter?, endsAt? } | Promise<…>,
  autoStart?: boolean,               // starts counting if nothing is persisted
  onReady?, onError?, now?,
}) => {
  status, remaining, endsAt, startedAt, attempt, attemptsLeft, canResend, error,
  trigger(): Promise<boolean>, start({ retryAfter?, endsAt?, countAttempt? }), reset(),
}
```

Components: `Cooldown.Root`, `Cooldown.Trigger`, `Cooldown.Value` and
`Cooldown.Announcer`. `CooldownContext` and `useCooldownContext` are exported
too.

The core, without React, lives in `input-cooldown/core`:
`createCooldownStore`, `createLocalStorage`, `createMemoryStorage`,
`formatRemaining` and the time helpers.

## 5. Repository layout

```
packages/input-cooldown/
  src/core/*.ts                            core without React (store, storage, cookie, a11y, progress…)
  src/use-cooldown.ts                      useSyncExternalStore (with a shim for React 16.14/17)
  src/cooldown.tsx                         compound components
  src/{element,vue,svelte,solid,angular,native}.ts   framework adapters
  test/                                    vitest + jsdom
apps/playground/                           Vite + input-otp + fake server with 429
apps/website/                              docs site (Next.js + next-intl, 5 languages)
```

The site follows the information architecture of Sonner and input-otp, with a
minimal look (Tailwind v4, motion, Geist and Geist Mono fonts):
- **Landing** (`/`), without a frame: sections are separated by space.
  - **Hero:** title, `npm install` with a copy button and a live demo
    (input-otp + persisted resend). Below it are the attributes that
    `Cooldown.Trigger` renders at that moment (`data-state`,
    `data-remaining`, `aria-disabled`, `aria-busy`).
  - **Pixel wordmark**, only in the hero: a canvas bound to the same
    cooldown. It fades out as time passes and, once it ends, works as the
    resend button.
  - **Usage** and **features as tabs**, each with its own demo: Duration,
    Server-driven, Headless, In sync and Accessible (shows what the screen
    reader hears).
  - **"Why not a setInterval?"** with a simulated side-by-side comparison.
  - **Closing** in its own panel ("Stop resetting timers on F5.").
- **Docs:**
  - grouped sidebar (Basics / API / Guides) with an animated indicator;
  - "On this page" table of contents as a ruler (taken from the portfolio),
    with scroll spy;
  - previous/next navigation;
  - light/system/dark theme switcher;
  - npm and GitHub links in the header and footer.
- Code is highlighted at build time with shiki (light and dark themes through
  CSS variables), with no highlighting JavaScript on the client.
- Color tokens are CSS variables (light/dark) mapped into Tailwind with
  `@theme inline`. The `.btn`, `.link-trigger` and `.slot` classes stay plain
  CSS on purpose: the demos show how to style the headless component with
  `data-state` and `aria-disabled`.

### Internationalisation

- Languages: English (default, at the root), `pt` (pt-PT), `es`, `fr` and
  `zh` (Simplified Chinese). URLs: `/getting-started`, `/pt/getting-started`…
- **next-intl** for the short UI strings (`apps/website/messages/*.json`) and
  a middleware that detects the browser language and redirects `/` → `/pt`.
- **One MDX per language** for the docs content
  (`apps/website/src/content/<locale>/<page>.mdx`). A page missing in a
  language falls back to English instead of returning 404.
- Every page has the correct `<html lang>` and `hreflang` links.
- Because of the middleware, the site is no longer a static export: pages are
  still pre-rendered at build time, but the deploy is a regular Next.js
  project (on Vercel, without a custom Output Directory).
- **Adding a language:** add the code in `src/i18n/routing.ts`, create
  `messages/<code>.json` with the same keys as `en.json` and translate the MDX
  files in `src/content/<code>/`.

## 6. Status

The site is live at https://input-cooldown.vercel.app and the package is on
npm (`input-cooldown`). Releases are listed in
`packages/input-cooldown/CHANGELOG.md`.

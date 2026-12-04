# input-cooldown

[![npm](https://img.shields.io/npm/v/input-cooldown)](https://www.npmjs.com/package/input-cooldown)
[![bundle size](https://img.shields.io/bundlejs/size/input-cooldown)](https://bundlejs.com/?q=input-cooldown)

![The countdown keeps going after the page reloads](https://raw.githubusercontent.com/nuelst/input-cooldown/main/docs/post/reload.gif)

Headless, drift-free **resend / cooldown** primitive for React, with adapters
for Vue, Svelte, Solid, Angular, React Native and plain web components. The
companion to [`input-otp`](https://github.com/guilhermerodz/input-otp).

**Docs:** https://input-cooldown.vercel.app

- Stores an absolute `endsAt`, so no `setInterval` drift
- Survives reloads (localStorage, safe in private mode)
- Syncs across tabs and across components with the same `storageKey`
- Hidden tabs keep real time but stop re-rendering
- SSR-safe: `hydrating` by default, or the real state from a cookie, with no
  hydration mismatch
- Server is the source of truth (`Retry-After` → `{ retryAfter }`)
- Backoff schedule and `maxAttempts`
- Accessible: `aria-disabled`, a live region that speaks only on status changes
- `asChild` on the trigger, a progress hook for rings and bars, localised
  durations with `Intl`
- React 16.14 to 19, plus [other frameworks](#other-frameworks)
- Zero dependencies, about 2.8 kB min+brotli for the components (1.5 kB for
  the vanilla store at `input-cooldown/core`), checked by `size-limit` in CI

```tsx
import { Cooldown } from 'input-cooldown'

<Cooldown.Root
  storageKey={`otp:${email}`}
  duration={[30, 60, 120]}
  maxAttempts={5}
  autoStart
  onResend={async () => {
    const res = await fetch('/api/otp/resend', { method: 'POST' })
    if (res.status === 429) return { retryAfter: Number(res.headers.get('Retry-After')) }
    if (!res.ok) throw new Error('Failed')
  }}
>
  <Cooldown.Trigger>
    {cd => (cd.status === 'counting' ? <>Resend in <Cooldown.Value /></> : 'Resend code')}
  </Cooldown.Trigger>
  <Cooldown.Announcer />
</Cooldown.Root>
```

Or use the hook directly: `const cd = useCooldown({ storageKey, ... })`.
Style with `[data-state="counting" | "ready" | ...]` and `[aria-disabled]`.

## Other frameworks

The core has no framework in it, so each adapter is a thin layer over the
same store, in the same package:

| Import | For | API |
|---|---|---|
| `input-cooldown/element` | no framework | `<cooldown-button>`, `bindTrigger()` |
| `input-cooldown/vue` | Vue 3.3+ | `useCooldown()`, `useCooldownProgress()` |
| `input-cooldown/svelte` | Svelte 4 and 5 | `cooldown()` store, `progress()` |
| `input-cooldown/solid` | Solid 1.6+ | `createCooldown()`, `createCooldownProgress()` |
| `input-cooldown/angular` | Angular 19+ | `injectCooldown()`, `injectCooldownProgress()` |
| `input-cooldown/native` | React Native 0.65+, Expo | `useCooldown()`, `createAsyncStorage()`, `useCooldownAnnouncer()` |
| `input-cooldown/core` | anything else | `createCooldownStore()` and helpers |

Every framework is an optional peer dependency: install only the one you use.
See the [docs](https://input-cooldown.vercel.app/frameworks/vanilla) for each.

## Development

```sh
pnpm install
pnpm test        # vitest
pnpm type-check
pnpm build       # packages/input-cooldown/dist
pnpm dev         # playground (Vite) with input-otp
pnpm dev:website # docs site (Next.js) on :3050
pnpm build:website  # production build of the docs site
```

[Docs](https://input-cooldown.vercel.app) are available in English, Português, Español, Français and 中文.
Design notes: [docs/design.md](https://github.com/nuelst/input-cooldown/blob/main/docs/design.md).
Contributing: [CONTRIBUTING.md](https://github.com/nuelst/input-cooldown/blob/main/CONTRIBUTING.md).

# input-cooldown

[![npm](https://img.shields.io/npm/v/input-cooldown)](https://www.npmjs.com/package/input-cooldown)
[![bundle size](https://img.shields.io/bundlejs/size/input-cooldown)](https://bundlejs.com/?q=input-cooldown)

Headless, drift-free **resend / cooldown** primitive for React. The companion
to [`input-otp`](https://github.com/guilhermerodz/input-otp).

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
- React 16.14 to 19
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

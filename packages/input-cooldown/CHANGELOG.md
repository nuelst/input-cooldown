# input-cooldown

## 0.3.0

### Minor Changes

- [#17](https://github.com/nuelst/input-cooldown/pull/17) [`1436015`](https://github.com/nuelst/input-cooldown/commit/14360156f6bfe44fbdf8db1b4e5a403f119a8181) Thanks [@nuelst](https://github.com/nuelst)! - Add framework-agnostic helpers to `input-cooldown/core`: `triggerAttributes()` for the trigger's ARIA and data attributes, `createAnnouncer()` for live-region messages that only speak on status changes, and `initialProgress()` / `watchProgress()` for smooth progress. The React components now use them, with no change in behavior.

- [#19](https://github.com/nuelst/input-cooldown/pull/19) [`1a8df9c`](https://github.com/nuelst/input-cooldown/commit/1a8df9c7d70eff8b2be94e60f18e290fa1ae5e0a) Thanks [@nuelst](https://github.com/nuelst)! - Add `input-cooldown/angular`: `injectCooldown()` returns the cooldown as signals (`state`, `status`, `remaining`, `canResend`, `attributes`) plus `trigger()`, `start()` and `reset()`, and `injectCooldownProgress()` a progress signal. Angular 19+, with or without zone.js; the real state takes over in `afterNextRender`, so SSR and hydration match.

- [#21](https://github.com/nuelst/input-cooldown/pull/21) [`51e4fa6`](https://github.com/nuelst/input-cooldown/commit/51e4fa68612ec7a7b981c4afb451fb81707e3a46) Thanks [@nuelst](https://github.com/nuelst)! - Add `input-cooldown/element`, for pages without a framework: a `<cooldown-button>` custom element (no shadow DOM, wraps your own button) registered with `defineCooldownElement()`, and `bindTrigger(button, store)` to wire any button to a cooldown store.

- [#22](https://github.com/nuelst/input-cooldown/pull/22) [`aa8fa98`](https://github.com/nuelst/input-cooldown/commit/aa8fa98d2050fcce4fef38025b57c15c3709ae6d) Thanks [@nuelst](https://github.com/nuelst)! - Add `input-cooldown/native` for React Native and Expo: `useCooldown()` with AppState for visibility, `createAsyncStorage(AsyncStorage)` to persist across restarts, `useCooldownAnnouncer()` for VoiceOver/TalkBack, and `useCooldownProgress()`. The core gains two optional extension points for this: a `visibility` option (default: `document.visibilityState`) and `StorageAdapter.pending(key)` for async storages, which keeps the cooldown `hydrating` (and `autoStart` waiting) until the key has loaded. The localStorage adapter no longer assumes `window.addEventListener` exists.

- [#23](https://github.com/nuelst/input-cooldown/pull/23) [`27f5228`](https://github.com/nuelst/input-cooldown/commit/27f5228429f4910256c9a8d74ecf58d36bc2dd5d) Thanks [@nuelst](https://github.com/nuelst)! - Add `input-cooldown/solid`: `createCooldown()` with reactive getter fields (`cd.status`, `cd.remaining`) and `createCooldownProgress()`, for Solid 1.6+. The server snapshot renders first, so SSR and hydration match.

- [#24](https://github.com/nuelst/input-cooldown/pull/24) [`23016ef`](https://github.com/nuelst/input-cooldown/commit/23016ef87c982702f2da0fe84e50f1a6ac5e4eac) Thanks [@nuelst](https://github.com/nuelst)! - Add `input-cooldown/svelte`: `cooldown()` returns a Svelte store (`$cd`) with `trigger()`, `start()` and `reset()`, and `progress(cd)` a store of the elapsed fraction. It follows the store contract, so it works in Svelte 4 and 5 without depending on svelte.

- [#20](https://github.com/nuelst/input-cooldown/pull/20) [`2bfee4e`](https://github.com/nuelst/input-cooldown/commit/2bfee4e24c11dfd7bfec643093bc9eb4408b8872) Thanks [@nuelst](https://github.com/nuelst)! - Add `input-cooldown/vue`: `useCooldown()` and `useCooldownProgress()` composables for Vue 3.3+. The state is a read-only reactive object, `storageKey` can be a ref or getter, and SSR/hydration render the server snapshot first, like the React hook.

## 0.2.0

### Minor Changes

- [#12](https://github.com/nuelst/input-cooldown/pull/12) [`a0ae7b6`](https://github.com/nuelst/input-cooldown/commit/a0ae7b6b7a6b98b6e2d88532ea02e40a8e5a4492) Thanks [@nuelst](https://github.com/nuelst)! - Add `asChild` to `Cooldown.Trigger`, to render your design system's button or a link instead of the native `<button>`. Props, refs and event handlers are merged into the child (the child's `onClick` runs first and can cancel with `preventDefault()`). No new dependencies.

- [#13](https://github.com/nuelst/input-cooldown/pull/13) [`090cea5`](https://github.com/nuelst/input-cooldown/commit/090cea5201cb6ccb1c313e69d2e8cae66f3692cd) Thanks [@nuelst](https://github.com/nuelst)! - Add `withBroadcast(storage)` to sync any storage across tabs with a `BroadcastChannel`, for storages that have no cross-tab event of their own (memory, cookies, custom adapters). Without `BroadcastChannel` it returns the storage unchanged.

- [#11](https://github.com/nuelst/input-cooldown/pull/11) [`f8623b5`](https://github.com/nuelst/input-cooldown/commit/f8623b5505f88932c4a94a40496da5ae167ac4fe) Thanks [@nuelst](https://github.com/nuelst)! - Add `formatDuration(seconds, { locale, style })` to the core for localised labels, such as "1 min, 5 sec" in English or "1 min e 5 s" in Portuguese. It uses `Intl.DurationFormat` when the runtime has it and falls back to `Intl.NumberFormat` units. Pass it to `<Cooldown.Value format={…} />`.

- [#9](https://github.com/nuelst/input-cooldown/pull/9) [`6632865`](https://github.com/nuelst/input-cooldown/commit/6632865e1f16b6a6f04b678d04adee3ca1bc0849) Thanks [@nuelst](https://github.com/nuelst)! - Add `useCooldownProgress()`, a 0 to 1 value that moves on every animation frame while counting, for smooth progress bars and rings. It reads `<Cooldown.Root>` or takes a cooldown from `useCooldown`. The core gets the matching `progressAt(state, now)` helper.

- [#14](https://github.com/nuelst/input-cooldown/pull/14) [`364ab4b`](https://github.com/nuelst/input-cooldown/commit/364ab4bd787f1074d9c6c3ccdfcbc90d67d022f4) Thanks [@nuelst](https://github.com/nuelst)! - Support React 16.14 and 17. On versions without `useSyncExternalStore`, a small built-in shim takes its place, so there are still no dependencies. SSR and hydration work the same way.

- [#14](https://github.com/nuelst/input-cooldown/pull/14) [`856747c`](https://github.com/nuelst/input-cooldown/commit/856747c091424739c79f5f05b568c45465286f4c) Thanks [@nuelst](https://github.com/nuelst)! - Render the real cooldown on the server. `createCookieStorage()` keeps the state in a cookie, `getServerCooldown()` reads it in a server component and the new `serverState` option makes the first HTML show `counting` instead of `hydrating`, with no hydration mismatch. `cooldownCookie()` and `serializeCooldownCookie()` let a server action set the cookie itself.

### Patch Changes

- [#10](https://github.com/nuelst/input-cooldown/pull/10) [`18fb931`](https://github.com/nuelst/input-cooldown/commit/18fb931ed1889b6eb0644962bf17da6ce4c3bdc0) Thanks [@nuelst](https://github.com/nuelst)! - Warn in development when `storageKey` is empty, when the same key is used with different `duration`, `maxAttempts` or `expiresAfter`, and when a backoff array has steps that `maxAttempts` never reaches. Production builds drop the checks.

- [#8](https://github.com/nuelst/input-cooldown/pull/8) [`4d5dd72`](https://github.com/nuelst/input-cooldown/commit/4d5dd72b52000d93f0f4cd69b00f39fc395a1a0f) Thanks [@nuelst](https://github.com/nuelst)! - The React entry now reuses `input-cooldown/core` instead of bundling its own copy. Apps that import both get one default storage, so same-key stores on the page stay in sync, and `input-cooldown` is about 4 kB smaller before compression.

## 0.1.1

### Patch Changes

- [#5](https://github.com/nuelst/input-cooldown/pull/5) [`34bbeba`](https://github.com/nuelst/input-cooldown/commit/34bbebafae09285687b16f7d30b1c4673d4f01cb) Thanks [@nuelst](https://github.com/nuelst)! - Fix: when the system clock moves backwards during a cooldown, the countdown no longer freezes at the full duration until the clock catches up. It restarts the full cooldown from the new time and keeps counting down.

- [#5](https://github.com/nuelst/input-cooldown/pull/5) [`8acb9b8`](https://github.com/nuelst/input-cooldown/commit/8acb9b8a5a60253703251b41a9b00f12ee5712c3) Thanks [@nuelst](https://github.com/nuelst)! - Point `homepage` to the docs site (https://input-cooldown.vercel.app) and declare `engines.node >= 18`.

## 0.1.0

- Initial release: `useCooldown`, the `Cooldown.*` compound components and the
  vanilla core at `input-cooldown/core`.

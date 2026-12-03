# input-cooldown

## 0.1.1

### Patch Changes

- [#5](https://github.com/nuelst/input-cooldown/pull/5) [`34bbeba`](https://github.com/nuelst/input-cooldown/commit/34bbebafae09285687b16f7d30b1c4673d4f01cb) Thanks [@nuelst](https://github.com/nuelst)! - Fix: when the system clock moves backwards during a cooldown, the countdown no longer freezes at the full duration until the clock catches up. It restarts the full cooldown from the new time and keeps counting down.

- [#5](https://github.com/nuelst/input-cooldown/pull/5) [`8acb9b8`](https://github.com/nuelst/input-cooldown/commit/8acb9b8a5a60253703251b41a9b00f12ee5712c3) Thanks [@nuelst](https://github.com/nuelst)! - Point `homepage` to the docs site (https://input-cooldown.vercel.app) and declare `engines.node >= 18`.

## 0.1.0

- Initial release: `useCooldown`, the `Cooldown.*` compound components and the
  vanilla core at `input-cooldown/core`.

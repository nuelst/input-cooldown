---
'input-cooldown': minor
---

Add `input-cooldown/angular`: `injectCooldown()` returns the cooldown as signals (`state`, `status`, `remaining`, `canResend`, `attributes`) plus `trigger()`, `start()` and `reset()`, and `injectCooldownProgress()` a progress signal. Angular 19+, with or without zone.js; the real state takes over in `afterNextRender`, so SSR and hydration match.

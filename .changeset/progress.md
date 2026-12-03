---
'input-cooldown': minor
---

Add `useCooldownProgress()`, a 0 to 1 value that moves on every animation frame while counting, for smooth progress bars and rings. It reads `<Cooldown.Root>` or takes a cooldown from `useCooldown`. The core gets the matching `progressAt(state, now)` helper.

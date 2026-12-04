---
'input-cooldown': minor
---

Add `input-cooldown/solid`: `createCooldown()` with reactive getter fields (`cd.status`, `cd.remaining`) and `createCooldownProgress()`, for Solid 1.6+. The server snapshot renders first, so SSR and hydration match.

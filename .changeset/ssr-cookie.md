---
'input-cooldown': minor
---

Render the real cooldown on the server. `createCookieStorage()` keeps the state in a cookie, `getServerCooldown()` reads it in a server component and the new `serverState` option makes the first HTML show `counting` instead of `hydrating`, with no hydration mismatch. `cooldownCookie()` and `serializeCooldownCookie()` let a server action set the cookie itself.

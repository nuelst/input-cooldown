---
'input-cooldown': patch
---

Warn in development when `storageKey` is empty, when the same key is used with different `duration`, `maxAttempts` or `expiresAfter`, and when a backoff array has steps that `maxAttempts` never reaches. Production builds drop the checks.

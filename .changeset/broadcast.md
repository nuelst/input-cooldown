---
'input-cooldown': minor
---

Add `withBroadcast(storage)` to sync any storage across tabs with a `BroadcastChannel`, for storages that have no cross-tab event of their own (memory, cookies, custom adapters). Without `BroadcastChannel` it returns the storage unchanged.

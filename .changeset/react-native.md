---
'input-cooldown': minor
---

Add `input-cooldown/native` for React Native and Expo: `useCooldown()` with AppState for visibility, `createAsyncStorage(AsyncStorage)` to persist across restarts, `useCooldownAnnouncer()` for VoiceOver/TalkBack, and `useCooldownProgress()`. The core gains two optional extension points for this: a `visibility` option (default: `document.visibilityState`) and `StorageAdapter.pending(key)` for async storages, which keeps the cooldown `hydrating` (and `autoStart` waiting) until the key has loaded. The localStorage adapter no longer assumes `window.addEventListener` exists.

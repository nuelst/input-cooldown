---
'input-cooldown': minor
---

Add framework-agnostic helpers to `input-cooldown/core`: `triggerAttributes()` for the trigger's ARIA and data attributes, `createAnnouncer()` for live-region messages that only speak on status changes, and `initialProgress()` / `watchProgress()` for smooth progress. The React components now use them, with no change in behavior.

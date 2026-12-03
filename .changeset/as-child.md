---
'input-cooldown': minor
---

Add `asChild` to `Cooldown.Trigger`, to render your design system's button or a link instead of the native `<button>`. Props, refs and event handlers are merged into the child (the child's `onClick` runs first and can cancel with `preventDefault()`). No new dependencies.

---
'input-cooldown': minor
---

Add `input-cooldown/svelte`: `cooldown()` returns a Svelte store (`$cd`) with `trigger()`, `start()` and `reset()`, and `progress(cd)` a store of the elapsed fraction. It follows the store contract, so it works in Svelte 4 and 5 without depending on svelte.

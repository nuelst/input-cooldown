---
'input-cooldown': patch
---

The React entry now reuses `input-cooldown/core` instead of bundling its own copy. Apps that import both get one default storage, so same-key stores on the page stay in sync, and `input-cooldown` is about 4 kB smaller before compression.

---
'input-cooldown': minor
---

Add `formatDuration(seconds, { locale, style })` to the core for localised labels, such as "1 min, 5 sec" in English or "1 min e 5 s" in Portuguese. It uses `Intl.DurationFormat` when the runtime has it and falls back to `Intl.NumberFormat` units. Pass it to `<Cooldown.Value format={…} />`.

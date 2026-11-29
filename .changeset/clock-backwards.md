---
'input-cooldown': patch
---

Fix: when the system clock moves backwards during a cooldown, the countdown no longer freezes at the full duration until the clock catches up. It restarts the full cooldown from the new time and keeps counting down.

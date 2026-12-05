# Short versions

Teasers for the blog post. Attach `reload.gif` to the first post of each.
Replace `<PORTFOLIO_URL>` and `<BLOG_POST_URL>` before posting.

## LinkedIn

Press F5 on almost any "Resend code in 0:30" button and the countdown starts over.

Then the user clicks resend, and the server, which still remembers the last send, answers 429.

Most of these buttons are a setInterval counting down in memory. That breaks on reload, drifts in background tabs, disagrees across two tabs, and ignores the rate limit your server already knows.

The fix is one timestamp: store when the cooldown ends, not how much is left.

I turned that into input-cooldown, a small open-source library for React (plus Vue, Svelte, Solid, Angular, React Native and a web component):

→ survives reloads and syncs across tabs
→ the server decides how long to wait (Retry-After)
→ SSR without a flash, via a cookie
→ accessible: announces status changes, not every second
→ a shadcn/ui block for OTP verification

I wrote up how it works and the bugs it avoids: <BLOG_POST_URL>

More of my work: <PORTFOLIO_URL>

#react #opensource #webdev #authentication #accessibility

## X / Bluesky thread

**1/5**
Press F5 on a "Resend code in 0:30" button.

Most of them start over. Then the server answers 429.

I built a small library so yours doesn't 🧵

**2/5**
The usual version is a setInterval counting down in memory.

It resets on reload, drifts when the tab is in the background, and two tabs show two different timers.

**3/5**
The fix: don't count. Store one timestamp, `endsAt`.

Seconds left = endsAt − now. Reloads, throttled tabs and other tabs all read the same value, so nothing drifts.

**4/5**
input-cooldown wraps that up:

• headless, next to input-otp
• the server decides (Retry-After → retryAfter)
• SSR via a cookie, no flash
• speaks status changes, not every second
• Vue, Svelte, Solid, Angular, RN, web component
• shadcn/ui block

**5/5**
How it works, with the bugs it avoids: <BLOG_POST_URL>

Docs and live demo: https://input-cooldown.vercel.app

More of what I build: <PORTFOLIO_URL>

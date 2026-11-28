import { Code } from '@/components/code'
import { Callout, DocHeader, H2 } from '@/components/prose'

export const metadata = { title: 'How it works' }

export default function Page() {
  return (
    <>
      <DocHeader
        title="How it works"
        lead="Most resend timers count down with setInterval. Here are the bugs that causes, and how input-cooldown avoids each one."
      />

      <H2>Absolute time, not a counter</H2>
      <p>The only thing stored is when the cooldown started and when it ends:</p>
      <Code code={`{ startedAt: 1764331200000, endsAt: 1764331230000, attempt: 1 }`} lang="json" />
      <p>
        The seconds left are always <code>endsAt - Date.now()</code>. Late timers,
        throttled tabs and reloads cannot make it drift, because nothing accumulates.
      </p>

      <H2>Ticks aligned to the second</H2>
      <p>
        Instead of <code>setInterval(1000)</code>, the next tick is scheduled for exactly
        when the displayed number changes (<code>remainingMs % 1000</code>). The label never
        skips from 3 to 1.
      </p>

      <H2>Hidden tabs keep counting</H2>
      <p>
        A resend cooldown mirrors a rate limit on the server, which runs on wall-clock
        time. Pausing while the tab is hidden would show “wait 20s” when the server already
        accepts the request. So time keeps running, but while the tab is hidden the store
        schedules a single timeout for the end and does not re-render. On{' '}
        <code>visibilitychange</code> it catches up.
      </p>

      <H2>Persistence and sync</H2>
      <ul>
        <li>State goes to <code>localStorage</code> under <code>input-cooldown:&lt;storageKey&gt;</code>.</li>
        <li>Every access is wrapped. In private mode, with a full quota or blocked storage, it falls back to memory and the button keeps working.</li>
        <li>Other tabs pick changes up from the <code>storage</code> event. Components on the same page share an in-memory bus.</li>
        <li>Old state is dropped <code>expiresAfter</code> seconds (default 900) after the cooldown ends. Someone who logs in next week does not start at the last backoff step.</li>
      </ul>

      <H2>Clock changes</H2>
      <p>
        If the user moves the system clock backwards, <code>endsAt - now</code> would
        grow. The remaining time is clamped to <code>endsAt - startedAt</code>, the full
        cooldown.
      </p>

      <H2>States</H2>
      <Code
        lang="text"
        code={`
hydrating → idle ─trigger→ loading ─ok→ counting → ready ─trigger→ loading …
                              └─throws→ error   (retry right away, no attempt counted)
                    counting with attempt = maxAttempts → exhausted`}
      />
      <Callout tone="warn">
        The client state only improves the experience. Always enforce the limit on the
        server too.
      </Callout>
    </>
  )
}

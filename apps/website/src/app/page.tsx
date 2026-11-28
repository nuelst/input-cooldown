import Link from 'next/link'

import { Code, highlightVariants } from '@/components/code'
import { HeroDemo } from '@/components/demos/hero-demo'
import {
  DurationDemo,
  ServerDemo,
  StylingDemo,
  SyncDemo,
} from '@/components/demos/section-demos'
import { SiteFooter, SiteHeader } from '@/components/site-header'
import { site } from '@/lib/site'

const usage = `
import { Cooldown } from 'input-cooldown'

export function ResendCode({ email }: { email: string }) {
  return (
    <Cooldown.Root
      storageKey={\`otp:\${email}\`}
      duration={30}
      autoStart
      onResend={() => api.sendCode(email)}
    >
      <Cooldown.Trigger>
        {cd =>
          cd.status === 'counting'
            ? <>Resend in <Cooldown.Value /></>
            : 'Resend code'
        }
      </Cooldown.Trigger>
      <Cooldown.Announcer />
    </Cooldown.Root>
  )
}
`

export default async function Home() {
  const [durationCode, serverCode, stylingCode] = await Promise.all([
    highlightVariants({
      fixed: `<Cooldown.Root storageKey="otp" duration={5}>`,
      backoff: `// 1st send: 3s, 2nd: 6s, then 12s
<Cooldown.Root storageKey="otp" duration={[3, 6, 12]}>`,
    }),
    highlightVariants({
      ok: `onResend={async () => {
  await api.sendCode()
  // nothing returned: uses \`duration\`
}}`,
      '429': `onResend={async () => {
  const res = await fetch('/api/otp/resend', { method: 'POST' })
  if (res.status === 429) {
    // the server decides how long to wait
    return { retryAfter: Number(res.headers.get('Retry-After')) }
  }
}}`,
      error: `onResend={async () => {
  // throwing sets status to "error".
  // No attempt is counted and the user can retry right away.
  throw new Error('Network error')
}}`,
    }),
    highlightVariants({
      link: `<Cooldown.Trigger className="link-trigger" />

.link-trigger[aria-disabled] { color: gray; cursor: not-allowed; }`,
      button: `<Cooldown.Trigger className="btn" />

.btn[data-state="counting"] { opacity: .6; }
.btn[data-state="error"] { color: red; }`,
      ring: `const { status, startedAt, endsAt } = useCooldownContext()
// endsAt is absolute: animate it with requestAnimationFrame
const progress = (Date.now() - startedAt) / (endsAt - startedAt)`,
    }, 'tsx'),
  ])

  return (
    <>
      <SiteHeader />
      <main className="landing">
        <section className="hero">
          <h1>{site.name}</h1>
          <p className="tagline">
            A headless, drift-free resend button for React.
            <br />
            The companion to <a href="https://input-otp.rodz.dev">input-otp</a>.
          </p>
          <HeroDemo />
          <div className="hero-actions">
            <Link href="/getting-started/" className="btn btn-solid">
              Documentation
            </Link>
            <a href={site.github} className="btn" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </section>

        <section className="landing-section">
          <h2>Installation</h2>
          <Code code="npm install input-cooldown" lang="bash" />
        </section>

        <section className="landing-section">
          <h2>Usage</h2>
          <p>
            Wrap your resend button. The countdown persists across reloads,
            syncs across tabs and never drifts.
          </p>
          <Code code={usage} title="resend-code.tsx" />
        </section>

        <section className="landing-section">
          <h2>Duration</h2>
          <p>
            Pass a number of seconds, or an array to back off on each attempt.
            Combine it with <code>maxAttempts</code> to stop after a few sends.
          </p>
          <DurationDemo code={durationCode} />
        </section>

        <section className="landing-section">
          <h2>Server-driven</h2>
          <p>
            The server owns the rate limit. Return <code>{'{ retryAfter }'}</code>{' '}
            from <code>onResend</code> and the button follows it.
          </p>
          <ServerDemo code={serverCode} />
        </section>

        <section className="landing-section">
          <h2>Headless</h2>
          <p>
            No styles shipped. Style with <code>data-state</code> and{' '}
            <code>aria-disabled</code>, or build anything from the hook.
          </p>
          <StylingDemo code={stylingCode} />
        </section>

        <section className="landing-section">
          <h2>In sync</h2>
          <p>
            Every cooldown with the same <code>storageKey</code> shares state on
            the page and across tabs.
          </p>
          <SyncDemo />
        </section>

        <section className="landing-section why">
          <h2>Why not a setInterval?</h2>
          <ul className="why-list">
            <li><strong>Drift.</strong> Intervals are delayed and throttled in background tabs. input-cooldown stores an absolute <code>endsAt</code>.</li>
            <li><strong>Reloads.</strong> A refresh resets most timers to 30s and lets users spam the button. This one is persisted.</li>
            <li><strong>Hidden tabs.</strong> Time keeps running, as it does on the server, but nothing re-renders.</li>
            <li><strong>SSR.</strong> A <code>hydrating</code> status keeps server and client markup equal.</li>
            <li><strong>Screen readers.</strong> Status changes are announced once, not every second.</li>
          </ul>
          <Link href="/how-it-works/" className="btn">How it works</Link>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}

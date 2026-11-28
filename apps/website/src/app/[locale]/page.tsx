import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { ReactNode } from 'react'

import { Code, highlightVariants } from '@/components/code'
import { HeroDemo } from '@/components/demos/hero-demo'
import {
  DurationDemo,
  ServerDemo,
  StylingDemo,
  SyncDemo,
} from '@/components/demos/section-demos'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Link } from '@/i18n/navigation'
import { alternates } from '@/lib/alternates'
import { site } from '@/lib/site'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  return { alternates: alternates(locale, '/') }
}

const rich = {
  code: (chunks: ReactNode) => <code>{chunks}</code>,
  strong: (chunks: ReactNode) => <strong>{chunks}</strong>,
  link: (chunks: ReactNode) => <a href="https://input-otp.rodz.dev">{chunks}</a>,
}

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

export default async function Home({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('landing')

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
            {t('tagline')}
            <br />
            {t.rich('companion', rich)}
          </p>
          <HeroDemo />
          <div className="hero-actions">
            <Link href="/getting-started" className="btn btn-solid">
              {t('documentation')}
            </Link>
            <a href={site.github} className="btn" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </section>

        <section className="landing-section">
          <h2>{t('installation')}</h2>
          <Code code="npm install input-cooldown" lang="bash" />
        </section>

        <section className="landing-section">
          <h2>{t('usage')}</h2>
          <p>{t('usageText')}</p>
          <Code code={usage} title="resend-code.tsx" />
        </section>

        <section className="landing-section">
          <h2>{t('duration')}</h2>
          <p>{t.rich('durationText', rich)}</p>
          <DurationDemo code={durationCode} />
        </section>

        <section className="landing-section">
          <h2>{t('server')}</h2>
          <p>{t.rich('serverText', rich)}</p>
          <ServerDemo code={serverCode} />
        </section>

        <section className="landing-section">
          <h2>{t('headless')}</h2>
          <p>{t.rich('headlessText', rich)}</p>
          <StylingDemo code={stylingCode} />
        </section>

        <section className="landing-section">
          <h2>{t('sync')}</h2>
          <p>{t.rich('syncText', rich)}</p>
          <SyncDemo />
        </section>

        <section className="landing-section why">
          <h2>{t('why')}</h2>
          <ul className="why-list">
            {(['whyDrift', 'whyReloads', 'whyHidden', 'whySsr', 'whyA11y'] as const).map(k => (
              <li key={k}>{t.rich(k, rich)}</li>
            ))}
          </ul>
          <Link href="/how-it-works" className="btn">
            {t('howItWorks')}
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}

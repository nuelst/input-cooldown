import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import type { ReactNode } from 'react'

import { Code, highlightVariants } from '@/components/code'
import { Hero } from '@/components/demos/hero-demo'
import { IntervalCompare } from '@/components/demos/interval-compare'
import {
  AccessibleDemo,
  DurationDemo,
  ServerDemo,
  StylingDemo,
  SyncDemo,
} from '@/components/demos/section-demos'
import { GithubIcon } from '@/components/icons'
import { InstallCommand } from '@/components/install-command'
import { Reveal } from '@/components/reveal'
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
  code: (chunks: ReactNode) => (
    <code className="rounded-md border border-line bg-subtle px-1 py-px font-mono text-[0.86em] text-fg">
      {chunks}
    </code>
  ),
  strong: (chunks: ReactNode) => <strong className="font-medium text-fg">{chunks}</strong>,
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

const primary =
  'inline-flex h-10 items-center gap-1.5 rounded-full bg-fg px-5 text-[14px] font-medium text-bg transition-opacity hover:opacity-85'
const secondary =
  'inline-flex h-10 items-center gap-2 rounded-full border border-line px-5 text-[14px] font-medium text-fg transition-colors hover:bg-subtle'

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
    highlightVariants(
      {
        link: `<Cooldown.Trigger className="link-trigger" />

.link-trigger[aria-disabled] { color: gray; cursor: not-allowed; }`,
        button: `<Cooldown.Trigger className="btn" />

.btn[data-state="counting"] { opacity: .6; }
.btn[data-state="error"] { color: red; }`,
        ring: `const { status, startedAt, endsAt } = useCooldownContext()
// endsAt is absolute: animate it with requestAnimationFrame
const progress = (Date.now() - startedAt) / (endsAt - startedAt)`,
      },
      'tsx',
    ),
  ])

  const features = [
    { key: 'duration', demo: <DurationDemo code={durationCode} /> },
    { key: 'server', demo: <ServerDemo code={serverCode} /> },
    { key: 'headless', demo: <StylingDemo code={stylingCode} /> },
    { key: 'sync', demo: <SyncDemo /> },
    { key: 'a11y', demo: <AccessibleDemo /> },
  ] as const

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl">
        <Hero
          intro={
            <>
              <a
                href={site.inputOtp}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-bg px-3 py-1 text-[12.5px] text-muted transition-colors hover:text-fg"
              >
                {t('eyebrow')}
                <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-px group-hover:-translate-y-px" aria-hidden />
              </a>
              <h1 className="mt-6 text-[40px] leading-[1.04] font-semibold tracking-[-0.045em] text-balance text-fg sm:text-[56px]">
                {t('title')}
              </h1>
              <p className="mt-5 max-w-[460px] text-[16.5px] leading-relaxed text-pretty text-muted">
                {t('subtitle')}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/getting-started" className={primary}>
                  {t('getStarted')}
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
                <InstallCommand />
              </div>
            </>
          }
        />

        {/* Usage */}
        <section className="grid gap-8 px-5 py-20 sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:py-28">
          <Reveal>
            <p className="font-mono text-[12px] text-faint">{t('usageEyebrow')}</p>
            <h2 className="mt-3 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-fg">
              {t('usage')}
            </h2>
            <p className="mt-3 max-w-[380px] text-[15px] leading-relaxed text-muted">{t('usageText')}</p>
          </Reveal>
          <Reveal delay={0.05} className="min-w-0 [&_.code]:my-0">
            <Code code={usage} title="resend-code.tsx" />
          </Reveal>
        </section>

        {/* Features */}
        <section>
          <Reveal className="px-5 pt-16 pb-10 sm:px-10 lg:pt-20">
            <p className="font-mono text-[12px] text-faint">{t('featuresEyebrow')}</p>
            <h2 className="mt-3 max-w-[560px] text-[32px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance text-fg sm:text-[40px]">
              {t('featuresTitle')}
            </h2>
          </Reveal>
          {features.map((f, i) => (
            <div
              key={f.key}
              className="grid border-t border-line lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
            >
              <Reveal className="px-5 pt-10 sm:px-10 lg:py-12">
                <div className="lg:sticky lg:top-24">
                  <span className="font-mono text-[12px] text-faint tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 text-[22px] font-semibold tracking-[-0.02em] text-fg">
                    {t(f.key)}
                  </h3>
                  <p className="mt-2 max-w-[380px] text-[15px] leading-relaxed text-muted">
                    {t.rich(`${f.key}Text`, rich)}
                  </p>
                </div>
              </Reveal>
              <Reveal delay={0.05} className="min-w-0 px-5 pt-6 pb-10 sm:px-10 lg:border-l lg:border-line lg:py-12">
                {f.demo}
              </Reveal>
            </div>
          ))}
        </section>

        {/* Why not a setInterval */}
        <section className="grid gap-10 px-5 py-20 sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:py-28">
          <Reveal>
            <p className="font-mono text-[12px] text-faint">{t('whyEyebrow')}</p>
            <h2 className="mt-3 text-[28px] leading-tight font-semibold tracking-[-0.03em] text-fg">
              {t('why')}
            </h2>
            <p className="mt-3 max-w-[380px] text-[15px] leading-relaxed text-muted">{t('whyText')}</p>
            <ul className="mt-8 grid gap-3 text-[14px] leading-relaxed text-muted">
              {(['whyDrift', 'whyReloads', 'whyHidden', 'whySsr', 'whyA11y'] as const).map(k => (
                <li key={k} className="flex gap-3">
                  <span aria-hidden className="mt-[9px] size-1 shrink-0 rounded-full bg-line-strong" />
                  <span>{t.rich(k, rich)}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/how-it-works"
              className="mt-8 inline-flex items-center gap-1.5 text-[14px] font-medium text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-fg"
            >
              {t('howItWorks')}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </Reveal>
          <Reveal delay={0.05} className="min-w-0">
            <IntervalCompare />
          </Reveal>
        </section>

        {/* Closing call to action */}
        <section className="px-5 pt-8 pb-24 sm:px-10">
          <Reveal className="relative overflow-hidden rounded-3xl border border-line bg-subtle/50 px-6 py-16 text-center sm:py-20">
            <div
              aria-hidden
              className="dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
            />
            <div className="relative">
              <h2 className="mx-auto max-w-[620px] text-[32px] leading-[1.1] font-semibold tracking-[-0.04em] text-balance text-fg sm:text-[42px]">
                {t('ctaTitle')}
              </h2>
              <p className="mx-auto mt-4 max-w-[460px] text-[15px] leading-relaxed text-pretty text-muted">
                {t('ctaText')}
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link href="/getting-started" className={primary}>
                  {t('getStarted')}
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
                <a href={site.github} target="_blank" rel="noreferrer" className={`${secondary} bg-bg`}>
                  <GithubIcon className="size-4" />
                  GitHub
                </a>
                <a href={site.npm} target="_blank" rel="noreferrer" className={`${secondary} bg-bg`}>
                  npm
                </a>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}

import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { Playground } from '@/components/playground'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { alternates } from '@/lib/alternates'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'playground' })
  return { title: t('title'), description: t('lead'), alternates: alternates(locale, '/playground') }
}

export default async function PlaygroundPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('playground')
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-10 lg:py-16">
        <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.03em] text-fg">{t('title')}</h1>
        <p className="mt-3 max-w-[560px] text-[16px] leading-relaxed text-muted">{t('lead')}</p>
        <div className="mt-10">
          <Playground />
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

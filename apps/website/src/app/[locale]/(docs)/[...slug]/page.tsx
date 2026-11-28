import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale } from 'next-intl'
import { setRequestLocale } from 'next-intl/server'

import { DocHeader } from '@/components/prose'
import { routing } from '@/i18n/routing'
import { alternates } from '@/lib/alternates'
import { docSlugs } from '@/lib/site'

type Props = { params: Promise<{ locale: string; slug: string[] }> }

export const dynamicParams = false

export function generateStaticParams() {
  return routing.locales.flatMap(locale =>
    docSlugs.map(slug => ({ locale, slug: slug.split('/') })),
  )
}

/** A page missing in a locale falls back to English instead of 404. */
async function load(locale: string, slug: string) {
  try {
    return await import(`@/content/${locale}/${slug}.mdx`)
  } catch {
    return import(`@/content/en/${slug}.mdx`)
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const path = slug.join('/')
  const { meta } = await load(locale, path)
  return {
    title: meta.title,
    description: meta.lead,
    alternates: alternates(locale, `/${path}`),
  }
}

export default async function DocPage({ params }: Props) {
  const { locale, slug } = await params
  const path = slug.join('/')
  if (!hasLocale(routing.locales, locale) || !docSlugs.includes(path)) notFound()
  setRequestLocale(locale)

  const { default: Content, meta } = await load(locale, path)
  return (
    <>
      <DocHeader title={meta.title} lead={meta.lead} />
      <Content />
    </>
  )
}

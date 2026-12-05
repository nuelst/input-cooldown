import { routing } from '@/i18n/routing'
import { searchIndex } from '@/lib/search-index'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return routing.locales.map(locale => ({ file: `${locale}.json` }))
}

/** /search-index/<locale>.json, built once at build time. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  return Response.json(searchIndex(file.replace(/\.json$/, '')))
}

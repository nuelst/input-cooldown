import { fileURLToPath } from 'node:url'

import createMDX from '@next/mdx'
import createNextIntlPlugin from 'next-intl/plugin'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'

import remarkCodeMeta from './src/lib/remark-code-meta.mjs'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')
const withMDX = createMDX({
  options: {
    remarkPlugins: [remarkGfm, remarkCodeMeta],
    rehypePlugins: [rehypeSlug],
  },
})

/** @type {import('next').NextConfig} */
export default withNextIntl(
  withMDX({
    pageExtensions: ['ts', 'tsx', 'mdx'],
    // Monorepo root (avoids picking up stray lockfiles above it)
    outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
  }),
)

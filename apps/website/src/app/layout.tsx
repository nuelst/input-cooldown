import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { themeScript } from '@/components/theme-toggle'
import { site } from '@/lib/site'

import './globals.css'

export const metadata: Metadata = {
  title: { default: `${site.name} | ${site.description}`, template: `%s | ${site.name}` },
  description: site.description,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}

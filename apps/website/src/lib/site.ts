export const site = {
  name: 'input-cooldown',
  description: 'A headless, drift-free resend button for React.',
  github: 'https://github.com/nuelst/input-cooldown',
  npm: 'https://www.npmjs.com/package/input-cooldown',
}

export interface NavItem {
  title: string
  href: string
}
export interface NavGroup {
  title: string
  items: NavItem[]
}

export const docsNav: NavGroup[] = [
  {
    title: 'Basics',
    items: [
      { title: 'Getting Started', href: '/getting-started/' },
      { title: 'How it works', href: '/how-it-works/' },
    ],
  },
  {
    title: 'API',
    items: [
      { title: 'useCooldown()', href: '/use-cooldown/' },
      { title: 'Components', href: '/components/' },
      { title: 'Core & storage', href: '/core/' },
    ],
  },
  {
    title: 'Guides',
    items: [
      { title: 'Server-driven cooldown', href: '/guides/server/' },
      { title: 'Styling', href: '/guides/styling/' },
      { title: 'Accessibility', href: '/guides/accessibility/' },
      { title: 'SSR & Next.js', href: '/guides/ssr/' },
    ],
  },
]

export const flatNav = docsNav.flatMap(g => g.items)

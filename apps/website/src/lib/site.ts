import pkg from '../../../../packages/input-cooldown/package.json'

export const site = {
  name: 'input-cooldown',
  version: pkg.version,
  url: 'https://input-cooldown.vercel.app',
  github: 'https://github.com/nuelst/input-cooldown',
  npm: 'https://www.npmjs.com/package/input-cooldown',
  author: { name: 'nuelst', url: 'https://github.com/nuelst' },
  inputOtp: 'https://input-otp.rodz.dev',
}

/** `title` is a key in the "nav" messages namespace. */
export interface NavItem {
  title: string
  slug: string
}
export interface NavGroup {
  title: string
  items: NavItem[]
}

export const docsNav: NavGroup[] = [
  {
    title: 'basics',
    items: [
      { title: 'gettingStarted', slug: 'getting-started' },
      { title: 'howItWorks', slug: 'how-it-works' },
    ],
  },
  {
    title: 'api',
    items: [
      { title: 'useCooldown', slug: 'use-cooldown' },
      { title: 'components', slug: 'components' },
      { title: 'core', slug: 'core' },
    ],
  },
  {
    title: 'guides',
    items: [
      { title: 'server', slug: 'guides/server' },
      { title: 'styling', slug: 'guides/styling' },
      { title: 'accessibility', slug: 'guides/accessibility' },
      { title: 'ssr', slug: 'guides/ssr' },
    ],
  },
  {
    title: 'recipes',
    items: [
      { title: 'shadcn', slug: 'recipes/shadcn' },
      { title: 'nextjs', slug: 'recipes/nextjs' },
      { title: 'supabase', slug: 'recipes/supabase' },
      { title: 'clerk', slug: 'recipes/clerk' },
      { title: 'authjs', slug: 'recipes/authjs' },
      { title: 'reactRouterTanstack', slug: 'recipes/react-router-tanstack' },
    ],
  },
  {
    title: 'frameworks',
    items: [
      { title: 'vanilla', slug: 'frameworks/vanilla' },
      { title: 'vue', slug: 'frameworks/vue' },
      { title: 'svelte', slug: 'frameworks/svelte' },
      { title: 'solid', slug: 'frameworks/solid' },
      { title: 'angular', slug: 'frameworks/angular' },
      { title: 'reactNative', slug: 'frameworks/react-native' },
    ],
  },
]

export const flatNav = docsNav.flatMap(g => g.items)
export const docSlugs = flatNav.map(i => i.slug)

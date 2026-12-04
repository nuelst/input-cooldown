import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { site } from '@/lib/site'

import { HeaderFrame } from './header-frame'
import { GithubIcon } from './icons'
import { LanguageSwitcher } from './language-switcher'
import { Search } from './search'
import { ThemeToggle } from './theme-toggle'

const navLink = 'text-[13px] text-muted transition-colors hover:text-fg'

export function SiteHeader() {
  const t = useTranslations('header')
  return (
    <HeaderFrame>
      <div className="flex items-center gap-3">
        <Link href="/" className="flex items-center gap-2 text-[14px] font-medium tracking-tight text-fg">
          <Logo />
          <span className="max-sm:sr-only">{site.name}</span>
        </Link>
        <span aria-hidden className="h-4 w-px bg-line" />
        <Link href="/getting-started" className={navLink}>
          {t('docs')}
        </Link>
        <Link href="/playground" className={`${navLink} max-sm:hidden`}>
          {t('playground')}
        </Link>
        <span className="rounded-md border border-line px-1.5 py-px font-mono text-[11px] text-faint max-sm:hidden">
          v{site.version}
        </span>
      </div>
      <nav className="flex items-center gap-1 sm:gap-2" aria-label={site.name}>
        <Search />
        <a href={site.npm} target="_blank" rel="noreferrer" className={`${navLink} px-2 max-sm:hidden`}>
          {t('npm')}
        </a>
        <a
          href={site.github}
          target="_blank"
          rel="noreferrer"
          aria-label={t('github')}
          className="grid size-8 place-items-center rounded-full text-muted transition-colors hover:text-fg"
        >
          <GithubIcon className="size-4" />
        </a>
        <LanguageSwitcher />
        <ThemeToggle />
      </nav>
    </HeaderFrame>
  )
}

export function Logo() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden className="text-fg">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.5" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

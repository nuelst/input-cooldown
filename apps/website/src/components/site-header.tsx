import { useTranslations } from 'next-intl'

import { Link } from '@/i18n/navigation'
import { site } from '@/lib/site'

import { LanguageSwitcher } from './language-switcher'
import { ThemeToggle } from './theme-toggle'

export function SiteHeader({ docs = false }: { docs?: boolean }) {
  const t = useTranslations('header')
  return (
    <header className={docs ? 'site-header docs' : 'site-header'}>
      <div className="site-header-inner">
        <Link href="/" className="logo">
          <Logo />
          <span className="logo-text">{site.name}</span>
        </Link>
        <nav className="header-links">
          <Link href="/getting-started">{t('docs')}</Link>
          <a href={site.github} target="_blank" rel="noreferrer" className="hide-sm">
            {t('github')}
          </a>
          <LanguageSwitcher />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}

export function Logo() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden className="logo-mark">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2.5" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

export function SiteFooter() {
  const t = useTranslations()
  return (
    <footer className="site-footer">
      <p>
        {t.rich('footer', {
          link: chunks => (
            <a href="https://github.com/guilhermerodz/input-otp" target="_blank" rel="noreferrer">
              {chunks}
            </a>
          ),
        })}
      </p>
    </footer>
  )
}

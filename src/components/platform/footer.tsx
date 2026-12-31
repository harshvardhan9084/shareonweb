'use client'

import { BrandMark } from '@/components/platform/app-icon'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { usePwaInstall } from '@/hooks/use-pwa-install'
import { useInstallDialog } from '@/components/platform/install-dialog'
import { navigateView, usePlatform } from '@/lib/store'
import { useShortcuts } from '@/hooks/use-keyboard-nav'
import { CATEGORIES } from '@/lib/registry'
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL, SITE_TAGLINE } from '@/lib/site'
import { cn } from '@/lib/utils'
import { useLanguage, useT } from '@/lib/i18n/store'
import { Github } from 'lucide-react'

// Render the year once at module scope so SSR and hydration always agree; it
// advances on its own instead of waiting for an edit nobody remembers.
const YEAR = new Date().getFullYear()

// Footer nav items are real anchors: hover shows the URL, right-click offers
// open-in-new-tab, plain clicks stay in the SPA.
export function Footer() {
  const navigate = usePlatform((s) => s.navigate)
  const openJoin = usePlatform((s) => s.openJoin)
  // The shortcuts sheet is app state, not a route — the same opener the ? key
  // and the How-to-use button use.
  const openShortcuts = useShortcuts((s) => s.setOpen)
  const { canInstall, installed, promptInstall } = usePwaInstall()
  const setInstallOpen = useInstallDialog((s) => s.setOpen)
  // Q4 i18n: chrome strings from the dictionary; boot state is 'en' so the
  // first render matches the server HTML (see i18n/store.ts).
  const t = useT()
  const lang = useLanguage((s) => s.lang)
  const setLang = useLanguage((s) => s.setLang)

  // One-tap when the browser offers its prompt; the dialog's manual steps
  // otherwise. The link stays visible on every view while not installed.
  async function onFooterInstall() {
    if (!canInstall) {
      setInstallOpen(true)
      return
    }
    const outcome = await promptInstall()
    if (outcome === 'unavailable') setInstallOpen(true)
  }

  // R12: Sections links open each theme's OWN page (/themes/<id>) — the
  // owner's directive. The theme pages carry the intro, the tool grid, the
  // similar-themes mesh and the request invitation.

  const linkClass =
    'inline-flex min-h-[44px] items-center py-2 md:min-h-0 md:py-0 text-pretty transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'

  // The flat content pages — the mesh that connects every page to every page.
  // Every flat page the product ships is here; the list renders two-up so the
  // mast stays compact. The directory and the search landing lead it: the
  // two doors into the catalog that do not need the hub.
  const pages = [
    { href: '/tools', label: t.chrome.footer.pages.toolsDirectory, action: () => navigate({ name: 'tools' }) },
    { href: '/search', label: t.chrome.footer.pages.searchTools, action: () => navigate({ name: 'search', query: '' }) },
    { href: '/about', label: t.chrome.footer.pages.about, action: () => navigate({ name: 'about' }) },
    { href: '/how-to-use', label: t.chrome.footer.pages.howToUse, action: () => navigate({ name: 'how-to-use' }) },
    { href: '/blog', label: t.chrome.footer.pages.blog, action: () => navigate({ name: 'blog' }) },
    { href: '/changelog', label: t.chrome.footer.pages.changelog, action: () => navigate({ name: 'changelog' }) },
    { href: '/roadmap', label: t.chrome.footer.pages.roadmap, action: () => navigate({ name: 'roadmap' }) },
    { href: '/pricing', label: t.chrome.footer.pages.pricing, action: () => navigate({ name: 'pricing' }) },
    { href: '/rate', label: t.chrome.footer.pages.rate, action: () => navigate({ name: 'rate' }) },
    { href: '/feature-request', label: t.chrome.footer.pages.requestTool, action: () => navigate({ name: 'feature-request' }) },
    { href: '/contact', label: t.chrome.footer.pages.contact, action: () => navigate({ name: 'contact' }) },
    { href: '/security', label: t.chrome.footer.pages.security, action: () => navigate({ name: 'security' }) },
    { href: '/accessibility', label: t.chrome.footer.pages.accessibility, action: () => navigate({ name: 'accessibility' }) },
    { href: '/status', label: t.chrome.footer.pages.status, action: () => navigate({ name: 'status' }) },
    { href: '/press', label: t.chrome.footer.pages.pressKit, action: () => navigate({ name: 'press' }) },
    { href: '/sitemap', label: t.chrome.footer.pages.sitemap, action: () => navigate({ name: 'site-map' }) },
    { href: '/search-visibility', label: t.chrome.footer.pages.searchVisibility, action: () => navigate({ name: 'search-visibility' }) },
    { href: '/privacy', label: t.chrome.footer.pages.privacy, action: () => navigate({ name: 'privacy' }) },
    { href: '/terms', label: t.chrome.footer.pages.terms, action: () => navigate({ name: 'terms' }) },
    { href: '/links', label: t.chrome.footer.pages.links, action: () => navigate({ name: 'links' }) },
  ]

  return (
    <footer className="mt-auto border-t bg-muted/40 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto w-full max-w-6xl px-4 pt-10 pb-16 sm:pb-10">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_2fr_2fr]">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BrandMark className="size-6" />
              <span className="font-display text-base font-semibold tracking-tight">
                ShareOnWeb
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {SITE_TAGLINE} {t.chrome.footer.sessionLife}
            </p>
            <div className="flex flex-col items-start gap-2.5">
              <button
                onClick={() => openJoin()}
                className="inline-flex max-sm:min-h-11 items-center whitespace-nowrap text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t.chrome.footer.haveCode}
              </button>
              {!installed && (
                <button
                  onClick={() => void onFooterInstall()}
                  className="inline-flex max-sm:min-h-11 w-fit items-center gap-2 whitespace-nowrap text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {t.chrome.footer.installAsApp}
                </button>
              )}
            </div>
          </div>

          <nav aria-label={t.chrome.footer.navExploreAria} className="text-sm">
            <p className="font-medium">{t.chrome.footer.exploreTitle}</p>
            <ul className="mt-2 space-y-0.5 md:space-y-2 text-muted-foreground">
              <li>
                <a {...spaAnchorProps('/', () => navigate({ name: 'home' }))} className={linkClass}>
                  {t.chrome.footer.discoverTools}
                </a>
              </li>
              <li>
                <a {...spaAnchorProps('/sessions', () => navigate({ name: 'sessions' }))} className={linkClass}>
                  {t.chrome.footer.mySessions}
                </a>
              </li>
              <li>
                <a {...spaAnchorProps('/help', () => navigate({ name: 'help' }))} className={linkClass}>
                  {t.chrome.footer.helpCenter}
                </a>
              </li>
            </ul>
          </nav>

          <nav aria-label={t.chrome.footer.navPagesAria} className="text-sm">
            <p className="font-medium">{t.chrome.footer.pagesTitle}</p>
            <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-0.5 md:gap-y-2 text-muted-foreground">
              {pages.slice(0, 12).map((p) => (
                <li key={p.href}>
                  <a {...spaAnchorProps(p.href, p.action)} className={linkClass}>
                    {p.label}
                  </a>
                </li>
              ))}
              {/* Not a route: the sheet opens in place, so this is a real
                  button styled like its anchor siblings. */}
              <li>
                <button type="button" onClick={() => openShortcuts(true)} className={linkClass}>
                  {t.chrome.footer.shortcuts}
                </button>
              </li>
              {pages.slice(12).map((p) => (
                <li key={p.href}>
                  <a {...spaAnchorProps(p.href, p.action)} className={linkClass}>
                    {p.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t.chrome.footer.navSectionsAria} className="text-sm">
            <p className="font-medium">{t.chrome.footer.sectionsTitle}</p>
            <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-0.5 md:gap-y-2 text-muted-foreground">
              <li>
                <a
                  {...spaAnchorProps('/themes', () => navigateView('/themes'))}
                  className={cn(linkClass, 'font-medium text-foreground tabular-nums')}
                >
                  {t.chrome.footer.allThemes(CATEGORIES.length)}
                </a>
              </li>
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <a
                    {...spaAnchorProps(`/themes/${c.id}`, () => navigateView(`/themes/${c.id}`))}
                    className={linkClass}
                  >
                    {c.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-xs text-muted-foreground">
          <span className="tabular-nums">{t.chrome.footer.copyright(YEAR)}</span>
          <span className="flex items-center gap-4 -mx-2 text-[13px]">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 px-2 transition-colors hover:text-foreground hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={t.chrome.footer.sourceAria}
            >
              <Github className="size-4" aria-hidden="true" /> {t.chrome.footer.source}
            </a>
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-2 px-2 transition-colors hover:text-foreground hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={t.chrome.footer.profileAria}
            >
              <Github className="size-4" aria-hidden="true" /> {t.chrome.footer.profile}
            </a>
            {/* R29 (owner directive): my other product gets its link wherever
                the chrome can carry it — the footer's identity row is that
                place, next to the GitHub links. */}
            <a
              href="https://repeatrank.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 px-2 transition-colors hover:text-foreground hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="Repeat Rank — my AKTU previous-year-question ranker, opens in a new tab"
              title="Repeat Rank — my AKTU PYQ ranker, with an AI teacher"
            >
              Repeat Rank
            </a>
            {/* Q4 i18n: the honest language toggle. The label shows the TARGET
                language in its own script; the title always carries the
                translation-status disclosure — machine-drafted, pending human
                review, English authoritative. */}
            <button
              type="button"
              data-testid="footer-language-toggle"
              onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center px-2 transition-colors hover:text-foreground hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={t.chrome.footer.languageToggleAria}
              title={t.chrome.footer.disclosure}
            >
              {t.chrome.footer.languageToggleLabel}
            </button>
          </span>
        </div>
        {/* Q4 i18n: the disclosure is VISIBLE (not a hidden tooltip) whenever
            the interface itself is Hindi — the spine rule from
            docs/vision-1-year.md: never machine-published silently. */}
        {lang === 'hi' && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {t.chrome.footer.disclosure}
          </p>
        )}
      </div>
    </footer>
  )
}

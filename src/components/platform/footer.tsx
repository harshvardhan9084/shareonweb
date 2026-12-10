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
    'transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'

  // The flat content pages — the mesh that connects every page to every page.
  // Every flat page the product ships is here (18 of them — Help Center sits
  // one column over in Explore); the list renders two-up so the mast stays
  // compact.
  const pages = [
    { href: '/about', label: 'About', action: () => navigate({ name: 'about' }) },
    { href: '/how-to-use', label: 'How to use', action: () => navigate({ name: 'how-to-use' }) },
    { href: '/blog', label: 'Blog', action: () => navigate({ name: 'blog' }) },
    { href: '/changelog', label: 'Changelog', action: () => navigate({ name: 'changelog' }) },
    { href: '/roadmap', label: 'Roadmap', action: () => navigate({ name: 'roadmap' }) },
    { href: '/pricing', label: 'Pricing', action: () => navigate({ name: 'pricing' }) },
    { href: '/rate', label: 'Rate', action: () => navigate({ name: 'rate' }) },
    { href: '/feature-request', label: 'Request a tool', action: () => navigate({ name: 'feature-request' }) },
    { href: '/contact', label: 'Contact', action: () => navigate({ name: 'contact' }) },
    { href: '/security', label: 'Security', action: () => navigate({ name: 'security' }) },
    { href: '/accessibility', label: 'Accessibility', action: () => navigate({ name: 'accessibility' }) },
    { href: '/status', label: 'Status', action: () => navigate({ name: 'status' }) },
    { href: '/press', label: 'Press kit', action: () => navigate({ name: 'press' }) },
    { href: '/sitemap', label: 'Sitemap', action: () => navigate({ name: 'site-map' }) },
    { href: '/search-visibility', label: 'Search visibility', action: () => navigate({ name: 'search-visibility' }) },
    { href: '/privacy', label: 'Privacy', action: () => navigate({ name: 'privacy' }) },
    { href: '/terms', label: 'Terms', action: () => navigate({ name: 'terms' }) },
    { href: '/links', label: 'Links', action: () => navigate({ name: 'links' }) },
  ]

  return (
    <footer className="mt-auto border-t bg-muted/40 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto w-full max-w-6xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1.6fr_1fr]">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <BrandMark className="size-6" />
              <span className="font-display text-base font-semibold tracking-tight">
                ShareOnWeb
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {SITE_TAGLINE} A session exists when you open it; when it ends or expires,
              everything inside it is discarded.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={() => openJoin()}
                className="block whitespace-nowrap text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                Have a code? Join a session
              </button>
              {!installed && (
                <button
                  onClick={() => void onFooterInstall()}
                  className="flex w-fit items-center gap-1.5 whitespace-nowrap text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  Install as an app
                </button>
              )}
            </div>
          </div>

          <nav aria-label="Footer — explore" className="space-y-2.5 text-sm">
            <p className="font-medium">Explore</p>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <a {...spaAnchorProps('/', () => navigate({ name: 'home' }))} className={linkClass}>
                  Discover tools
                </a>
              </li>
              <li>
                <a {...spaAnchorProps('/sessions', () => navigate({ name: 'sessions' }))} className={linkClass}>
                  My Sessions
                </a>
              </li>
              <li>
                <a {...spaAnchorProps('/help', () => navigate({ name: 'help' }))} className={linkClass}>
                  Help Center
                </a>
              </li>
            </ul>
          </nav>

          <nav aria-label="Footer — pages" className="space-y-2.5 text-sm">
            <p className="font-medium">Pages</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-muted-foreground">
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
                  Keyboard shortcuts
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

          <nav aria-label="Categories" className="space-y-2.5 text-sm">
            <p className="font-medium">Sections</p>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <a
                  {...spaAnchorProps('/themes', () => navigateView('/themes'))}
                  className={cn(linkClass, 'font-medium text-foreground')}
                >
                  All {CATEGORIES.length} themes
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
          <span>
            © {YEAR} Harsh Vardhan. ShareOnWeb works device to device — nothing you share
            is stored beyond the life of its session.
          </span>
          <span className="flex items-center gap-3">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="ShareOnWeb on GitHub"
            >
              <Github className="size-3.5" aria-hidden="true" /> Source
            </a>
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="My GitHub profile"
            >
              <Github className="size-3.5" aria-hidden="true" /> Profile
            </a>
          </span>
        </div>
      </div>
    </footer>
  )
}

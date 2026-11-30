'use client'

import { BrandMark } from '@/components/platform/app-icon'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { usePlatform } from '@/lib/store'
import { CATEGORIES } from '@/lib/registry'
import { scrollToEl } from '@/lib/lenis-scroll'
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL } from '@/lib/site'
import { Github } from 'lucide-react'

// Footer nav items are real anchors: hover shows the URL, right-click offers
// open-in-new-tab, plain clicks stay in the SPA.
export function Footer() {
  const navigate = usePlatform((s) => s.navigate)
  const openJoin = usePlatform((s) => s.openJoin)

  // Footer categories deep-link into the catalog section: the anchor carries
  // /#cat-<id> (fresh loads and right-click → open in new tab land on the
  // section; discover-view honors the hash), plain clicks stay in the SPA and
  // scroll there after the view change.
  const goCategory = (id: string) => {
    // Already on home? Scroll straight there — a navigate() here would push
    // a duplicate '/' history entry (the back button would then need two
    // presses to leave the page) and churn the view state for nothing.
    if (usePlatform.getState().view.name === 'home' && window.location.pathname === '/') {
      scrollToEl(document.getElementById(`cat-${id}`))
      return
    }
    navigate({ name: 'home' })
    window.setTimeout(() => {
      scrollToEl(document.getElementById(`cat-${id}`))
    }, 80)
  }

  const linkClass =
    'transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'

  // The flat content pages — the mesh that connects every page to every page.
  // Every flat page the product ships is here (17 of them); the list renders
  // two-up so the mast stays compact.
  const pages = [
    { href: '/about', label: 'About', action: () => navigate({ name: 'about' }) },
    { href: '/how-to-use', label: 'How to use', action: () => navigate({ name: 'how-to-use' }) },
    { href: '/blog', label: 'Blog', action: () => navigate({ name: 'blog' }) },
    { href: '/changelog', label: 'Changelog', action: () => navigate({ name: 'changelog' }) },
    { href: '/roadmap', label: 'Roadmap', action: () => navigate({ name: 'roadmap' }) },
    { href: '/pricing', label: 'Pricing', action: () => navigate({ name: 'pricing' }) },
    { href: '/rate', label: 'Rate', action: () => navigate({ name: 'rate' }) },
    { href: '/feature-request', label: 'Suggest a feature', action: () => navigate({ name: 'feature-request' }) },
    { href: '/contact', label: 'Contact', action: () => navigate({ name: 'contact' }) },
    { href: '/security', label: 'Security', action: () => navigate({ name: 'security' }) },
    { href: '/accessibility', label: 'Accessibility', action: () => navigate({ name: 'accessibility' }) },
    { href: '/status', label: 'Status', action: () => navigate({ name: 'status' }) },
    { href: '/press', label: 'Press kit', action: () => navigate({ name: 'press' }) },
    { href: '/sitemap', label: 'Sitemap', action: () => navigate({ name: 'site-map' }) },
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
              Practical online services that run straight between browsers. A session exists
              when you open it; when it ends or expires, everything inside it is discarded.
            </p>
            <button
              onClick={() => openJoin()}
              className="whitespace-nowrap text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              Have a code? Join a session
            </button>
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
              {pages.map((p) => (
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
              {CATEGORIES.map((c) => (
                <li key={c.id}>
                  <a
                    {...spaAnchorProps(`/#cat-${c.id}`, () => goCategory(c.id))}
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
            © 2026 Harshvardhan. ShareOnWeb works device to device — nothing you share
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

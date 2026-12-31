'use client'

// The header (R12 rework, owner spec):
//  - the "+" New-session dropdown is GONE (quick starts live in the command
//    palette and the hamburger — the header slot is now the flagship CTA:
//    "Request a tool", the contribution the owner values most);
//  - "Discover" is GONE — it duplicated the ShareOnWeb logo click;
//  - Categories / My Sessions / Help Center are LIGHT hover panels: pointer
//    enter opens in ~60 ms, pointer leave closes after a 160 ms grace gap,
//    and click + keyboard (Enter, arrows, Escape) behave like any menu.
//  - Categories items open each theme's own page (/themes/<id>).
// The hamburger keeps the full page map for every viewport, keyboard-trapped
// as before.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { BrandMark, AppIcon } from '@/components/platform/app-icon'
import { ThemeToggle } from '@/components/platform/theme'
import { useCommandPalette } from '@/components/platform/command-palette'
import { usePwaInstall } from '@/hooks/use-pwa-install'
import { useInstallDialog } from '@/components/platform/install-dialog'
import { navigateView, usePlatform } from '@/lib/store'
import { CATEGORIES, getLiveApps, getApp } from '@/lib/registry'
import { fetchSession } from '@/lib/api'
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL } from '@/lib/site'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Menu,
  ChevronDown,
  Download,
  Github,
  Info,
  BookOpen,
  Newspaper,
  History,
  Star,
  Lightbulb,
  ShieldCheck,
  FileText,
  LinkIcon,
  MessagesSquare,
  Keyboard,
  Mail,
  PersonStanding,
  Milestone,
  Megaphone,
  Tag,
  Activity,
  ListTree,
  LayoutGrid,
  Users,
  Zap,
  ArrowRight,
  Search,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/store'
import { toast } from 'sonner'
import { spaAnchorProps } from '@/components/platform/spa-anchor'

// The hamburger's open state lives in a tiny store so the keyboard layer can
// open the menu with `m` from anywhere, exactly like the command palette.
interface MenuStore {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useMenu = create<MenuStore>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}))

/* ------------------------------------------------------------------ */
/* The light hover panel — Radix DropdownMenu under pointer control.   */
/* Click still toggles; Enter/Space opens; Escape closes; arrows move. */
/* ------------------------------------------------------------------ */

function HoverMenu({
  label,
  icon,
  ariaLabel,
  triggerId,
  current,
  children,
  contentClassName,
}: {
  label: string
  icon: ReactNode
  ariaLabel: string
  /** Stable explicit id for the trigger. Radix derives this attribute from
   *  React useId, whose value can differ between the server render and the
   *  hydration pass in this shell (the mismatch surfaces as a hydration
   *  warning on these very triggers) — so the id is ours, stable on both
   *  sides, and the panel's aria-labelledby points at the same value. */
  triggerId: string
  /** Marks the trigger with aria-current="page" when its view is active. */
  current?: boolean
  children: ReactNode
  contentClassName?: string
}) {
  const [open, setOpen] = useState(false)
  const openTimer = useRef<number | null>(null)
  const closeTimer = useRef<number | null>(null)

  const clearTimers = () => {
    if (openTimer.current) window.clearTimeout(openTimer.current)
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    openTimer.current = null
    closeTimer.current = null
  }
  const armOpen = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = null
    if (!open) {
      if (openTimer.current) window.clearTimeout(openTimer.current)
      openTimer.current = window.setTimeout(() => setOpen(true), 60)
    }
  }
  const armClose = () => {
    if (openTimer.current) window.clearTimeout(openTimer.current)
    openTimer.current = null
    if (closeTimer.current) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setOpen(false), 160)
  }
  useEffect(() => clearTimers, [])

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
      <div
        className="flex"
        onPointerEnter={armOpen}
        onPointerLeave={armClose}
        onKeyDown={(e) => {
          // Pointer-free users: Escape after keyboard opening should not wait
          // for the hover grace timer.
          if (e.key === 'Escape') clearTimers()
        }}
      >
        <DropdownMenuTrigger asChild>
          <button
            id={triggerId}
            className="inline-flex h-9 whitespace-nowrap items-center gap-2 rounded-md px-2.5 text-sm text-muted-foreground dark:text-foreground/80 transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none data-[state=open]:bg-accent data-[state=open]:text-foreground"
            aria-label={ariaLabel}
            aria-current={current ? 'page' : undefined}
            data-active={current || undefined}
          >
            {icon}
            {label}
            <ChevronDown className="size-3.5 opacity-70" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
      </div>
      <DropdownMenuContent
        align="start"
        className={contentClassName}
        aria-labelledby={triggerId}
        onPointerEnter={clearTimers}
        onPointerLeave={armClose}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ------------------------------------------------------------------ */

export function Header() {
  const navigate = usePlatform((s) => s.navigate)
  const view = usePlatform((s) => s.view)
  const recent = usePlatform((s) => s.recent)
  const setActiveSession = usePlatform((s) => s.setActiveSession)
  const addRecent = usePlatform((s) => s.addRecent)
  const openPalette = useCommandPalette((s) => s.setOpen)
  const menuOpen = useMenu((s) => s.open)
  const setMenuOpen = useMenu((s) => s.setOpen)
  const { canInstall, installed, promptInstall } = usePwaInstall()
  const setInstallOpen = useInstallDialog((s) => s.setOpen)
  const [rejoining, setRejoining] = useState<string | null>(null)
  const liveApps = getLiveApps()
  // Q4 i18n: the chrome strings come from the dictionary; boot state is 'en'
  // so the first render matches the server HTML (see i18n/store.ts).
  const t = useT()

  // Re-sync from localStorage when the bar mounts (same as My Sessions view).
  useEffect(() => {
    usePlatform.getState().loadRecent()
  }, [])

  const current =
    view.name === 'sessions' ? 'sessions' : view.name === 'category' ? 'categories' : 'home'

  // Rejoin a recent room straight from the hover panel.
  const rejoin = async (code: string) => {
    setRejoining(code)
    try {
      const session = await fetchSession(code)
      setActiveSession(session)
      addRecent({
        code: session.code,
        appId: session.appId,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        title: session.title,
      })
      navigate({ name: 'session', code: session.code })
    } catch (err) {
      toast.error(t.chrome.header.rejoinErrorToast)
      void err
    } finally {
      setRejoining(null)
    }
  }

  // The full page map, carried by the hamburger so it is reachable from
  // every view and every viewport. Grouped the way a reader thinks: product
  // first, trust and info next, legal last.
  const productPages = [
    { label: 'All themes', href: '/themes', icon: LayoutGrid, action: () => navigate({ name: 'themes' }) },
    { label: 'About', href: '/about', icon: Info, action: () => navigate({ name: 'about' }) },
    { label: 'How to use', href: '/how-to-use', icon: BookOpen, action: () => navigate({ name: 'how-to-use' }) },
    { label: 'Blog', href: '/blog', icon: Newspaper, action: () => navigate({ name: 'blog' }) },
    { label: 'Changelog', href: '/changelog', icon: History, action: () => navigate({ name: 'changelog' }) },
    { label: 'Roadmap', href: '/roadmap', icon: Milestone, action: () => navigate({ name: 'roadmap' }) },
    { label: 'Pricing', href: '/pricing', icon: Tag, action: () => navigate({ name: 'pricing' }) },
    { label: 'Rate ShareOnWeb', href: '/rate', icon: Star, action: () => navigate({ name: 'rate' }) },
    { label: 'Request a tool or feature', href: '/feature-request', icon: Lightbulb, action: () => navigate({ name: 'feature-request' }) },
  ]

  const trustPages = [
    { label: 'Contact', href: '/contact', icon: Mail, action: () => navigate({ name: 'contact' }) },
    { label: 'Security', href: '/security', icon: ShieldCheck, action: () => navigate({ name: 'security' }) },
    { label: 'Accessibility', href: '/accessibility', icon: PersonStanding, action: () => navigate({ name: 'accessibility' }) },
    { label: 'Status', href: '/status', icon: Activity, action: () => navigate({ name: 'status' }) },
    { label: 'Press kit', href: '/press', icon: Megaphone, action: () => navigate({ name: 'press' }) },
    { label: 'Sitemap', href: '/sitemap', icon: ListTree, action: () => navigate({ name: 'site-map' }) },
    { label: 'How this site ranks in search', href: '/search-visibility', icon: ListTree, action: () => navigate({ name: 'search-visibility' }) },
  ]

  const legal = [
    { label: 'Privacy', href: '/privacy', icon: ShieldCheck, action: () => navigate({ name: 'privacy' }) },
    { label: 'Terms', href: '/terms', icon: FileText, action: () => navigate({ name: 'terms' }) },
    { label: 'My links elsewhere', href: '/links', icon: LinkIcon, action: () => navigate({ name: 'links' }) },
  ]

  // The install affordance is ALWAYS present while the app is not installed
  // (R15, the owner's Android report: gated on the native prompt event, it
  // could vanish entirely). One tap runs the native prompt when the browser
  // offers it; otherwise it opens the dialog with the exact manual steps.
  const onHeaderInstall = async () => {
    if (!canInstall) {
      setInstallOpen(true)
      return
    }
    const outcome = await promptInstall()
    if (outcome === 'accepted')
      toast.success(t.chrome.header.installToast)
    else if (outcome === 'unavailable') setInstallOpen(true)
  }

  const menuItemClass =
    'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none'

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:gap-4">
        <a
          {...spaAnchorProps('/', () => navigate({ name: 'home' }))}
          className="flex h-11 items-center gap-2 rounded-md pr-2 focus-visible:outline-2 focus-visible:outline-ring"
          aria-label="ShareOnWeb home"
        >
          <BrandMark className="size-7" />
          <span className="font-display text-lg font-semibold tracking-[-0.01em]">ShareOnWeb</span>
        </a>

        <nav className="ml-3 hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
          {/* Categories — the light hover panel; items open theme pages. */}
          <HoverMenu
            label={t.chrome.header.categories}
            icon={<LayoutGrid className="size-4" aria-hidden="true" />}
            ariaLabel={t.chrome.header.categoriesAria}
            triggerId="sow-nav-categories"
            current={current === 'categories'}
            contentClassName="w-[26rem]"
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              {t.chrome.header.categoriesPanelNote(liveApps.length, CATEGORIES.length)}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {/* The dedicated shelf (R13): /themes names all seventeen in one breath. */}
            <DropdownMenuItem
              onClick={() => navigateView('/themes')}
              className="gap-2.5"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <LayoutGrid className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{t.chrome.header.allThemes(CATEGORIES.length)}</span>
                <span className="block text-xs text-muted-foreground">
                  {t.chrome.header.allThemesDesc}
                </span>
              </span>
              <ArrowRight className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <div className="grid grid-cols-2 gap-1 p-1">
              {CATEGORIES.map((cat) => (
                <DropdownMenuItem
                  key={cat.id}
                  onClick={() => navigateView(`/themes/${cat.id}`)}
                  className="gap-2.5"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                    <AppIcon name={cat.icon} className="size-4 text-primary" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{cat.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {liveApps.filter((a) => a.category === cat.id).length}{' '}
                      {t.chrome.header.toolWord(liveApps.filter((a) => a.category === cat.id).length)}
                    </span>
                  </span>
                </DropdownMenuItem>
              ))}
            </div>
          </HoverMenu>

          {/* My Sessions — the three latest on this device, then everything. */}
          <HoverMenu
            label={t.chrome.header.sessions}
            icon={<History className="size-4" aria-hidden="true" />}
            ariaLabel={t.chrome.header.sessionsAria}
            triggerId="sow-nav-sessions"
            current={current === 'sessions'}
            contentClassName="w-80"
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              {t.chrome.header.sessionsPanelNote}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {recent.length === 0 ? (
              <div className="px-2.5 py-3 text-xs leading-relaxed text-muted-foreground">
                {t.chrome.header.sessionsEmpty}
              </div>
            ) : (
              recent.slice(0, 3).map((r) => {
                const app = getApp(r.appId)
                return (
                  <DropdownMenuItem
                    key={r.code}
                    onClick={() => void rejoin(r.code)}
                    // One fetch at a time: a second click while this item is
                    // already rejoining must not fire another request.
                    disabled={rejoining === r.code}
                    className="gap-2.5"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
                      <AppIcon
                        name={app?.icon ?? 'transfer'}
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {r.title || app?.name || 'Session'}
                      </span>
                      <span className="block font-mono text-xs text-muted-foreground">
                        {r.code}
                        {rejoining === r.code ? ` · ${t.chrome.header.rejoining}` : ''}
                      </span>
                    </span>
                  </DropdownMenuItem>
                )
              })
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate({ name: 'sessions' })}>
              <span className="text-sm font-medium">{t.chrome.header.moreSessions}</span>
              <span className="ml-auto text-xs text-muted-foreground">
                {recent.length > 3 ? t.chrome.header.moreRemaining(recent.length - 3) : t.chrome.header.remainingAll}
              </span>
            </DropdownMenuItem>
          </HoverMenu>

          {/* Help Center — the individual help kinds, on hover. */}
          <HoverMenu
            label={t.chrome.header.help}
            icon={<BookOpen className="size-4" aria-hidden="true" />}
            ariaLabel={t.chrome.header.helpAria}
            triggerId="sow-nav-help"
            contentClassName="w-72"
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              {t.chrome.header.helpPanelNote}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate({ name: 'how-to-use' })}>
              <BookOpen className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.helpGuide}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ name: 'blog' })}>
              <Newspaper className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.helpBlog}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ name: 'feature-request' })}>
              <Lightbulb className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.helpRequest}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ name: 'contact' })}>
              <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.helpContact}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ name: 'status' })}>
              <Activity className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.helpStatus}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ name: 'accessibility' })}>
              <PersonStanding className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.helpAccessibility}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate({ name: 'security' })}>
              <ShieldCheck className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.helpSecurity}</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openPalette(true)}>
              <Keyboard className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm">{t.chrome.header.quickActions}</span>
              <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-xs text-muted-foreground">
                ⌘K
              </kbd>
            </DropdownMenuItem>
          </HoverMenu>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {/* The visible search pill (search-availability round): the palette
              IS the search, and the desktop header now says so in plain text
              with the search glyph — not a cryptic command badge. The
              icon-only control below xl stays, but carries the search glyph
              and label too. */}
          <button
            onClick={() => openPalette(true)}
            className="hidden h-9 whitespace-nowrap items-center gap-2 rounded-lg border bg-muted/50 px-3 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground xl:flex"
            aria-label={t.chrome.header.searchActionAria}
            title="Search (⌘K)"
          >
            <Search className="size-3.5" aria-hidden="true" />
            <span className="text-foreground/70">{t.chrome.header.searchAction}</span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border bg-background px-1.5 font-mono text-xs font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="size-11 sm:size-9 xl:hidden"
            onClick={() => openPalette(true)}
            aria-label={t.chrome.header.searchActionAria}
          >
            <Search className="size-4" aria-hidden="true" />
          </Button>

          {!installed && (
            <Button
              variant="outline"
              size="sm"
              className="hidden h-9 gap-2 bg-transparent sm:inline-flex"
              onClick={() => void onHeaderInstall()}
            >
              <Download className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.chrome.header.installApp}</span>
            </Button>
          )}

          {/* The flagship CTA — the owner's most-wanted contribution path.
              Below sm the text collapses and the button is icon-only, so the
              label lives on the button itself (no `xs` breakpoint exists in
              Tailwind v4 — the text hides on phones by design). */}
          <Button
            size="sm"
            className="h-11 gap-2 sm:h-9"
            aria-label={t.chrome.header.requestTool}
            onClick={() => navigate({ name: 'feature-request' })}
          >
            <Lightbulb className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.chrome.header.requestTool}</span>
          </Button>

          <ThemeToggle />

          {/* The real hamburger: a full panel with the whole page map —
              reachable from every viewport, keyboard-trapped while open,
              scroll-locked, Escape closes, focus returns to the button. */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-11 sm:size-9"
                aria-label={t.chrome.header.openMenu}
                /* Stable explicit panel id: the trigger's aria-controls and the
                   sheet content's id must agree on BOTH the server render and
                   the hydration pass — Radix derives them from React useId,
                   whose value diverges in this shell (see the HoverMenu note). */
                aria-controls="sow-menu-sheet"
              >
                <Menu className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent
              id="sow-menu-sheet"
              side="right"
              className="flex w-72 flex-col overflow-y-auto sm:w-80"
            >
              <SheetHeader className="text-left">
                <SheetTitle className="flex items-center gap-2 font-display text-base">
                  <BrandMark className="size-5" /> {t.chrome.header.menuTitle}
                </SheetTitle>
                <SheetDescription className="text-xs">
                  {t.chrome.header.menuDescriptionBefore}{' '}
                  <kbd className="rounded border bg-muted px-1 font-mono text-xs">Esc</kbd>{' '}
                  {t.chrome.header.menuDescriptionAfter}
                </SheetDescription>
              </SheetHeader>

              <nav aria-label="Menu — main" className="px-3">
                <p className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted-foreground">
                  {t.chrome.header.menuBrowse}
                </p>
                <ul className="space-y-0.5">
                  <li>
                    <a
                      {...spaAnchorProps('/search', () => {
                        setMenuOpen(false)
                        navigate({ name: 'search', query: '' })
                      })}
                      aria-current={view.name === 'search' ? 'page' : undefined}
                      className={cn(menuItemClass, view.name === 'search' && 'bg-accent font-medium')}
                    >
                      <Search className="size-4" aria-hidden="true" />
                      {t.home.searchPlaceholder}
                    </a>
                  </li>
                  <li>
                    <a
                      {...spaAnchorProps('/', () => {
                        setMenuOpen(false)
                        navigate({ name: 'home' })
                      })}
                      aria-current={view.name === 'home' ? 'page' : undefined}
                      className={cn(menuItemClass, view.name === 'home' && 'bg-accent font-medium')}
                    >
                      {t.chrome.header.allTools(liveApps.length)}
                    </a>
                  </li>
                  <li>
                    <a
                      {...spaAnchorProps('/sessions', () => {
                        setMenuOpen(false)
                        navigate({ name: 'sessions' })
                      })}
                      aria-current={view.name === 'sessions' ? 'page' : undefined}
                      className={cn(menuItemClass, view.name === 'sessions' && 'bg-accent font-medium')}
                    >
                      {t.chrome.header.sessions}
                    </a>
                  </li>
                  <li>
                    <a
                      {...spaAnchorProps('/help', () => {
                        setMenuOpen(false)
                        navigate({ name: 'help' })
                      })}
                      className={menuItemClass}
                    >
                      {t.chrome.header.help}
                    </a>
                  </li>
                  <li>
                    <a
                      {...spaAnchorProps('/feature-request', () => {
                        setMenuOpen(false)
                        navigate({ name: 'feature-request' })
                      })}
                      className={cn(menuItemClass, 'text-primary')}
                    >
                      <Lightbulb className="size-4" aria-hidden="true" />
                      {t.chrome.header.helpRequest}
                    </a>
                  </li>
                </ul>

                <p className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted-foreground">
                  {t.chrome.header.menuThemes}
                </p>
                <ul className="grid grid-cols-2 gap-x-2 space-y-0.5">
                  {CATEGORIES.slice(0, 8).map((cat) => (
                    <li key={cat.id}>
                      <a
                        {...spaAnchorProps(`/themes/${cat.id}`, () => {
                          setMenuOpen(false)
                          navigateView(`/themes/${cat.id}`)
                        })}
                        className={cn(menuItemClass, 'truncate px-2.5 text-xs')}
                      >
                        {cat.label}
                      </a>
                    </li>
                  ))}
                </ul>
                <ul className="grid grid-cols-2 gap-x-2 space-y-0.5">
                  {CATEGORIES.slice(8).map((cat) => (
                    <li key={cat.id}>
                      <a
                        {...spaAnchorProps(`/themes/${cat.id}`, () => {
                          setMenuOpen(false)
                          navigateView(`/themes/${cat.id}`)
                        })}
                        className={cn(menuItemClass, 'truncate px-2.5 text-xs')}
                      >
                        {cat.label}
                      </a>
                    </li>
                  ))}
                </ul>

                <p className="px-2.5 pb-1 pt-2 text-xs font-medium text-muted-foreground">
                  {t.chrome.header.menuProduct}
                </p>
                <ul className="space-y-0.5">
                  {productPages.map((item) => (
                    <li key={item.href}>
                      <a
                        {...spaAnchorProps(item.href, () => {
                          setMenuOpen(false)
                          item.action()
                        })}
                        className={menuItemClass}
                      >
                        <item.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>

                <p className="px-2.5 pb-1 pt-4 text-xs font-medium text-muted-foreground">
                  {t.chrome.header.menuTrust}
                </p>
                <ul className="space-y-0.5">
                  {trustPages.map((item) => (
                    <li key={item.href}>
                      <a
                        {...spaAnchorProps(item.href, () => {
                          setMenuOpen(false)
                          item.action()
                        })}
                        className={menuItemClass}
                      >
                        <item.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>

                <p className="px-2.5 pb-1 pt-4 text-xs font-medium text-muted-foreground">
                  {t.chrome.header.menuActions}
                </p>
                <ul className="space-y-0.5 pb-2">
                  <li>
                    <button
                      className={menuItemClass}
                      onClick={() => {
                        setMenuOpen(false)
                        openPalette(true)
                      }}
                    >
                      <Keyboard className="size-4 text-muted-foreground" aria-hidden="true" />
                      {t.chrome.header.quickActions}
                      <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-xs text-muted-foreground">
                        ⌘K
                      </kbd>
                    </button>
                  </li>
                  <li>
                    <button
                      className={menuItemClass}
                      onClick={() => {
                        setMenuOpen(false)
                        void onHeaderInstall()
                      }}
                    >
                      <Download className="size-4 text-muted-foreground" aria-hidden="true" />
                      {t.chrome.header.installAsApp}
                    </button>
                  </li>
                  <li>
                    <button
                      className={menuItemClass}
                      onClick={() => {
                        setMenuOpen(false)
                        usePlatform.getState().openJoin()
                      }}
                    >
                      <MessagesSquare className="size-4 text-muted-foreground" aria-hidden="true" />
                      {t.chrome.header.iHaveACode}
                    </button>
                  </li>
                </ul>

                <p className="px-2.5 pb-1 pt-4 text-xs font-medium text-muted-foreground">
                  {t.chrome.header.menuLegal}
                </p>
                <ul className="space-y-0.5 pb-2">
                  {legal.map((item) => (
                    <li key={item.href}>
                      <a
                        {...spaAnchorProps(item.href, () => {
                          setMenuOpen(false)
                          item.action()
                        })}
                        className={menuItemClass}
                      >
                        <item.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="mt-auto border-t px-3 py-3">
                <p className="px-2.5 pb-1.5 text-xs font-medium text-muted-foreground">
                  {t.chrome.header.menuOpenSource}
                </p>
                <ul className="space-y-0.5">
                  <li>
                    <a
                      href={GITHUB_REPO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={menuItemClass}
                    >
                      <Github className="size-4 text-muted-foreground" aria-hidden="true" />
                      {t.chrome.header.menuGithubRepo}
                    </a>
                  </li>
                  <li>
                    <a
                      href={GITHUB_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={menuItemClass}
                    >
                      <Github className="size-4 text-muted-foreground" aria-hidden="true" />
                      {t.chrome.header.menuGithubProfile}
                    </a>
                  </li>
                </ul>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

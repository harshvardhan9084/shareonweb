'use client'

import { useRouter } from 'next/navigation'
import { create } from 'zustand'
import { BrandMark } from '@/components/platform/app-icon'
import { ThemeToggle } from '@/components/platform/theme'
import { useCommandPalette } from '@/components/platform/command-palette'
import { usePwaInstall } from '@/hooks/use-pwa-install'
import { usePlatform } from '@/lib/store'
import { INSTANT_START_APPS, getVariant, getLiveApps } from '@/lib/registry'
import { quickStart } from '@/lib/quick-start'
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
import { Menu, Plus, ChevronDown, Command, Download, Github, Info, BookOpen, Newspaper, History, Star, Lightbulb, ShieldCheck, FileText, LinkIcon, MessagesSquare, Keyboard } from 'lucide-react'
import { cn } from '@/lib/utils'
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

export function Header() {
  const navigate = usePlatform((s) => s.navigate)
  const view = usePlatform((s) => s.view)
  const openJoin = usePlatform((s) => s.openJoin)
  const openPalette = useCommandPalette((s) => s.setOpen)
  const menuOpen = useMenu((s) => s.open)
  const setMenuOpen = useMenu((s) => s.setOpen)
  const { canInstall, promptInstall } = usePwaInstall()
  const router = useRouter()
  const liveApps = getLiveApps()

  const current =
    view.name === 'sessions' ? 'sessions' : view.name === 'help' ? 'help' : 'home'

  // Nav items carry real paths: hover shows the URL, right-click offers
  // open-in-new-tab, direct loads work — plain clicks stay in the SPA.
  const nav = [
    { key: 'home', label: 'Discover', href: '/', action: () => navigate({ name: 'home' }) },
    { key: 'sessions', label: 'My Sessions', href: '/sessions', action: () => navigate({ name: 'sessions' }) },
    { key: 'help', label: 'Help Center', href: '/help', action: () => navigate({ name: 'help' }) },
  ]

  // The full page map, carried by the hamburger so it is reachable from
  // every view and every viewport. Keyboard shortcut per item shown in the
  // sheet where one exists.
  const pages = [
    { label: 'About', href: '/about', icon: Info, action: () => navigate({ name: 'about' }) },
    { label: 'How to use', href: '/how-to-use', icon: BookOpen, action: () => navigate({ name: 'how-to-use' }) },
    { label: 'Blog', href: '/blog', icon: Newspaper, action: () => navigate({ name: 'blog' }) },
    { label: 'Changelog', href: '/changelog', icon: History, action: () => navigate({ name: 'changelog' }) },
    { label: 'Rate ShareOnWeb', href: '/rate', icon: Star, action: () => navigate({ name: 'rate' }) },
    { label: 'Suggest a feature', href: '/feature-request', icon: Lightbulb, action: () => navigate({ name: 'feature-request' }) },
    { label: 'Links', href: '/links', icon: LinkIcon, action: () => navigate({ name: 'links' }) },
  ]

  const legal = [
    { label: 'Privacy', href: '/privacy', icon: ShieldCheck, action: () => navigate({ name: 'privacy' }) },
    { label: 'Terms', href: '/terms', icon: FileText, action: () => navigate({ name: 'terms' }) },
  ]

  const goHome = () => {
    navigate({ name: 'home' })
    router.refresh()
  }

  // One-tap install straight from the chrome — only offered when the browser
  // actually supports the native prompt (hidden everywhere else).
  const onHeaderInstall = async () => {
    const outcome = await promptInstall()
    if (outcome === 'accepted')
      toast.success('ShareOnWeb was installed. Find it on your home screen.')
  }

  const menuItemClass =
    'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none'

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:gap-4">
        <a
          {...spaAnchorProps('/', goHome)}
          className="flex items-center gap-2 rounded-md py-1 pr-2 focus-visible:outline-2 focus-visible:outline-ring"
          aria-label="ShareOnWeb home"
        >
          <BrandMark className="size-7" />
          <span className="font-display text-lg font-semibold tracking-[-0.01em]">ShareOnWeb</span>
        </a>

        <nav className="ml-3 hidden items-center gap-0.5 sm:flex" aria-label="Main navigation">
          {nav.map((item) => (
            <a
              key={item.key}
              {...spaAnchorProps(item.href, item.action)}
              aria-current={current === item.key ? 'page' : undefined}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-accent/60 hover:text-foreground active:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
                current === item.key
                  ? 'bg-accent font-medium text-foreground'
                  : 'text-muted-foreground',
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => openPalette(true)}
            className="hidden h-9 items-center gap-2 rounded-lg border bg-muted/50 px-3 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:flex"
            aria-label="Open quick actions (Command palette)"
            title="Quick actions (⌘K)"
          >
            <Command className="size-3.5" aria-hidden="true" />
            <span>Quick actions</span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </button>
          <Button
            variant="ghost"
            size="icon"
            className="size-9 md:hidden"
            onClick={() => openPalette(true)}
            aria-label="Open quick actions (Command palette)"
          >
            <Command className="size-4" aria-hidden="true" />
          </Button>

          {canInstall && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 bg-transparent"
              onClick={() => void onHeaderInstall()}
            >
              <Download className="size-4" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">Install</span>
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="h-9 gap-1.5">
                <Plus className="size-4" aria-hidden="true" />
                <span className="hidden xs:inline sm:inline">New session</span>
                <ChevronDown className="size-3.5 opacity-70" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Start a live tool in one click
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {INSTANT_START_APPS.map((id) => {
                const found = getVariant(id)
                if (!found) return null
                const { app, variant } = found
                return (
                  <DropdownMenuItem key={id} onClick={() => void quickStart(id)}>
                    <span className="text-sm font-medium">
                      {app.name}
                      {app.variants?.length ? (
                        <span className="ml-1.5 font-normal text-muted-foreground">
                          · {variant.name}
                        </span>
                      ) : null}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground">starts now</span>
                  </DropdownMenuItem>
                )
              })}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate({ name: 'home' })}>
                <span className="text-sm font-medium">
                  All {getLiveApps().length} tools
                </span>
                <span className="ml-auto text-xs text-muted-foreground">Discover</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openJoin()}>
                <span className="text-sm font-medium">I have a code</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <ThemeToggle />

          {/* The real hamburger: a full panel with the whole page map —
              reachable from every viewport, keyboard-trapped while open,
              scroll-locked, Escape closes, focus returns to the button. */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label="Open menu"
              >
                <Menu className="size-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-72 flex-col overflow-y-auto sm:w-80">
              <SheetHeader className="text-left">
                <SheetTitle className="flex items-center gap-2 font-display text-base">
                  <BrandMark className="size-5" /> Menu
                </SheetTitle>
                <SheetDescription className="text-xs">
                  Every page on ShareOnWeb, one panel. Press <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">Esc</kbd> to close.
                </SheetDescription>
              </SheetHeader>

              <nav aria-label="Menu — main" className="px-3">
                <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Browse
                </p>
                <ul className="space-y-0.5">
                  {nav.map((item) => (
                    <li key={item.key}>
                      <a
                        {...spaAnchorProps(item.href, () => {
                          setMenuOpen(false)
                          item.action()
                        })}
                        aria-current={current === item.key ? 'page' : undefined}
                        className={cn(menuItemClass, current === item.key && 'bg-accent font-medium')}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>

                <p className="px-2.5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Pages
                </p>
                <ul className="space-y-0.5">
                  {pages.map((item) => (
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

                <p className="px-2.5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Actions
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
                      Quick actions
                      <kbd className="ml-auto rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
                        ⌘K
                      </kbd>
                    </button>
                  </li>
                  <li>
                    <button
                      className={menuItemClass}
                      onClick={() => {
                        setMenuOpen(false)
                        openJoin()
                      }}
                    >
                      <MessagesSquare className="size-4 text-muted-foreground" aria-hidden="true" />
                      I have a code
                    </button>
                  </li>
                </ul>

                <p className="px-2.5 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Legal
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
                <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Open source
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
                      This project on GitHub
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
                      The builder’s profile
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

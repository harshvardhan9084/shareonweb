'use client'

// The application shell: view switching, URL sync, code-split heavy views.
// Rendered by the server pages; when the URL points at a tool (/beam), the
// tool's landing view takes part in the server HTML so search engines and
// answer engines see the real, action-first content of every tool. Session
// paths (/7K2T29) hydrate against the session API and fail into an honest
// "not available" state instead of a silent redirect. Doctrine: DESIGN.md.

import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import nextDynamic from 'next/dynamic'
import {
  usePlatform,
  parsePath,
  replaceUrlForView,
  syncTitle,
  recallScroll,
} from '@/lib/store'
import { fetchSession } from '@/lib/api'
import { normalizeCode, looksLikeSessionCode } from '@/lib/code'
import { scrollToTop, scrollToY } from '@/lib/scroll'
import { warmRelay } from '@/lib/relay-endpoint'
import { useToolHistory } from '@/lib/tool-history'
import { useLanguage } from '@/lib/i18n/store'
import { ConnectionPill } from '@/components/platform/connection-pill'
import type { View } from '@/lib/store'
import { getTopApp } from '@/lib/registry'
import { Header } from '@/components/platform/header'
import { Footer } from '@/components/platform/footer'
import { InstallDialog } from '@/components/platform/install-dialog'
import LaunchIntent from '@/components/platform/launch-intent'
import { DiscoverView } from '@/components/platform/discover-view'
import { CategoryView } from '@/components/platform/category-view'
import { ThemesIndexView } from '@/components/platform/themes-index-view'
import { SearchView } from '@/components/platform/search-view'
import { SearchVisibilityView } from '@/components/platform/search-visibility-view'
import { ToolsView } from '@/components/platform/tools-view'
import { SessionGate } from '@/components/platform/session-gate'
import { ToolViewSkeleton } from '@/components/platform/tool-view-skeleton'
import { ShortcutsDialog } from '@/components/platform/shortcuts-dialog'
import { useKeyboardNav, useShortcuts } from '@/hooks/use-keyboard-nav'
import { humanError } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { CircleAlert, Home, KeyRound, LogIn } from 'lucide-react'

// Session runtime and private views stay code-split and client-only — the
// first paint never waits on the WebRTC stack.
const SessionView = nextDynamic(
  () => import('@/components/platform/session-view').then((m) => m.SessionView),
  { ssr: false, loading: () => <SessionGate label="Loading the session" /> },
)

// The shared fallback for every code-split view: a centered muted line in the
// shell's own visual language, so a slow connection never leaves a blank
// page while a chunk loads. Defined once, attached to each dynamic import
// below. Tool pages get their own shape-matched skeleton instead (see
// ToolViewSkeleton) — only the two tool-page boundaries below use it.
function ViewLoading() {
  return (
    <div
      className="flex flex-col items-center justify-center py-24 text-center sm:py-32"
      aria-busy="true"
      aria-live="polite"
    >
      <p className="text-sm text-muted-foreground">Loading…</p>
    </div>
  )
}

// The two tool-page views: ssr:true keeps their HTML in the server render
// (tool pages are statically prerendered — search engines must see the real,
// action-first content), while the client chunk loads async on top of that
// HTML. Splitting them here keeps the ~130 instant tools and their heavy
// libraries (JSZip, pdf-lib, epub.js, tesseract.js, qrcode, gifenc) out of
// every route's client bundle: the shell no longer pulls the whole tool
// graph through instant-tool-map just to boot.

const InstantSurface = nextDynamic(
  () => import('@/components/instant/instant-surface').then((m) => m.InstantSurface),
  { ssr: true, loading: ToolViewSkeleton },
)
const AppLandingView = nextDynamic(
  () => import('@/components/platform/app-landing-view').then((m) => m.AppLandingView),
  { ssr: true, loading: ToolViewSkeleton },
)

// Scroll restore after back/forward must run before paint (no top-flash); on
// the server there is nothing to restore, so the alias sidesteps the SSR
// layout-effect warning.
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect
const MySessionsView = nextDynamic(
  () => import('@/components/platform/my-sessions-view').then((m) => m.MySessionsView),
  { ssr: false, loading: ViewLoading },
)
const HelpView = nextDynamic(
  () => import('@/components/platform/help-view').then((m) => m.HelpView),
  { ssr: false, loading: ViewLoading },
)
// Flat content pages: static prose, code-split so the home bundle stays lean.
const AboutView = nextDynamic(
  () => import('@/components/platform/about-view').then((m) => m.AboutView),
  { ssr: false, loading: ViewLoading },
)
const HowToUseView = nextDynamic(
  () => import('@/components/platform/how-to-use-view').then((m) => m.HowToUseView),
  { ssr: false, loading: ViewLoading },
)
const BlogView = nextDynamic(
  () => import('@/components/platform/blog-view').then((m) => m.BlogView),
  { ssr: false, loading: ViewLoading },
)
const PostView = nextDynamic(
  () => import('@/components/platform/post-view').then((m) => m.PostView),
  { ssr: false, loading: ViewLoading },
)
const ChangelogView = nextDynamic(
  () => import('@/components/platform/changelog-view').then((m) => m.ChangelogView),
  { ssr: false, loading: ViewLoading },
)
const RateView = nextDynamic(
  () => import('@/components/platform/rate-view').then((m) => m.RateView),
  { ssr: false, loading: ViewLoading },
)
const FeatureRequestView = nextDynamic(
  () => import('@/components/platform/feature-request-view').then((m) => m.FeatureRequestView),
  { ssr: false, loading: ViewLoading },
)
const PrivacyView = nextDynamic(
  () => import('@/components/platform/privacy-view').then((m) => m.PrivacyView),
  { ssr: false, loading: ViewLoading },
)
const TermsView = nextDynamic(
  () => import('@/components/platform/terms-view').then((m) => m.TermsView),
  { ssr: false, loading: ViewLoading },
)
const LinksView = nextDynamic(
  () => import('@/components/platform/links-view').then((m) => m.LinksView),
  { ssr: false, loading: ViewLoading },
)
const ContactView = nextDynamic(
  () => import('@/components/platform/contact-view').then((m) => m.ContactView),
  { ssr: false, loading: ViewLoading },
)
const SecurityView = nextDynamic(
  () => import('@/components/platform/security-view').then((m) => m.SecurityView),
  { ssr: false, loading: ViewLoading },
)
const AccessibilityView = nextDynamic(
  () => import('@/components/platform/accessibility-view').then((m) => m.AccessibilityView),
  { ssr: false, loading: ViewLoading },
)
const RoadmapView = nextDynamic(
  () => import('@/components/platform/roadmap-view').then((m) => m.RoadmapView),
  { ssr: false, loading: ViewLoading },
)
const PressView = nextDynamic(
  () => import('@/components/platform/press-view').then((m) => m.PressView),
  { ssr: false, loading: ViewLoading },
)
const PricingView = nextDynamic(
  () => import('@/components/platform/pricing-view').then((m) => m.PricingView),
  { ssr: false, loading: ViewLoading },
)
const StatusView = nextDynamic(
  () => import('@/components/platform/status-view').then((m) => m.StatusView),
  { ssr: false, loading: ViewLoading },
)
const SiteMapView = nextDynamic(
  () => import('@/components/platform/site-map-view').then((m) => m.SiteMapView),
  { ssr: false, loading: ViewLoading },
)
// Dialogs are mounted closed and their chunks load at shell boot; a loading
// scene in their slot would only flash below the footer. Null keeps that
// invisible while the chunk is in flight.
const JoinDialog = nextDynamic(
  () => import('@/components/platform/join-dialog').then((m) => m.JoinDialog),
  { ssr: false, loading: () => null },
)
const CommandPalette = nextDynamic(
  () => import('@/components/platform/command-palette').then((m) => m.CommandPalette),
  { ssr: false, loading: () => null },
)

// Connectivity is an external system — subscribe, don't mirror it into
// state (same source of truth the ConnectionPill reads; server snapshot
// claims online so boot HTML never renders the offline spacer).
function subscribeConnectivity(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

export function AppShell({ initialView }: { initialView?: View }) {
  const view = usePlatform((s) => s.view)
  const activeSession = usePlatform((s) => s.activeSession)
  const openJoin = usePlatform((s) => s.openJoin)
  const navigate = usePlatform((s) => s.navigate)
  // The shortcuts dialog is rendered by the shell but controlled through the
  // useShortcuts store: the ? key (useKeyboardNav below), the footer link,
  // the How-to-use page and the palette's "Keyboard shortcuts" item all write
  // that store. Subscribing here and passing plain props keeps the dialog a
  // pure controlled component with a single source of truth.
  const shortcutsOpen = useShortcuts((s) => s.open)
  const setShortcutsOpen = useShortcuts((s) => s.setOpen)
  // The keyboard layer: /, t, m, ?, and the g-sequences (see the hook and the
  // ? sheet). Mounted once per shell, side-effect only.
  useKeyboardNav()
  const [hydratingSession, setHydratingSession] = useState(false)
  const [failedCode, setFailedCode] = useState<string | null>(null)
  // True while the browser reports no connection. The pill below the footer
  // decides its own visibility from the same subscription.
  const offline = useSyncExternalStore(
    subscribeConnectivity,
    () => !navigator.onLine,
    () => false,
  )
  // URL/session hydration settles after an await — every setState behind the
  // await is guarded so a slow session fetch resolving after an unmount
  // never writes into a dead component.
  const mountedRef = useRef(false)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])
  // Set right before a popstate-driven URL application; the layout effect
  // below consumes it once the restored view has committed.
  const pendingRestoreRef = useRef(false)

  // Boot view: with a tool path (/beam) the server already rendered this
  // tool's landing view. Keep showing it on the first client render so
  // hydration matches, then hand control back to the store once the URL is
  // applied. State, not a ref: clearing it must trigger the re-render that
  // swaps the boot view for the store's view.
  const [bootView, setBootView] = useState<View | null>(initialView ?? null)
  const shownView = bootView ?? view

  // R28: the platform remembers the tools a person opens. Every navigation
  // path — direct URL, card click, palette, related-box, back/forward —
  // funnels through this one place: when a tool view is shown, it is
  // recorded into the local tool memory that feeds "Your tools" on Discover
  // and the top of the command palette. Boot HTML included: the very first
  // tool page a person lands on counts as a use.
  useEffect(() => {
    if (shownView.name === 'app') useToolHistory.getState().record(shownView.appId)
  }, [shownView])

  // Keep the tab title in lockstep with the store's view. The server owns the
  // title for the boot HTML; after the boot handoff (and whenever the store
  // view changes) the title follows the store. Re-asserted a beat later as
  // well: when React recovers from a hydration mismatch it replays the tree,
  // which re-commits the server metadata title over an imperative sync.
  useEffect(() => {
    if (bootView) return
    syncTitle(view)
    const raf = requestAnimationFrame(() => syncTitle(view))
    const t = setTimeout(() => syncTitle(view), 900)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t)
    }
  }, [view, bootView])

  // Parse the URL into app state — on first load and on back/forward.
  useEffect(() => {
    // Store actions via getState(): they are stable singletons, so the boot
    // effect can honestly declare an empty dependency list and run exactly
    // once (react-hooks/exhaustive-deps).
    const { loadRecent, setActiveSession, addRecent, openJoin } = usePlatform.getState()
    loadRecent()
    // R28: load the tool memory (recent + pinned) from localStorage so the
    // home strip and the palette's "Your tools" group can render it.
    useToolHistory.getState().hydrate()
    // Q4 i18n: upgrade the interface language right after boot. The store
    // boots 'en' so the first render matches the server-prerendered English
    // HTML, then this re-renders the chrome in the persisted language (see
    // the boot note in i18n/store.ts).
    useLanguage.getState().hydrate()

    // Start the hosted relay's cold start on the very first render — while
    // the person is surfing or setting up tools, not while they wait inside
    // a session. Deduped inside warmRelay; a no-op for the local relay.
    warmRelay()

    // The SPA swaps views without full page loads; the browser must never
    // resurrect an old scroll offset after back/forward or a view swap
    // (the "opened a feature and landed at the bottom" bug).
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'

    const toTop = () => scrollToTop()

    async function openSessionByCode(rawCode: string): Promise<boolean> {
      const code = normalizeCode(rawCode)
      setFailedCode(null)
      setHydratingSession(true)
      try {
        const session = await fetchSession(code)
        if (!mountedRef.current) return false
        setActiveSession(session)
        addRecent({
          code: session.code,
          appId: session.appId,
          createdAt: session.createdAt,
          expiresAt: session.expiresAt,
          title: session.title,
        })
        const next: View = { name: 'session', code: session.code }
        usePlatform.setState({ view: next })
        replaceUrlForView(next)
        syncTitle(next)
        toTop()
        return true
      } catch (err) {
        if (!mountedRef.current) return false
        setFailedCode(code)
        toast.error(humanError(err, 'That session is not available.'))
        return false
      } finally {
        if (mountedRef.current) setHydratingSession(false)
      }
    }

    async function applyFromUrl() {
      // Every URL-driven view lands at the top of the page.
      toTop()

      // Legacy query-param links first (?s=, ?join=, ?app=, ?view=) — QR
      // codes and bookmarks printed before path routing existed still
      // resolve. Only honored while on "/", so a real path like /beam is
      // never hijacked by stray params.
      const params = new URLSearchParams(window.location.search)
      const hasLegacy =
        params.has('s') || params.has('join') || params.has('app') || params.has('view')

      if (hasLegacy && parsePath(window.location.pathname)?.name === 'home') {
        const s = params.get('s')
        const app = params.get('app')
        const join = params.get('join')
        const viewParam = params.get('view')

        if (s) {
          // R13: /?s= now carries double duty. A digit-first code-shaped value
          // (sessions open with a number) is a join attempt — QR codes and
          // bookmarks printed before path routing still resolve. Anything
          // else is a search query and opens the results page.
          if (looksLikeSessionCode(s)) {
            await openSessionByCode(s)
            return
          }
          const next: View = { name: 'search', query: s }
          usePlatform.setState({ view: next })
          replaceUrlForView(next)
          syncTitle(next)
          return
        }

        if (join) {
          openJoin(normalizeCode(join))
          // Strip the join param so closing the dialog does not re-open it.
          window.history.replaceState(null, '', '/')
          return
        }

        if (app) {
          // parsePath resolves variant ids too: /?app=drop lands on /share
          // (the drop variant merged into the share tool page).
          const parsed = parsePath(`/${app}`)
          if (parsed?.name === 'app') {
            usePlatform.setState({ view: parsed, activeAppId: parsed.appId })
            replaceUrlForView(parsed)
            syncTitle(parsed)
            return
          }
        }

        if (viewParam === 'sessions' || viewParam === 'help') {
          const next: View = { name: viewParam }
          usePlatform.setState({ view: next })
          replaceUrlForView(next)
          syncTitle(next)
          return
        }
      }

      // Real paths: /beam, /7K2T29, /help, /sessions, /.
      const fromPath = parsePath(window.location.pathname)
      if (fromPath) {
        if (fromPath.name === 'session') {
          await openSessionByCode(fromPath.code)
          return
        }
        usePlatform.setState({
          view: fromPath,
          ...(fromPath.name === 'app' ? { activeAppId: fromPath.appId } : {}),
        })
        replaceUrlForView(fromPath)
        syncTitle(fromPath)
        return
      }

      usePlatform.setState({ view: { name: 'home' } })
      syncTitle({ name: 'home' })
    }

    void applyFromUrl()
      .catch((err) => {
        // A failed URL parse must never strand the shell on its boot view.
        console.error('[sow] applyFromUrl failed:', err)
        usePlatform.setState({ view: { name: 'home' } })
        syncTitle({ name: 'home' })
      })
      .then(() => {
        // The URL has been applied; the store is the source of truth now.
        if (mountedRef.current) setBootView(null)
      })
    const onPop = () => {
      // Back/forward: do NOT drop the person at the very top. Mark a pending
      // restore; after the URL-driven view commits, the layout effect below
      // puts the scroll back where this view was last left.
      pendingRestoreRef.current = true
      void applyFromUrl()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Back/forward scroll restoration. applyFromUrl lands every URL-driven
  // view at the top by default (forward navigation wants that); when the
  // navigation came from history, this runs right after the restored view
  // commits and restores the remembered offset instead.
  useIsoLayoutEffect(() => {
    if (bootView) return
    if (!pendingRestoreRef.current) return
    pendingRestoreRef.current = false
    const saved = recallScroll(view)
    scrollToY(saved ?? 0)
  }, [view, bootView])

  return (
    <div className="flex min-h-dvh flex-col">
      {/* The install dialog — mounted once, reachable from the header button,
          the hamburger, the footer link and the landing banner (R15). */}
      <InstallDialog />
      {/* Q3: the launch-intent consumer — PWA file launches and OS share
          hand-offs enter here once per load and navigate through the same
          platform store every other navigation uses. Renders nothing. */}
      <LaunchIntent />
      {/* First Tab stop on every page: the standard skip link, visible only
          while focused, so keyboard and screen-reader users can step past
          the header on every view change. */}
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 focus-visible:outline-none">
        {hydratingSession ? (
          <SessionGate
            label="Opening the session"
            code={shownView.name === 'session' ? shownView.code : undefined}
          />
        ) : failedCode &&
          !(
            shownView.name === 'session' &&
            activeSession &&
            activeSession.code === shownView.code
          ) ? (
          <SessionUnavailable
            code={failedCode}
            onHome={() => {
              setFailedCode(null)
              navigate({ name: 'home' })
            }}
            onJoin={() => {
              setFailedCode(null)
              openJoin()
            }}
          />
        ) : shownView.name === 'home' ? (
          <DiscoverView />
        ) : shownView.name === 'search' ? (
          <SearchView query={shownView.query} />
        ) : shownView.name === 'themes' ? (
          <ThemesIndexView />
        ) : shownView.name === 'category' ? (
          <CategoryView categoryId={shownView.categoryId} />
        ) : shownView.name === 'app' ? (
          getTopApp(shownView.appId)?.kind === 'instant' ? (
            <InstantSurface appId={shownView.appId} />
          ) : (
            <AppLandingView appId={shownView.appId} />
          )
        ) : shownView.name === 'session' ? (
          activeSession && activeSession.code === shownView.code ? (
            <SessionView session={activeSession} />
          ) : (
            <SessionGate label="Restoring the session" code={shownView.code} />
          )
        ) : shownView.name === 'sessions' ? (
          <MySessionsView />
        ) : shownView.name === 'about' ? (
          <AboutView />
        ) : shownView.name === 'how-to-use' ? (
          <HowToUseView />
        ) : shownView.name === 'blog' ? (
          <BlogView />
        ) : shownView.name === 'post' ? (
          <PostView slug={shownView.slug} />
        ) : shownView.name === 'changelog' ? (
          <ChangelogView />
        ) : shownView.name === 'rate' ? (
          <RateView />
        ) : shownView.name === 'feature-request' ? (
          <FeatureRequestView />
        ) : shownView.name === 'privacy' ? (
          <PrivacyView />
        ) : shownView.name === 'terms' ? (
          <TermsView />
        ) : shownView.name === 'links' ? (
          <LinksView />
        ) : shownView.name === 'contact' ? (
          <ContactView />
        ) : shownView.name === 'security' ? (
          <SecurityView />
        ) : shownView.name === 'accessibility' ? (
          <AccessibilityView />
        ) : shownView.name === 'roadmap' ? (
          <RoadmapView />
        ) : shownView.name === 'press' ? (
          <PressView />
        ) : shownView.name === 'pricing' ? (
          <PricingView />
        ) : shownView.name === 'status' ? (
          <StatusView />
        ) : shownView.name === 'search-visibility' ? (
          <SearchVisibilityView />
        ) : shownView.name === 'site-map' ? (
          <SiteMapView />
        ) : shownView.name === 'tools' ? (
          <ToolsView />
        ) : (
          <HelpView />
        )}
      </main>
      <Footer />
      {/* While the browser is offline the fixed ConnectionPill covers the
          footer's bottom row; this spacer holds the page open beneath it for
          the whole offline period. The pill has its own dismissal — the
          spacer intentionally stays so the footer is never buried. */}
      {offline && <div aria-hidden="true" data-offline-spacer className="h-16" />}
      <JoinDialog />
      <CommandPalette />
      {/* Shortcuts sheet (?): the ? key handler lives in useKeyboardNav above
          — typing-target guarded, preventDefault'd, and inert while the
          palette's input holds focus — so no second keydown listener here. */}
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      {/* R28: the honest offline moment — appears only while the browser
          reports no connection, states what still works, vanishes on return. */}
      <ConnectionPill />
    </div>
  )
}

// The honest dead end: a session link that no longer resolves. Three real
// ways out, no silent redirect to a page that pretends nothing happened.
function SessionUnavailable({
  code,
  onHome,
  onJoin,
}: {
  code: string
  onHome: () => void
  onJoin: () => void
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center sm:py-32">
      <div className="flex size-16 items-center justify-center rounded-2xl border bg-card">
        <CircleAlert className="size-7 text-muted-foreground" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-display text-xl font-semibold tracking-[-0.01em]">
        That session is not available
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The code <span className="font-mono font-medium">{code}</span> has
        expired, was ended, or was mistyped. Sessions live for 24 hours, then they are gone
        for good.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button onClick={onHome}>
          <Home className="size-4" aria-hidden="true" /> Discover tools
        </Button>
        <Button variant="outline" className="bg-transparent" onClick={onJoin}>
          <KeyRound className="size-4" aria-hidden="true" /> Join another code
        </Button>
      </div>
      <p className="mt-6 flex items-center gap-1.5 text-xs text-muted-foreground">
        <LogIn className="size-3.5" aria-hidden="true" /> Joining one you are in? Ask the host
        to re-share the link.
      </p>
    </div>
  )
}

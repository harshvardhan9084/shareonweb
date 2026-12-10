'use client'

// Discover — the index. Do-it-first: the working controls (search the
// catalog, start a tool, join with a code) sit in the first viewport, beside
// a stylized product mockup (the "screen-shots like" object the owner asked
// for). The catalog renders like the directory the owner named as the
// reference (procsctools.in/tools): a category tab rail over a real card
// grid, with category deep links (/#cat-<id>) still landing on their group.
// Visual direction per DESIGN.md (owner directive 2026-11-30): ryzenstudy-style
// hero — truth badge, warm display headline, bold-clause subtitle, one big
// search field with its filled button inside, the one-click starts and the
// code row. Everything honest: the real thing starts one click away.
// R15: the three.js logo concept was removed for good with Lenis, GSAP and
// every scroll-driven effect. R16 (owner verdict): the hero object goes too —
// "I never wanted a logo on the landing page (the big one like today's)" —
// so the hero is words and search only, and the mark lives in the favicon,
// the app icons and the header, with the tile centring fixed at the source
// (the globe on the utmost centre of every icon).

import { memo, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { AppIcon } from '@/components/platform/app-icon'
import { InstallBanner } from '@/components/platform/install-banner'
import { YourToolsStrip } from '@/components/platform/your-tools-strip'
import { usePlatform } from '@/lib/store'
import { quickStart } from '@/lib/quick-start'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { CHANGELOG } from '@/lib/changelog'
import { scrollToEl } from '@/lib/scroll'
import { popularSeeds as POPULAR_SEEDS } from '@/lib/search-seeds'
import {
  CATEGORIES,
  INSTANT_START_APPS,
  appsByCategory,
  getLiveApps,
  searchApps,
  getApp,
  getVariant,
  type AppDef,
} from '@/lib/registry'
import { HOME_FAQS } from '@/lib/seo'
import { fetchSession } from '@/lib/api'
import { normalizeCode } from '@/lib/code'
import { Button } from '@/components/ui/button'
import { CodeInput } from '@/components/platform/code-input'
import {
  Search,
  CircleAlert,
  ArrowRight,
  Cable,
  CloudUpload,
  UserPlus,
  Loader2,
  KeyRound,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useT } from '@/lib/i18n/store'

const QUICK_START_LABELS: Record<string, string> = {
  beam: 'Share text now',
  zip: 'Zip or unzip now',
  image: 'Compress images now',
  hash: 'Hash a file now',
  password: 'Generate a password now',
  drop: 'Send files now',
  'folder-share': 'Send a folder now',
  canvas: 'Draw together now',
  roundtable: 'Open a room now',
  'shared-docs': 'Write a note together',
  'screen-share': 'Share my screen now',
  'video-call': 'Start a video call',
  'audio-call': 'Start a voice call',
  'walkie-talkie': 'Open a walkie-talkie',
  'quick-pair': 'Pair a device now',
  'group-meeting': 'Start a meeting room',
}

function startLabel(id: string): string {
  const found = getVariant(id)
  if (!found) return id
  return QUICK_START_LABELS[id] ?? found.app.name
}

function startIcon(id: string): string {
  return getVariant(id)?.variant.icon ?? 'zap'
}

// The familiar detours, and the tool that removes each one.
const DETOURS: Array<{ detour: string; icon: typeof Cable; fix: string; appId: string }> = [
  {
    detour: 'Emailing files to yourself',
    icon: CloudUpload,
    fix: 'Drop moves them device to device: nothing uploaded, nothing waiting.',
    appId: 'drop',
  },
  {
    detour: 'Installing an app for a two-minute task',
    icon: Cable,
    fix: 'Every tool runs in the tab you already have open.',
    appId: 'quick-pair',
  },
  {
    detour: 'Creating an account to meet for five minutes',
    icon: UserPlus,
    fix: 'The code is the only ticket. Open the room, share it, done.',
    appId: 'roundtable',
  },
]

// ---------------------------------------------------------------- registry math
// The registry never changes at runtime, so every pure derivation of it is
// computed ONCE at module scope instead of per render — and typing in the
// hero search re-renders this component per keystroke, which used to re-run
// all of these filters every time (R33). getLiveApps() and appsByCategory()
// return fresh filtered arrays on each call; the maps below pin one result.
const LIVE_APPS = getLiveApps()
const LIVE_COUNT = LIVE_APPS.length
const SESSION_TOOL_COUNT = LIVE_APPS.filter((a) => a.kind !== 'instant').length
const APPS_BY_CATEGORY = new Map(CATEGORIES.map((c) => [c.id, appsByCategory(c.id)]))
const LIVE_APPS_BY_CATEGORY = new Map(
  CATEGORIES.map((c) => [
    c.id,
    (APPS_BY_CATEGORY.get(c.id) ?? []).filter((a) => a.status === 'live'),
  ]),
)
const THEME_DIVISIONS = CATEGORIES.map((c) => ({
  id: c.id,
  label: c.label,
  icon: c.icon,
  count: LIVE_APPS_BY_CATEGORY.get(c.id)?.length ?? 0,
}))

// Q4-D: instant tools live today — the honest "today" on the 240-target line
// under the theme division (docs/vision-1-year.md, Pillar 1: 123 becomes 240
// instant tools in one year). Derived once at module scope like every number
// above; LIVE_APPS is already live-only (getLiveApps), so the filter is on
// kind alone.
const INSTANT_LIVE_COUNT = LIVE_APPS.filter((a) => a.kind === 'instant').length

// The mood row (crazygames' mood-collection pattern): one curated shelf that
// answers "I have two minutes" — ids hand-picked from the registry. The
// brief's 'picker-wheel' is not a real id, so 'picker' (Random Picker Studio,
// the wheel-of-names/coin/dice shelf, same quick-gap role) stands in; the
// other five are real live ids. Rendered with the same ToolCard as the
// catalog, laid out with the category rail's horizontal scroller.
const MOOD_ROW_IDS = ['picker', 'qr', 'morse', 'mini-arcade', 'typing-test', 'password']
const MOOD_ROW_APPS = MOOD_ROW_IDS.flatMap((id) => {
  const app = getApp(id)
  return app && app.status === 'live' ? [app] : []
})

// R21: the tool card, shared by the category grid and the "AI tools" tab —
// one definition so the AI badge lands everywhere the same way. A real anchor
// with the tool's own path: the URL shows in the status bar on hover and the
// browser context menu offers "open in new tab". Modifier clicks keep their
// native behavior; a plain click stays inside the SPA.
// memo (R33): the app object comes from the module-scope registry maps and
// openApp is a zustand store action (stable reference), so a keystroke in
// the hero search re-renders DiscoverView without re-rendering every card.
const ToolCard = memo(function ToolCard({ app, openApp }: { app: AppDef; openApp: (id: string) => void }) {
  const live = app.status === 'live'
  const body = (
    <>
      <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
        <AppIcon
          name={app.icon}
          className={cn('size-5', live ? 'text-primary' : 'text-muted-foreground')}
          aria-hidden="true"
        />
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            'flex items-center gap-1.5 text-[15px] font-medium leading-snug',
            !live && 'text-muted-foreground',
          )}
        >
          {app.name}
          {app.ai && (
            <span
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary"
              title="AI-powered"
            >
              <Sparkles className="size-2.5" aria-hidden="true" />
              AI
            </span>
          )}
        </span>
        <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted-foreground">
          {app.tagline}
        </span>
        {/* Derived availability chip (labs.google-style): read straight from
            the registry flags — on-device AI vs the shared gateway with its
            daily quota. No new data, just the two flags the card already has. */}
        {app.ai && (
          <span
            className={cn(
              'mt-1.5 inline-flex w-fit shrink-0 items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium',
              app.serverAssisted
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                : 'bg-positive/10 text-positive',
            )}
            title={app.serverAssisted
              ? 'This AI tool sends its text through the AI gateway — a free daily quota applies'
              : 'This AI tool runs its model entirely on this device'}
          >
            {app.serverAssisted ? 'AI gateway · free daily quota' : 'Runs entirely on-device'}
          </span>
        )}
      </span>
      <span
        className={cn(
          'mt-auto inline-flex items-center gap-1 text-sm font-medium',
          live ? 'text-primary' : 'text-muted-foreground/70',
        )}
      >
        {live ? (
          <>
            Open
            <ArrowRight
              className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              aria-hidden="true"
            />
          </>
        ) : (
          'Planned'
        )}
      </span>
    </>
  )
  const cardClass =
    'group flex h-full w-full flex-col gap-3 rounded-lg border bg-card p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none hover:border-foreground/25 hover:bg-accent/50 active:bg-muted'
  return (
    <li>
      {live ? (
        <a
          {...spaAnchorProps(`/${app.id}`, () => openApp(app.id))}
          aria-label={`Open ${app.name}: ${app.tagline}`}
          className={cardClass}
        >
          {body}
        </a>
      ) : (
        <button
          onClick={() => openApp(app.id)}
          aria-label={`${app.name}: ${app.tagline} (planned)`}
          className={cardClass}
        >
          {body}
        </button>
      )}
    </li>
  )
})

// The momentum row (R29): the changelog is the site's diary, yet home never
// surfaced it — a returning visitor could not see the site moving. This reads
// the newest entry (real git-log dates, nothing invented) and links through.
// The date label is deterministic (no relative time) so the server HTML and
// the hydration render always agree.
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function latestUpdateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`
}

function LatestUpdateRow() {
  const navigate = usePlatform((s) => s.navigate)
  const latest = CHANGELOG[0]
  if (!latest) return null
  return (
    <section className="border-b" aria-label="Latest update">
      <div className="mx-auto w-full max-w-6xl px-4 py-5">
        <a
          {...spaAnchorProps('/changelog', () => navigate({ name: 'changelog' }))}
          className="group flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm"
          aria-label={`Latest update, ${latestUpdateLabel(latest.date)}: ${latest.title} — open the changelog`}
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Latest update
          </span>
          <span className="font-medium text-foreground">{latest.title}</span>
          <span className="text-muted-foreground">{latestUpdateLabel(latest.date)}</span>
          <ArrowRight
            className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
            aria-hidden="true"
          />
        </a>
      </div>
    </section>
  )
}

export function DiscoverView() {
  const openApp = usePlatform((s) => s.openApp)
  const setActiveSession = usePlatform((s) => s.setActiveSession)
  const addRecent = usePlatform((s) => s.addRecent)
  const openJoin = usePlatform((s) => s.openJoin)
  const navigate = usePlatform((s) => s.navigate)
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  // APG combobox state for the hero suggestions: -1 means nothing highlighted.
  const [activeIndex, setActiveIndex] = useState(-1)
  const listId = useId()
  const optionId = (index: number) => `${listId}-option-${index}`
  // The catalog filter: 'all' shows every category group; otherwise the one
  // category's cards fill the grid.
  const [activeCat, setActiveCat] = useState<'all' | string>('all')

  const [joinCode, setJoinCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)
  // Q4 i18n: the listed home strings come from the dictionary; boot state is
  // 'en' so the first render matches the server HTML (see i18n/store.ts).
  // Only text nodes change between languages — no conditional return path
  // changes shape, so the server-prerendered markup stays hydration-safe.
  const t = useT()

  // Async handlers below (joinSession) settle after an await — every setState
  // behind the await is guarded so an unmount (navigation, session handoff)
  // never writes into a dead component.
  const mountedRef = useRef(false)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const results = useMemo(() => (query.trim() ? searchApps(query) : []), [query])
  // The combobox popup — the same condition that rendered the list before;
  // the ARIA wiring reuses it for aria-expanded.
  const suggestionsOpen = focused && results.length > 0
  // A panel (suggestion listbox OR the "nothing matches" note) is visible
  // whenever the field is focused with non-empty text, so that — not
  // suggestionsOpen alone — is what aria-expanded must report.
  const searchPanelOpen = focused && query.trim().length > 0
  // Registry-derived numbers are module constants (see the top of the file):
  // the registry never changes at runtime, so recomputing them per render —
  // per keystroke, really — was pure waste.
  const liveCount = LIVE_COUNT
  const startApps = INSTANT_START_APPS.slice(0, 3)

  // The live stat band: every number on this page derives from the registry,
  // so when a tool ships (and the page rebuilds), the landing updates itself
  // — the owner's rule that "100" was never a permanent truth, just the
  // current count.
  const sessionToolCount = SESSION_TOOL_COUNT
  // R23 (owner verdict): the six-tile band had to go. Its four sub-buckets
  // summed to 140, not 130 — the AI tile double-counted the server-assisted
  // one — and the "one stop at the server" tile left with them. The band is
  // now two primary numbers (the whole catalog, the themes it divides into)
  // and the child cards are the division itself: one card per theme, every
  // tool counted exactly once, so the row sums to the total by construction.
  // The AI tools live in their own 'ai' theme since R23, so the AI shelf is
  // one of the child cards. Data-flow honesty stays the paragraph's job —
  // with words, not a competing number.
  const themeCount = CATEGORIES.length

  // Close the suggestion dropdown on outside click and on blur (focusout
  // bubbles, so a keyboard user tabbing out of the list closes it too — the
  // related-target check keeps focus *inside* the container from closing).
  function closeSuggestions() {
    setFocused(false)
    setActiveIndex(-1)
  }
  useEffect(() => {
    // closeSuggestions inlined (the same two setters) so this listener can
    // subscribe exactly once with an honest empty dependency list
    // (react-hooks/exhaustive-deps).
    function onDocMousedown(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setFocused(false)
        setActiveIndex(-1)
      }
    }
    document.addEventListener('mousedown', onDocMousedown)
    return () => document.removeEventListener('mousedown', onDocMousedown)
  }, [])

  // Keep the highlighted suggestion in view while arrowing (APG combobox).
  useEffect(() => {
    if (!suggestionsOpen || activeIndex < 0) return
    document
      .getElementById(`${listId}-option-${activeIndex}`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [suggestionsOpen, activeIndex, listId])

  // A fresh load of /#cat-<id> — right-click a footer section link, "open in
  // new tab" — should land on that category: its tab activates and the grid
  // scrolls into view. Plain SPA clicks scroll there themselves (footer
  // goCategory); this covers the URL-is-the-truth case.
  useEffect(() => {
    const m = window.location.hash.match(/^#cat-([a-z-]+)$/)
    if (!m || !CATEGORIES.some((c) => c.id === m[1])) return
    setActiveCat(m[1])
    const t = window.setTimeout(() => {
      scrollToEl(document.getElementById(`cat-${m[1]}`))
    }, 120)
    return () => window.clearTimeout(t)
  }, [])

  async function joinSession(raw?: string) {
    const normalized = normalizeCode(raw ?? joinCode)
    if (normalized.length !== 6) {
      setJoinError(t.home.joinErrorFormat)
      return
    }
    setJoining(true)
    setJoinError(null)
    try {
      const session = await fetchSession(normalized)
      if (!mountedRef.current) return
      setActiveSession(session)
      addRecent({
        code: session.code,
        appId: session.appId,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        title: session.title,
      })
      openApp(session.appId)
      navigate({ name: 'session', code: session.code })
    } catch (err) {
      if (!mountedRef.current) return
      setJoinError(err instanceof Error ? err.message : t.home.joinErrorFallback)
    } finally {
      if (mountedRef.current) setJoining(false)
    }
  }

  // The Search button and Enter open the real results page at /?s=<query>
  // (R13, owner directive): the dropdown handles "I already see the tool",
  // the button handles "show me everything you have for this". The results
  // page is a real address — shareable, back/forward-able, and when nothing
  // matches it ends in the request form instead of a dead end.
  function openSearchPage() {
    const q = query.trim()
    if (!q) {
      document.getElementById('tool-search')?.focus()
      return
    }
    navigate({ name: 'search', query: q })
    setQuery('')
    closeSuggestions()
  }

  // The suggestion activation shared by pointer clicks and Enter (APG).
  function activateSuggestion(app: AppDef) {
    openApp(app.id)
    setQuery('')
    closeSuggestions()
  }

  // APG combobox keyboard support: arrows move the active suggestion (with
  // wrap), Enter activates it or submits the search as before, Escape closes
  // and keeps focus in the input.
  function onSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!suggestionsOpen) {
      if (e.key === 'Escape') setFocused(false)
      else if (e.key === 'Enter') openSearchPage()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      activateSuggestion(results[activeIndex])
    } else if (e.key === 'Enter') {
      openSearchPage()
    } else if (e.key === 'Escape') {
      closeSuggestions()
    }
  }

  return (
    <div>
      {/* ------------------------------------------------------------- hero */}
      {/* No hero object. R16: the owner is explicit — "I never wanted a logo
          on the landing page (the big one like today's)". The share network
          lives where it belongs: the favicon, the app icons, the header —
          small, centred, at every size (the tile centring the owner actually
          asked for is fixed in the brand tile SVGs this batch). The hero is
          the words and the search, nothing else. */}
      <section className="relative isolate overflow-hidden border-b">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
          {/* the claim, the search, the one-click starts — the whole hero */}
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-accent/60 py-1 pl-2.5 pr-3 text-xs font-medium text-foreground">
              <span aria-hidden="true" className="sow-dot-live size-1.5 rounded-full bg-positive" />
              {t.home.heroBadge(liveCount)}
            </p>
            <h1 className="mt-4 max-w-[24ch] font-display text-[clamp(2.4rem,5.6vw,4.1rem)] font-bold leading-[1.02] tracking-[-0.02em]">
              {t.home.heroTitleBefore}{' '}
              <span className="sm:whitespace-nowrap">{t.home.heroTitleAfter}</span>
            </h1>
            <p className="mt-4 max-w-[54ch] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t.home.sublineA}
              <span className="font-semibold text-foreground">{t.home.toolsCount(liveCount)}</span>{' '}
              {t.home.sublineB}{' '}
              <span className="font-semibold text-primary">{t.home.sublineC}</span>
            </p>

            {/* the search: the hero's main object, filled button inside.
                ARIA combobox per the APG pattern: the input owns the listbox
                below (expanded/controls/activedescendant), arrows move the
                highlight, Enter activates it, Escape closes. */}
            <div
              ref={searchRef}
              className="relative mt-7 max-w-xl"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) closeSuggestions()
              }}
            >
              <Search
                className="pointer-events-none absolute left-4.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="tool-search"
                type="search"
                role="combobox"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActiveIndex(-1)
                }}
                onFocus={() => setFocused(true)}
                onKeyDown={onSearchKeyDown}
                aria-expanded={searchPanelOpen}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={
                  suggestionsOpen && activeIndex >= 0 ? optionId(activeIndex) : undefined
                }
                placeholder={t.home.searchPlaceholder}
                aria-label={t.home.searchAria}
                className="h-13 w-full rounded-full border bg-card py-3.5 pl-12 pr-32 text-base shadow-none transition-colors placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring sm:text-[15px]"
              />
              <Button
                size="lg"
                className="absolute right-1.5 top-1/2 h-10 -translate-y-1/2 gap-1.5 rounded-full px-5"
                onClick={openSearchPage}
              >
                {t.home.searchButton}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              {suggestionsOpen && (
                <ul
                  id={listId}
                  className="absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1.5 text-left shadow-sm"
                  role="listbox"
                  aria-label="Matching tools"
                >
                  {results.map((app, index) => {
                    const inner = (
                      <>
                        <AppIcon
                          name={app.icon}
                          className={cn(
                            'size-4 shrink-0',
                            app.status === 'live' ? 'text-primary' : 'text-muted-foreground',
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2 text-sm font-medium">
                            {app.name}
                            {app.status !== 'live' && (
                              <span className="text-xs font-normal text-muted-foreground">
                                planned
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {app.tagline}
                          </span>
                        </span>
                      </>
                    )
                    const itemClass =
                      'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent active:bg-muted motion-reduce:transition-none'
                    return (
                      <li
                        key={app.id}
                        id={optionId(index)}
                        role="option"
                        aria-selected={index === activeIndex}
                      >
                        {app.status === 'live' ? (
                          // A real href: the browser shows the URL on hover and
                          // offers "open in new tab" on right/middle click. A
                          // plain click stays in the SPA; modifier clicks pass
                          // through to the browser untouched.
                          <a
                            {...spaAnchorProps(`/${app.id}`, () => activateSuggestion(app))}
                            className={itemClass}
                          >
                            {inner}
                          </a>
                        ) : (
                          <button
                            onClick={() => activateSuggestion(app)}
                            className={itemClass}
                          >
                            {inner}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
              {focused && query.trim() && results.length === 0 && (
                <div role="status" className="absolute inset-x-0 top-full z-50 mt-2 rounded-xl border bg-popover p-4 text-left text-sm text-muted-foreground shadow-sm">
                  Nothing matches “{query}” yet. The catalog grows around real intentions. Try
                  “send photos”, “draw together” or “poll”.
                </div>
              )}
            </div>
            <p className="mt-2.5 text-sm text-muted-foreground">
              Try “send photos”, “compress images” or “poll the room” — or browse the shelf below.
            </p>

            {/* R17 search-SEO mesh: every chip is a real /search/<q> page —
                server-rendered, crawlable, with genuine matching tools. The
                strip seeds Google's long-tail (the owner's keyword idea) and
                doubles as one-tap shortcuts for people. */}
            <nav className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm" aria-label="Popular searches">
              <span className="text-muted-foreground">Popular:</span>
              <ul className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                {POPULAR_SEEDS().map((seed) => (
                  <li key={seed}>
                    <a
                      href={`/search/${seed}`}
                      className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-accent"
                    >
                      {seed.replace(/-/g, ' ')}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {/* one-click starts */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              {startApps.map((id, i) => (
                <Button
                  key={id}
                  variant={i === 0 ? 'default' : 'outline'}
                  className={cn('h-10 gap-2', i > 0 && 'bg-transparent')}
                  onClick={() => void quickStart(id)}
                >
                  <AppIcon name={startIcon(id)} className="size-4" aria-hidden="true" />
                  {startLabel(id)}
                </Button>
              ))}
            </div>

            {/* join row: the product's second door, compact and first-viewport */}
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <KeyRound className="size-4 text-muted-foreground" aria-hidden="true" /> {t.home.haveCode}
                </span>
                <CodeInput
                  value={joinCode}
                  onChange={(raw) => {
                    setJoinCode(raw)
                    setJoinError(null)
                  }}
                  onComplete={(raw) => void joinSession(raw)}
                  invalid={Boolean(joinError)}
                  errorId={joinError ? 'discover-join-error' : undefined}
                  disabled={joining}
                  className="max-w-full"
                />
              </div>
              {joining && (
                <p
                  role="status"
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> {t.home.checkingCode}
                </p>
              )}
              {joinError && (
                <p
                  id="discover-join-error"
                  role="alert"
                  className="flex items-start gap-2 text-xs text-destructive"
                >
                  <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {joinError}
                </p>
              )}
              <button
                onClick={() => openJoin('', true)}
                className="text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                {t.home.orScanQr}
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* ------------------------------------------------------ your tools */}
      {/* R28: the platform memory, surfaced for returning visitors — pinned
          first, then recently opened. Renders nothing on a first visit, so
          the hero's first impression is untouched. */}
      <YourToolsStrip />

      {/* -------------------------------------------------- latest update */}
      {/* R29: the newest changelog entry as a one-line row — momentum made
          visible for returning visitors, honest dates from the git log. */}
      <LatestUpdateRow />

      {/* --------------------------------------------------- the live count */}
      {/* The live stat band: every number derives from the registry — computed
          once at module scope (the registry never changes at runtime), so
          when a tool ships and the page rebuilds, the landing updates itself
          — the owner's rule that "100" was never a permanent truth, just the
          current count.
          (R15: the count-up animation is gone with GSAP — the truth renders
          immediately, no script needed.) */}
      <section className="border-b" aria-labelledby="live-stat-heading">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
          <h2
            id="live-stat-heading"
            className="max-w-[46ch] font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            {t.home.statHeading}
          </h2>
          <p className="mt-2 max-w-[64ch] text-pretty text-sm leading-relaxed text-muted-foreground">
            {t.home.statParagraph(liveCount, sessionToolCount)}
          </p>
          {/* R23: two primary numbers, then the division as child cards — the
              owner's structure. Each child card is a real link to that
              theme's page, and the row sums to the total by construction. */}
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {/* dt must precede dd in source for a valid dl; the reversed
                flex column keeps the big number visually on top. */}
            <div className="flex flex-col-reverse rounded-xl border bg-card p-5 sm:p-6">
              <dt className="mt-1.5 text-sm text-muted-foreground">
                {t.home.statDtTools}
              </dt>
              <dd className="font-display text-5xl font-bold tabular-nums tracking-[-0.02em] text-foreground">
                {liveCount}
              </dd>
            </div>
            <div className="flex flex-col-reverse rounded-xl border bg-card p-5 sm:p-6">
              <dt className="mt-1.5 text-sm text-muted-foreground">
                {t.home.statDtThemes}
              </dt>
              <dd className="font-display text-5xl font-bold tabular-nums tracking-[-0.02em] text-foreground">
                {themeCount}
              </dd>
            </div>
          </dl>
          <p className="mt-7 text-sm font-medium text-foreground">
            {t.home.statDivision(liveCount)}
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {/* `th`, not `t`: the dictionary `t` is in scope now — no shadowing. */}
            {THEME_DIVISIONS.map((th) => (
              <li key={th.id}>
                <a
                  {...spaAnchorProps(`/themes/${th.id}`, () =>
                    navigate({ name: 'category', categoryId: th.id }),
                  )}
                  className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                  aria-label={`${th.label} theme: ${th.count} live tools`}
                  title={`${th.label} — ${th.count} live tools`}
                >
                  <AppIcon
                    name={th.icon}
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{th.label}</span>
                  <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                    {th.count}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {/* Q4-D: the 240-milestone progress line — registry-derived truth
              against the plan in docs/vision-1-year.md (Pillar 1: 123 instant
              tools becomes 240 in one year). The count is computed once at
              module scope (INSTANT_LIVE_COUNT, above); the 240 is the plan,
              stated as a plan and linked to the document. A plain <p> keeps
              the semantics simple. */}
          <p className="mt-3 text-sm text-muted-foreground">
            <a
              {...spaAnchorProps('/roadmap', () => navigate({ name: 'roadmap' }))}
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {t.home.roadmapLink}
            </a>{' '}
            {t.home.roadmapRest(INSTANT_LIVE_COUNT)}
          </p>
        </div>
      </section>

      {/* (R13 trim: the old "What it looks like" screenshot wall is gone —
          the hero's own stylized mockup already shows the product, and the
          landing below this line is now the tools themselves. Shorter page,
          same honesty, nothing static in the space it freed.) */}
      <div className="px-4">
        <InstallBanner />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        {/* ------------------------------------------- the problem, answered */}
        <section className="py-10 sm:py-12" aria-labelledby="why-this-exists">
          <h2
            id="why-this-exists"
            className="max-w-[34ch] font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            The usual ways are heavier than the task.
          </h2>
          <p className="mt-3 max-w-[62ch] text-pretty leading-relaxed text-muted-foreground">
            Moving one photo, sharing one link, meeting for five minutes: each usually drags a
            cable, an upload or a sign-up behind it. ShareOnWeb strips that back to a single
            idea: open a session, hand over a code, and the work happens live between the
            browsers in the room.
          </p>
          <ul className="mt-6 grid gap-x-10 lg:grid-cols-3">
            {DETOURS.map((d) => (
              <li key={d.detour} className="border-t pt-4">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <d.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {d.detour}
                </p>
                <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                  <ArrowRight
                    className="mt-1 size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {d.fix}
                </p>
                <a
                  {...spaAnchorProps(`/${d.appId}`, () => openApp(d.appId))}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  Open {getApp(d.appId)?.name}
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------------------------------------------------- the process */}
        <section className="border-t py-10 sm:py-12" aria-labelledby="how-it-works">
          <h2
            id="how-it-works"
            className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            {t.home.headingSteps}
          </h2>
          <ol className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-3">
            {[
              {
                title: 'Open a tool',
                body: 'One click creates a temporary session. Nothing to configure.',
              },
              {
                title: 'Share the code',
                body: 'The link, the QR or the six characters bring anyone in, with no account.',
              },
              {
                title: 'End it, it is gone',
                body: 'Text, files and boards live only inside the session, then expire on their own.',
              },
            ].map((s, i) => (
              <li key={s.title} className="border-t pt-4">
                <p className="font-semibold">
                  <span className="mr-2 font-mono text-sm tabular-nums text-primary" aria-hidden="true">
                    {i + 1}
                  </span>
                  {s.title}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ------------------------------------------------------- directory */}
        <section className="relative border-t py-10 sm:py-12" aria-labelledby="the-tools">
          {/* a warm halo behind the catalog (R13): the "quiet white" wall
              under the tool boxes gets a token-tinted wash that both themes
              read as depth — the cards stay crisp on top of it. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full"
            style={{
              background:
                'radial-gradient(60% 42% at 50% 0%, color-mix(in oklch, var(--primary) 7%, transparent), transparent 75%), radial-gradient(46% 38% at 82% 58%, color-mix(in oklch, var(--positive) 6%, transparent), transparent 72%)',
            }}
          />
          <div className="flex flex-wrap items-end justify-between gap-3">
            {/* scroll-mt-20: a keyboard jump to #the-tools (footer Sections,
                the CTA button below) must land clear of the 56px sticky
                header — WCAG 2.2 2.4.11; scroll-padding-top covers it too. */}
            <h2
              id="the-tools"
              className="scroll-mt-20 font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
            >
              {t.home.headingTools}
            </h2>
            <p className="text-sm text-muted-foreground">
              {liveCount} live, free, no account anywhere.
            </p>
          </div>

          {/* category rail: filter the grid (the reference directory's chip
              row). These are toggle filters, not tabs — no tablist roles, just
              pressed-state buttons (arrow keys would fight horizontal scroll
              here; Tab works like on every chip row). */}
          <div
            role="group"
            aria-label="Tool categories"
            className="mt-5 flex gap-2 overflow-x-auto pb-1.5"
          >
            <button
              aria-pressed={activeCat === 'all'}
              onClick={() => setActiveCat('all')}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
                activeCat === 'all'
                  ? 'bg-primary font-medium text-primary-foreground'
                  : 'border bg-card text-foreground hover:bg-accent',
              )}
            >
              All tools
              <span
                className={cn(
                  'text-xs',
                  activeCat === 'all' ? 'text-primary-foreground' : 'text-muted-foreground',
                )}
              >
                {liveCount}
              </span>
            </button>
            {/* R23: the AI tab is a real category now — the registry's 'ai'
                theme, first in CATEGORIES — so it renders from the same map
                as every other theme, same prominence, honest count. */}
            {CATEGORIES.map((cat) => {
              const active = activeCat === cat.id
              const count = LIVE_APPS_BY_CATEGORY.get(cat.id)?.length ?? 0
              return (
                <button
                  key={cat.id}
                  aria-pressed={active}
                  onClick={() => setActiveCat(cat.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
                    active
                      ? 'bg-primary font-medium text-primary-foreground'
                      : 'border bg-card text-foreground hover:bg-accent',
                  )}
                >
                  <AppIcon name={cat.icon} className="size-4" aria-hidden="true" />
                  {cat.label}
                  <span
                    className={cn(
                      'text-xs',
                      active ? 'text-primary-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* mood row (crazygames-style): one curated quick-gap shelf between
              the filter rail and the catalog — the same ToolCard machinery in
              the rail's horizontal scroller, no new card component. */}
          <section aria-labelledby="got-two-minutes" className="mt-7">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 id="got-two-minutes" className="font-display text-lg font-semibold tracking-[-0.01em]">
                {t.home.headingQuick}
              </h3>
              <p className="text-sm text-muted-foreground">Quick tools for a quick gap — open, use, close.</p>
            </div>
            <ul className="mt-3.5 flex gap-2.5 overflow-x-auto pb-1.5 [&>li]:w-64 [&>li]:shrink-0">
              {MOOD_ROW_APPS.map((app) => (
                <ToolCard key={app.id} app={app} openApp={openApp} />
              ))}
            </ul>
          </section>

          {/* the grid: every tool a card — icon tile, name, tagline, open.
              In "all", the cards group under their category headers (each
              group keeps its /#cat-<id> deep-link target); a filtered tab
              shows just that category's cards. */}
          <div id="tools-grid" className="mt-6 space-y-9">
            {CATEGORIES.filter((cat) => activeCat === 'all' || activeCat === cat.id).map((cat) => {
              const apps = APPS_BY_CATEGORY.get(cat.id) ?? []
              return (
                <div
                  key={cat.id}
                  id={`cat-${cat.id}`}
                  className="scroll-mt-24"
                >
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.01em]">
                      <AppIcon name={cat.icon} className="size-4.5 text-primary" aria-hidden="true" />
                      {cat.label}
                    </h3>
                    <p className="text-sm text-muted-foreground">{cat.purpose}</p>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {LIVE_APPS_BY_CATEGORY.get(cat.id)?.length ?? 0} of {apps.length} live
                    </span>
                  </div>
                  <ul className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {apps.map((app) => (
                      <ToolCard key={app.id} app={app} openApp={openApp} />
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>

        {/* ---------------------------------------------------------- trust */}
        <section className="border-t py-10 sm:py-12" aria-labelledby="privacy-strip">
          <h2
            id="privacy-strip"
            className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            {t.home.headingPrivacy}
          </h2>
          <p className="mt-3 max-w-[62ch] text-pretty leading-relaxed text-muted-foreground">
            No sign-up, no profile, no tracking pixels. A session exists when you open it, and
            everything inside it (text, files, boards, chats) is discarded when the session ends
            or expires. Temporary by construction.
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-muted-foreground">
            {[
              'No accounts anywhere',
              'Nothing stored after a session',
              'Files never touch a cloud server',
              'Free, with no plans to pick',
            ].map((fact) => (
              <li key={fact} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-primary/70" />
                {fact}
              </li>
            ))}
          </ul>
        </section>

        {/* ------------------------------------------------------------ FAQ */}
        <section className="border-t py-10 sm:py-12" aria-labelledby="faq">
          <h2
            id="faq"
            className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            {t.home.headingFaq}
          </h2>
          <ul className="mt-4 max-w-3xl">
            {HOME_FAQS.map((f) => (
              <li key={f.q} className="border-t border-border py-4">
                <h3 className="text-sm font-semibold">{f.q}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* ------------------------------------------------------- last CTA */}
        <section className="border-t py-10 sm:py-12" aria-label="Start now">
          <div className="rounded-xl border bg-card p-6 sm:p-8">
            <h2 className="max-w-[30ch] font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl">
              {t.home.headingStart}
            </h2>
            <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-muted-foreground">
              One click opens a working session and its code. Anyone you hand it to joins from
              their browser, with no account and no install.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {startApps.map((id, i) => (
                <Button
                  key={id}
                  variant={i === 0 ? 'default' : 'outline'}
                  className={cn('h-11 gap-2', i > 0 && 'bg-transparent')}
                  onClick={() => void quickStart(id)}
                >
                  <AppIcon name={startIcon(id)} className="size-4.5" aria-hidden="true" />
                  {startLabel(id)}
                </Button>
              ))}
              <Button
                variant="outline"
                className="h-11 bg-transparent"
                onClick={() => scrollToEl(document.getElementById('the-tools'))}
              >
                {t.home.browseAll(liveCount)}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

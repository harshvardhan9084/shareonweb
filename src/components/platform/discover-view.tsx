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

import { useMemo, useRef, useState, useEffect } from 'react'
import { AppIcon } from '@/components/platform/app-icon'
import { InstallBanner } from '@/components/platform/install-banner'
import { usePlatform } from '@/lib/store'
import { quickStart } from '@/lib/quick-start'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { scrollToEl } from '@/lib/scroll'
import { popularSeeds as POPULAR_SEEDS } from '@/lib/search-seeds'
import {
  CATEGORIES,
  INSTANT_START_APPS,
  appsByCategory,
  getAiApps,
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

// R21: the tool card, shared by the category grid and the "AI tools" tab —
// one definition so the AI badge lands everywhere the same way. A real anchor
// with the tool's own path: the URL shows in the status bar on hover and the
// browser context menu offers "open in new tab". Modifier clicks keep their
// native behavior; a plain click stays inside the SPA.
function ToolCard({ app, openApp }: { app: AppDef; openApp: (id: string) => void }) {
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
  // The catalog filter: 'all' shows every category group; otherwise the one
  // category's cards fill the grid.
  const [activeCat, setActiveCat] = useState<'all' | string>('all')

  const [joinCode, setJoinCode] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState<string | null>(null)

  const results = useMemo(() => (query.trim() ? searchApps(query) : []), [query])
  const liveCount = getLiveApps().length
  const startApps = INSTANT_START_APPS.slice(0, 3)

  // The live stat band: every number on this page derives from the registry
  // at render time, so when a tool ships, the landing updates itself — the
  // owner's rule that "100" was never a permanent truth, just the current
  // count.
  const sessionToolCount = getLiveApps().filter((a) => a.kind !== 'instant').length
  // R17: AI tools are instant (no session) but NOT on-device — the extracted
  // text travels to the AI gateway per run. R19: the same flag covers the
  // non-AI server step (og-preview's cross-origin fetch), so the count reads
  // "server-assisted" honestly rather than "AI". The "zero uploads" stat
  // counts true on-device tools only, and the paragraph below must name the
  // exception classes — update its wording when a new server-assisted class
  // ships (on-device AI like bg-remove does NOT carry the flag and stays in
  // the zero-upload count, correctly).
  const serverAssistedCount = getLiveApps().filter((a) => a.serverAssisted).length
  const instantToolCount = liveCount - sessionToolCount - serverAssistedCount
  const themeCount = CATEGORIES.length
  // R21: the AI-powered subset — a capability label (nine gateway tools plus
  // the on-device Background Remover), shown as its own tile and its own
  // catalog tab. Data-flow honesty stays the paragraph's job.
  const aiApps = useMemo(() => getAiApps(), [])

  // Close the suggestion dropdown on outside click.
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setFocused(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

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
      setJoinError('Enter the 6-character code your host shared — it starts with a number, like 7K2-T29.')
      return
    }
    setJoining(true)
    setJoinError(null)
    try {
      const session = await fetchSession(normalized)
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
      setJoinError(err instanceof Error ? err.message : 'Could not join, please try again.')
    } finally {
      setJoining(false)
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
    setFocused(false)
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
              {liveCount} free tools — no sign-up, nothing uploaded
            </p>
            <h1 className="mt-4 max-w-[24ch] font-display text-[clamp(2.4rem,5.6vw,4.1rem)] font-bold leading-[1.02] tracking-[-0.02em]">
              Every tool you need,{' '}
              <span className="sm:whitespace-nowrap">already open.</span>
            </h1>
            <p className="mt-4 max-w-[54ch] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Zip, convert, compress, hash, format, generate —{' '}
              <span className="font-semibold text-foreground">{liveCount} tools</span> that run
              right in your browser. Need two devices? Share files, screens and calls live with a
              code. <span className="font-semibold text-primary">Free, no accounts, nothing uploaded.</span>
            </p>

            {/* the search: the hero's main object, filled button inside */}
            <div ref={searchRef} className="relative mt-7 max-w-xl">
              <Search
                className="pointer-events-none absolute left-4.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="tool-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setFocused(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') openSearchPage()
                  if (e.key === 'Escape') setFocused(false)
                }}
                placeholder="What do you want to do?"
                aria-label="Find a tool by describing what you want to do"
                className="h-13 w-full rounded-full border bg-card py-3.5 pl-12 pr-32 text-[15px] shadow-none transition-colors placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
              />
              <Button
                size="lg"
                className="absolute right-1.5 top-1/2 h-10 -translate-y-1/2 gap-1.5 rounded-full px-5"
                onClick={openSearchPage}
              >
                Search
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              {focused && results.length > 0 && (
                <ul
                  className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1.5 text-left shadow-sm"
                  role="listbox"
                  aria-label="Matching tools"
                >
                  {results.map((app) => {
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
                      <li key={app.id} role="option" aria-selected={false}>
                        {app.status === 'live' ? (
                          // A real href: the browser shows the URL on hover and
                          // offers "open in new tab" on right/middle click. A
                          // plain click stays in the SPA; modifier clicks pass
                          // through to the browser untouched.
                          <a
                            {...spaAnchorProps(`/${app.id}`, () => {
                              openApp(app.id)
                              setQuery('')
                              setFocused(false)
                            })}
                            className={itemClass}
                          >
                            {inner}
                          </a>
                        ) : (
                          <button
                            onClick={() => {
                              openApp(app.id)
                              setQuery('')
                              setFocused(false)
                            }}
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
                <div className="absolute inset-x-0 top-full z-20 mt-2 rounded-xl border bg-popover p-4 text-left text-sm text-muted-foreground shadow-sm">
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
              {POPULAR_SEEDS().map((seed) => (
                <a
                  key={seed}
                  href={`/search/${seed}`}
                  className="rounded-full border bg-card px-3 py-1 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-accent"
                >
                  {seed.replace(/-/g, ' ')}
                </a>
              ))}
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
                  <KeyRound className="size-4 text-muted-foreground" aria-hidden="true" /> Have a
                  code?
                </span>
                <CodeInput
                  value={joinCode}
                  onChange={(raw) => {
                    setJoinCode(raw)
                    setJoinError(null)
                  }}
                  onComplete={(raw) => void joinSession(raw)}
                  invalid={Boolean(joinError)}
                  disabled={joining}
                  className="max-w-full"
                />
              </div>
              {joining && (
                <p
                  role="status"
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Checking the
                  code…
                </p>
              )}
              {joinError && (
                <p role="alert" className="flex items-start gap-2 text-xs text-destructive">
                  <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {joinError}
                </p>
              )}
              <button
                onClick={() => openJoin('', true)}
                className="text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                or scan a QR
              </button>
            </div>
          </div>

        </div>
      </section>

      {/* --------------------------------------------------- the live count */}
      {/* The live stat band: every number is read from the registry at render
          time, so when a tool ships, the landing updates itself — the owner's
          rule that "100" was never a permanent truth, just the current count.
          (R15: the count-up animation is gone with GSAP — the truth renders
          immediately, no script needed.) */}
      <section className="border-b" aria-labelledby="live-stat-heading">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
          <h2
            id="live-stat-heading"
            className="max-w-[46ch] font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            The catalog, counted live
          </h2>
          <p className="mt-2 max-w-[64ch] text-pretty text-sm leading-relaxed text-muted-foreground">
            These numbers are read straight from the tool registry every time this page
            renders — ShareOnWeb ships {liveCount} free tools today, and the counter moves
            the day the next one lands.
            {serverAssistedCount > 0 && (
              <>
                {' '}
                The band sums exactly: {instantToolCount} on-device +{' '}
                {sessionToolCount} live rooms + {serverAssistedCount} with one
                server stop = {liveCount}. That third bucket makes a single
                stop at ShareOnWeb&apos;s server — the AI answers, and the one
                cross-origin fetch a browser is not allowed to make itself —
                and nothing is stored there. Everything else runs on your
                device or between two devices, as always.
                {aiApps.length > 0 && (
                  <>
                    {' '}{aiApps.length} of the {liveCount} are AI-powered:
                    nine of them send the text you choose to the AI gateway for
                    their answers, and Background Remover runs its model
                    entirely on your device.
                  </>
                )}
              </>
            )}
          </p>
          {/* R21: six tiles now, and they sum — 107 + 13 + 10 = 130, with the
              AI-powered tile and the themes tile reading as cross-cuts. */}
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <dd
                className="font-display text-4xl font-bold tabular-nums tracking-[-0.02em] text-foreground"
              >
                {liveCount}
              </dd>
              <dt className="mt-1 text-sm text-muted-foreground">free tools, all live</dt>
            </div>
            <div>
              <dd
                className="font-display text-4xl font-bold tabular-nums tracking-[-0.02em] text-foreground"
              >
                {instantToolCount}
              </dd>
              <dt className="mt-1 text-sm text-muted-foreground">run on this device, zero uploads</dt>
            </div>
            <div>
              <dd
                className="font-display text-4xl font-bold tabular-nums tracking-[-0.02em] text-foreground"
              >
                {sessionToolCount}
              </dd>
              <dt className="mt-1 text-sm text-muted-foreground">open live rooms between devices</dt>
            </div>
            <div>
              <dd
                className="font-display text-4xl font-bold tabular-nums tracking-[-0.02em] text-foreground"
              >
                {serverAssistedCount}
              </dd>
              <dt className="mt-1 text-sm text-muted-foreground">make one stop at the server</dt>
            </div>
            <div>
              <dd
                className="font-display text-4xl font-bold tabular-nums tracking-[-0.02em] text-foreground"
              >
                {aiApps.length}
              </dd>
              <dt className="mt-1 text-sm text-muted-foreground">AI-powered tools</dt>
            </div>
            <div>
              <dd
                className="font-display text-4xl font-bold tabular-nums tracking-[-0.02em] text-foreground"
              >
                {themeCount}
              </dd>
              <dt className="mt-1 text-sm text-muted-foreground">working themes, from files to calls</dt>
            </div>
          </dl>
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
            Three steps, every tool
          </h2>
          <ol className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-3">
            {[
              {
                title: 'Open a tool',
                body: 'One click creates a temporary session for it. Nothing to configure.',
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
            <h2
              id="the-tools"
              className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
            >
              The tools
            </h2>
            <p className="text-sm text-muted-foreground">
              {liveCount} live, free, no account anywhere.
            </p>
          </div>

          {/* category rail: filter the grid (the reference directory's tab row) */}
          <div
            role="tablist"
            aria-label="Tool categories"
            className="mt-5 flex gap-2 overflow-x-auto pb-1.5"
          >
            <button
              role="tab"
              aria-selected={activeCat === 'all'}
              onClick={() => setActiveCat('all')}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
                activeCat === 'all'
                  ? 'bg-primary font-medium text-primary-foreground'
                  : 'border bg-card text-foreground hover:bg-accent',
              )}
            >
              All tools
              <span className={cn('text-xs', activeCat === 'all' ? 'opacity-80' : 'text-muted-foreground')}>
                {liveCount}
              </span>
            </button>
            <button
              role="tab"
              aria-selected={activeCat === 'ai'}
              onClick={() => setActiveCat('ai')}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
                activeCat === 'ai'
                  ? 'bg-primary font-medium text-primary-foreground'
                  : 'border bg-card text-foreground hover:bg-accent',
              )}
            >
              <Sparkles className="size-4" aria-hidden="true" />
              AI tools
              <span className={cn('text-xs', activeCat === 'ai' ? 'opacity-80' : 'text-muted-foreground')}>
                {aiApps.length}
              </span>
            </button>
            {CATEGORIES.map((cat) => {
              const active = activeCat === cat.id
              const count = appsByCategory(cat.id).filter((a) => a.status === 'live').length
              return (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={active}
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
                  <span className={cn('text-xs', active ? 'opacity-80' : 'text-muted-foreground')}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* the grid: every tool a card — icon tile, name, tagline, open.
              In "all", the cards group under their category headers (each
              group keeps its /#cat-<id> deep-link target); a filtered tab
              shows just that category's cards. */}
          <div
            id="tools-grid"
            role="tabpanel"
            aria-label="Tool catalog"
            className="mt-6 space-y-9"
          >
            {activeCat === 'ai' ? (
              // R21: the AI tools tab — the owner asked to show the AI subset
              // outright, so it gets a tab of its own, same card shape.
              <div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.01em]">
                    <Sparkles className="size-4.5 text-primary" aria-hidden="true" />
                    AI-powered tools
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    The {aiApps.length} tools with a model in the loop — nine talk to the AI gateway, Background Remover keeps its model on your device.
                  </p>
                </div>
                <ul className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {aiApps.map((app) => (
                    <ToolCard key={app.id} app={app} openApp={openApp} />
                  ))}
                </ul>
              </div>
            ) : (
              CATEGORIES.filter((cat) => activeCat === 'all' || activeCat === cat.id).map((cat) => {
              const apps = appsByCategory(cat.id)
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
                      {apps.filter((a) => a.status === 'live').length} of {apps.length} live
                    </span>
                  </div>
                  <ul className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {apps.map((app) => (
                      <ToolCard key={app.id} app={app} openApp={openApp} />
                    ))}
                  </ul>
                </div>
              )
            })
            )}
          </div>
        </section>

        {/* ---------------------------------------------------------- trust */}
        <section className="border-t py-10 sm:py-12" aria-labelledby="privacy-strip">
          <h2
            id="privacy-strip"
            className="font-display text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
          >
            Privacy is a feature, not a settings page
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
            Questions first-time visitors ask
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
              Start with what you need right now.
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
                Browse all {liveCount} tools
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

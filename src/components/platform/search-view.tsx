'use client'

// The search results page — /?s=<query> (R13, owner directive: "the '?s='
// page to open if user clicks 'search' button in actual instead of selecting
// one tool from quick results"). The hero's quick dropdown answers the happy
// path; this page is the real results destination: every matching tool, every
// matching theme, every matching read, and — when nothing matches — the
// request form, because "not found" on this site means "tell me, I build it".
//
// One subtlety carried over from the R13 code rule: session codes START with
// a number. So a digit-first code-shaped query shows a join banner first —
// someone pasting a code into the search box should never see "no results".

import { useMemo, useState } from 'react'
import { AppIcon } from '@/components/platform/app-icon'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView, usePlatform } from '@/lib/store'
import { APPS, CATEGORIES, getCategory, type AppDef } from '@/lib/registry'
import { POSTS } from '@/lib/blog'
import { looksLikeSessionCode, formatCode } from '@/lib/code'
import { fetchSession } from '@/lib/api'
import { SITE_NAME } from '@/lib/site'
import { cn, humanError } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import {
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  Clock,
  KeyRound,
  Loader2,
  Search as SearchIcon,
  Server,
  Users,
  Zap,
} from 'lucide-react'

/* ------------------------------------------------------------------ */
/* The search itself — one scorer over tools, themes and reads.        */
/* ------------------------------------------------------------------ */

interface ToolHit {
  app: AppDef
  score: number
}

function scoreTools(query: string): ToolHit[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const words = q.split(/\s+/)
  const hits: ToolHit[] = []
  for (const app of APPS) {
    const variantText = (app.variants ?? [])
      .map((v) => `${v.name} ${v.tagline} ${v.features.join(' ')}`)
      .join(' ')
      .toLowerCase()
    const cat = getCategory(app.category).label.toLowerCase()
    const name = app.name.toLowerCase()
    const tagline = app.tagline.toLowerCase()
    const desc = app.description.toLowerCase()
    const intents = app.intents.join(' ').toLowerCase()
    let score = 0
    if (name.startsWith(q)) score += 10
    if (name.includes(q)) score += 7
    if (intents.includes(q)) score += 5
    if (tagline.includes(q)) score += 3
    if (variantText.includes(q)) score += 3
    if (desc.includes(q)) score += 2
    if (cat.includes(q)) score += 2
    for (const w of words) {
      if (w.length < 3) continue
      if (name.includes(w)) score += 3
      if (intents.includes(w)) score += 2
      if (tagline.includes(w)) score += 1
      if (variantText.includes(w)) score += 1
    }
    if (score > 0) hits.push({ app, score })
  }
  return hits
    .sort((a, b) => b.score - a.score || (a.app.status === 'live' ? -1 : 1))
}

function scoreThemes(query: string): typeof CATEGORIES {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const words = q.split(/\s+/)
  return CATEGORIES.filter((c) => {
    const hay = `${c.label} ${c.purpose} ${c.intro ?? ''}`.toLowerCase()
    return hay.includes(q) || words.some((w) => w.length > 2 && hay.includes(w))
  })
}

function scorePosts(query: string): typeof POSTS {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const words = q.split(/\s+/)
  return POSTS.filter((p) => {
    const hay = `${p.title} ${p.description} ${p.intro}`.toLowerCase()
    return hay.includes(q) || words.some((w) => w.length > 2 && hay.includes(w))
  })
}

/* ------------------------------------------------------------------ */
/* The card: same shape as the catalog, so results feel native.        */
/* ------------------------------------------------------------------ */

function ToolHitCard({ app }: { app: AppDef }) {
  const navigate = usePlatform((s) => s.navigate)
  const live = app.status === 'live'
  const isSession = app.kind !== 'instant'
  // R19 honesty: a server-assisted instant tool (AI tools, og-preview) is not
  // on-device — the badge says so instead of the old blanket claim.
  const isServerAssisted = Boolean(app.serverAssisted)
  return (
    <a
      {...spaAnchorProps(`/${app.id}`, () => navigate({ name: 'app', appId: app.id }))}
      className={cn(
        'group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none',
        live && 'hover:bg-accent/50',
      )}
      aria-label={`${app.name}: ${app.tagline}${live ? '' : ' (planned)'}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <AppIcon
            name={app.icon}
            className={cn('size-4.5', live ? 'text-primary' : 'text-muted-foreground')}
            aria-hidden="true"
          />
        </span>
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold">{app.name}</span>
          <span
            className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
            title={
              isSession
                ? 'Live session between devices'
                : isServerAssisted
                  ? 'One step runs on the server — the tool page says what is sent'
                  : 'Runs on this device'
            }
          >
            {live ? (
              isSession ? (
                <>
                  <Users className="size-3" aria-hidden="true" /> live
                </>
              ) : isServerAssisted ? (
                <>
                  <Server className="size-3" aria-hidden="true" /> server-assisted
                </>
              ) : (
                <>
                  <Zap className="size-3" aria-hidden="true" /> on-device
                </>
              )
            ) : (
              'planned'
            )}
          </span>
        </span>
      </div>
      <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
        {app.tagline}
      </span>
      <span className="mt-auto flex items-center gap-1.5 pt-3 text-xs font-medium text-muted-foreground">
        {getCategory(app.category).label}
        {live && (
          <span className="ml-auto flex items-center gap-1 font-medium text-primary">
            Open
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" aria-hidden="true" />
          </span>
        )}
      </span>
    </a>
  )
}

/* ------------------------------------------------------------------ */
/* The page.                                                          */
/* ------------------------------------------------------------------ */

export function SearchView({ query }: { query: string }) {
  const navigate = usePlatform((s) => s.navigate)
  const setActiveSession = usePlatform((s) => s.setActiveSession)
  const addRecent = usePlatform((s) => s.addRecent)
  const [draft, setDraft] = useState(query)
  const [joining, setJoining] = useState(false)

  const trimmed = query.trim()
  const tools = useMemo(() => scoreTools(trimmed), [trimmed])
  const themes = useMemo(() => scoreThemes(trimmed), [trimmed])
  const posts = useMemo(() => scorePosts(trimmed), [trimmed])
  const liveTools = tools.filter((t) => t.app.status === 'live')
  const plannedTools = tools.filter((t) => t.app.status !== 'live')
  const total = liveTools.length + themes.length + posts.length
  const codeHit = looksLikeSessionCode(trimmed) ? formatCode(trimmed) : null

  const submit = (raw: string) => {
    const q = raw.trim()
    if (!q) return
    navigate({ name: 'search', query: q })
  }

  const joinByCode = async () => {
    setJoining(true)
    try {
      const session = await fetchSession(trimmed)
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
      toast.error(humanError(err, 'That code is not live right now.'))
    } finally {
      setJoining(false)
    }
  }

  return (
    <article className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
        Search · {SITE_NAME}
      </p>
      <h1 className="mt-2 font-display text-[clamp(1.9rem,4vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em]">
        {trimmed ? (
          <>
            Results for <span className="text-primary">“{trimmed}”</span>
          </>
        ) : (
          'Search the tools'
        )}
      </h1>

      {/* Screen-reader announcement for every query: the per-section counts
          below update silently, so a live region sums the page here. */}
      <p aria-live="polite" className="sr-only">
        {trimmed
          ? `${total} result${total === 1 ? '' : 's'}: ${liveTools.length} tool${liveTools.length === 1 ? '' : 's'}, ${themes.length} theme${themes.length === 1 ? '' : 's'}, ${posts.length} read${posts.length === 1 ? '' : 's'}`
          : ''}
      </p>

      {/* refine bar — the same address, a new query */}
      <form
        className="relative mt-5 max-w-xl"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          submit(draft)
        }}
      >
        <SearchIcon
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Describe what you want to do…"
          aria-label="Search the catalog"
          className="h-12 w-full rounded-full border bg-card pl-12 pr-28 text-[15px] focus-visible:outline-2 focus-visible:outline-ring"
        />
        <Button
          size="lg"
          className="absolute right-1.5 top-1/2 h-9 -translate-y-1/2 rounded-full px-5"
          type="submit"
        >
          Search
        </Button>
      </form>

      {/* a code-shaped query gets the join door first */}
      {codeHit && (
        <section
          className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border border-primary/40 bg-primary/5 p-4"
          aria-label="Join a session"
        >
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
            <KeyRound className="size-5 text-primary" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              That looks like a session code — <span className="font-mono">{codeHit}</span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Codes start with a number. If someone shared this with you, join straight in.
            </p>
          </div>
          <Button onClick={() => void joinByCode()} disabled={joining}>
            {joining ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <KeyRound className="size-4" aria-hidden="true" />
            )}
            Join {codeHit}
          </Button>
        </section>
      )}

      {trimmed && total === 0 && !codeHit && (
        <section className="mt-8 rounded-xl border border-dashed bg-muted/30 p-6" aria-label="No results">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CircleAlert className="size-4 text-muted-foreground" aria-hidden="true" />
            Nothing matches “{trimmed}” yet.
          </p>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
            The catalog grows around real intentions — and this one just landed on my desk.
            Describe the job in a line and I will build the tool into the right theme, free.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button onClick={() => navigate({ name: 'feature-request' })}>
              Request “{trimmed.slice(0, 40)}” as a tool
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button variant="outline" className="bg-transparent" onClick={() => navigate({ name: 'home' })}>
              Browse all tools
            </Button>
          </div>
        </section>
      )}

      {liveTools.length > 0 && (
        <section className="mt-9" aria-labelledby="search-tools">
          <h2 id="search-tools" className="font-display text-lg font-semibold tracking-[-0.01em]">
            Tools{' '}
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              {liveTools.length} {liveTools.length === 1 ? 'match' : 'matches'}
            </span>
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {liveTools.slice(0, 12).map((t) => (
              <ToolHitCard key={t.app.id} app={t.app} />
            ))}
          </div>
        </section>
      )}

      {plannedTools.length > 0 && liveTools.length < 6 && (
        <section className="mt-8" aria-labelledby="search-planned">
          <h2 id="search-planned" className="text-sm font-semibold text-muted-foreground">
            On the way
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {plannedTools.slice(0, 3).map((t) => (
              <ToolHitCard key={t.app.id} app={t.app} />
            ))}
          </div>
        </section>
      )}

      {themes.length > 0 && (
        <section className="mt-9" aria-labelledby="search-themes">
          <h2 id="search-themes" className="font-display text-lg font-semibold tracking-[-0.01em]">
            Themes{' '}
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              {themes.length} {themes.length === 1 ? 'match' : 'matches'}
            </span>
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {themes.slice(0, 6).map((c) => {
              const n = APPS.filter((a) => a.category === c.id && a.status === 'live').length
              return (
                <li key={c.id}>
                  <a
                    {...spaAnchorProps(`/themes/${c.id}`, () =>
                      navigate({ name: 'category', categoryId: c.id }),
                    )}
                    className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <AppIcon name={c.icon} className="size-4.5 text-primary" aria-hidden="true" />
                      </span>
                      <span className="truncate text-sm font-semibold">{c.label}</span>
                      <span className="ml-auto text-[10px] font-medium text-muted-foreground">
                        {n} tools
                      </span>
                    </span>
                    <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
                      {c.purpose}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {posts.length > 0 && (
        <section className="mt-9" aria-labelledby="search-reads">
          <h2 id="search-reads" className="font-display text-lg font-semibold tracking-[-0.01em]">
            Reads{' '}
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              {posts.length} {posts.length === 1 ? 'match' : 'matches'}
            </span>
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {posts.slice(0, 6).map((p) => (
              <li key={p.slug}>
                <a
                  {...spaAnchorProps(`/blog/${p.slug}`, () =>
                    navigate({ name: 'post', slug: p.slug }),
                  )}
                  className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Clock className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{p.title}</span>
                  </span>
                  <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
                    {p.description}
                  </span>
                  <span className="mt-auto pt-3 text-xs font-medium text-primary">
                    {p.readingMinutes} min read
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {trimmed && total > 0 && (
        <p className="mt-8 text-xs text-muted-foreground">
          Not what you needed? Any result can be requested, too —{' '}
          <a
            {...spaAnchorProps('/feature-request', () => navigate({ name: 'feature-request' }))}
            className="font-medium text-foreground underline decoration-primary/50 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
          >
            tell me the job
          </a>{' '}
          and I will build the missing tool.
        </p>
      )}
    </article>
  )
}

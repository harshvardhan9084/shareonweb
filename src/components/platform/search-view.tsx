'use client'

// The search results page — /?s=<query> (R13, owner directive: "the '?s='
// page to open if user clicks 'search' button in actual instead of selecting
// one tool from quick results"). The hero's quick dropdown answers the happy
// path; this page is the real results destination: every matching tool, every
// matching category, every matching read, and — when nothing matches — the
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
import { rankApps, correctionsFor } from '@/lib/search-engine'
import { POSTS } from '@/lib/blog'
import { looksLikeSessionCode, formatCode } from '@/lib/code'
import { fetchSession } from '@/lib/api'
import { cn, humanError } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import {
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
/* The search itself — one engine over tools, categories and reads.    */
/* ------------------------------------------------------------------ */

// Tool ranking is the TF-IDF cosine engine (R29): query tokens expand through
// synonyms, documents are field-boosted vectors, scores are cosine similarity
// plus exact-name bonuses — not substring counting. The same engine backs the
// static /search/<q> pages, so the two surfaces cannot disagree.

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
/* Matched-substring emphasis — parity with the hero combobox.         */
/* ------------------------------------------------------------------ */

// Visual audit (search panel): the combobox rows (discover-view) emphasize
// the part of the label that matched; the full results page shows the same
// results, so it gets the same treatment. The engine scores tokens
// (TF-IDF), so the visual range is computed here — the trimmed query inside
// the text, plain text when nothing matches. Plain-string slices rendered
// as React nodes: escape-safe by construction (no HTML is parsed).
function Marked({ text, query }: { text: string; query: string }) {
  const needle = query.trim().toLowerCase()
  const at = needle ? text.toLowerCase().indexOf(needle) : -1
  if (at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-semibold text-foreground">
        {text.slice(at, at + needle.length)}
      </mark>
      {text.slice(at + needle.length)}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* The card: same shape as the catalog, so results feel native.        */
/* ------------------------------------------------------------------ */

function ToolHitCard({ app, query }: { app: AppDef; query: string }) {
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
        {/* Title at 16px, truncating inside a min-w-0 row so long names never
            push the badge out; badge 11px and shrink-0 (audit #13). */}
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span className="truncate text-base font-semibold">
            <Marked text={app.name} query={query} />
          </span>
          <span
            className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
            title={
              isSession
                ? 'Live session between devices'
                : isServerAssisted
                  ? 'One step runs on the server. The tool page says what is sent'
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
      <span className="mt-2 block text-[13px] leading-relaxed text-muted-foreground">
        <Marked text={app.tagline} query={query} />
      </span>
      {/* The whole card is the link; this row is the visible "open" affordance
          and carries a 44px tap height so the bottom edge stays a target
          (audit #13). */}
      <span className="mt-auto flex min-h-[44px] items-center gap-1.5 pt-3 text-xs font-medium text-muted-foreground">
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
/* Seed queries — the homepage zero-state's example jobs.              */
/* ------------------------------------------------------------------ */

// One shared row, offered by BOTH the no-query hint and the weak-match
// banner, so every "empty" state on this page makes the same honest next
// move: run a search the catalog actually serves. Exactly one next step per
// state — never a competing CTA pair.
const SEED_QUERIES = ['compress images', 'send photos', 'poll the room']

/* ------------------------------------------------------------------ */
/* Weak-match threshold (audit #14).                                   */
/* ------------------------------------------------------------------ */

// Weak-match honesty: the TF-IDF engine returns EVERY tool with
// a non-zero cosine, so a stray shared word can fill the whole 24-hit cap.
// Threshold picked from a probe of the live index (bun script over rankApps):
// genuine intent queries start at ≈0.21 top cosine ("compress images" 0.227,
// "photo editor" 0.215, "crop my photo" 0.471) while filler-word queries top
// out at ≈0.19 ("what" 0.164, "your" 0.157, "cat" 0.180, "pizza" 0.029).
// 0.20 sits in that observed gap — below it the page labels the results as
// nearest-neighbors instead of dressing the count up as exact matches.
const WEAK_MATCH_TOP_SCORE = 0.2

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
  const tools = useMemo(() => rankApps(trimmed, 24), [trimmed])
  const themes = useMemo(() => scoreThemes(trimmed), [trimmed])
  const posts = useMemo(() => scorePosts(trimmed), [trimmed])
  // The engine's fuzzy assist: what the query was actually read as, so the
  // page can name the correction instead of silently searching something the
  // visitor never typed. A code-shaped query never gets corrected.
  const corrections = useMemo(() => correctionsFor(trimmed), [trimmed])
  const correctedQuery = useMemo(() => {
    let out = trimmed
    for (const c of corrections) {
      out = out.replace(new RegExp(`\\b${c.from}\\b`, 'i'), c.to)
    }
    return out
  }, [trimmed, corrections])
  const correctionSentence =
    corrections.length === 1
      ? `I read “${corrections[0].from}” as “${corrections[0].to}”`
      : corrections.length === 2
        ? `I read “${corrections[0].from}” as “${corrections[0].to}” and “${corrections[1].from}” as “${corrections[1].to}”`
        : corrections.map((c) => `“${c.from}” → “${c.to}”`).join(', ')
  const liveTools = tools.filter((t) => t.app.status === 'live')
  const plannedTools = tools.filter((t) => t.app.status !== 'live')
  const total = liveTools.length + themes.length + posts.length
  const codeHit = looksLikeSessionCode(trimmed) ? formatCode(trimmed) : null
  // Weak match (audit #14): results exist but the top TF-IDF cosine is below
  // the honest-match bar — or no tool scored at all while substring scorers
  // still caught categories/reads (stopword-ish queries). Labeled, not faked.
  const topScore = tools[0]?.score ?? 0
  // When the fuzzy layer corrected a spelling, the top cosine sits lower by
  // construction (the corrected word enters at half weight), and the banner
  // above already manages that expectation. Two contradictory banners are
  // worse than one.
  const weakMatch = trimmed !== '' && total > 0 && topScore < WEAK_MATCH_TOP_SCORE && corrections.length === 0
  // The section counts stop claiming "matches" when the page itself says
  // these are nearest-neighbors, not matches.
  const countLabel = (n: number) =>
    weakMatch ? `${n} nearest` : `${n} ${n === 1 ? 'match' : 'matches'}`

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
          ? weakMatch
            ? `No close match for the query, showing ${total} nearest results instead`
            : `${total} result${total === 1 ? '' : 's'}: ${liveTools.length} tool${liveTools.length === 1 ? '' : 's'}, ${themes.length} ${themes.length === 1 ? 'category' : 'categories'}, ${posts.length} read${posts.length === 1 ? '' : 's'}`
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

      {/* No query yet: the empty state says first-person what shows up here
          and offers exactly one next step — a try-row of the same seed jobs
          the weak-match banner offers. Results are computed locally, so the
          chips replace nothing: they sit beside the waiting field. */}
      {!trimmed && (
        <div className="mt-5 max-w-xl">
          <p className="text-sm text-muted-foreground">
            Results show up here as I match my catalog. Try one of these:
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SEED_QUERIES.map((seed) => (
              <button
                key={seed}
                type="button"
                onClick={() => submit(seed)}
                className="inline-flex min-h-[36px] items-center rounded-full border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
              >
                {seed}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* The spelling correction, named: the engine searched the corrected
          word at half weight, and the page says so instead of quietly
          deciding what the visitor meant. One direct action: rerun the whole
          query with only corrected spelling. */}
      {corrections.length > 0 && !codeHit && (
        <section
          className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3"
          aria-label="Spelling correction"
        >
          <p className="min-w-0 flex-1 text-sm text-foreground">
            {correctionSentence}, the closest spelling in my catalog. Results
            below include both readings.
          </p>
          {correctedQuery !== trimmed && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 bg-transparent"
              onClick={() => submit(correctedQuery)}
            >
              Search “{correctedQuery}”
            </Button>
          )}
        </section>
      )}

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
              That looks like a session code: <span className="font-mono">{codeHit}</span>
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

      {/* True zero match: first-person, two doors. Owner ruling: "Request a
          tool" belongs here — a miss is exactly the moment to tell me the
          job. Browse stays as the quieter escape hatch for people who just
          want to keep moving. */}
      {trimmed && total === 0 && !codeHit && (
        <section className="mt-8 rounded-xl border border-dashed bg-muted/30 p-6" aria-label="No results">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CircleAlert className="size-4 text-muted-foreground" aria-hidden="true" />
            Nothing in my catalog matches “{trimmed}”.
          </p>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
            The catalog grows around real intentions, and this one just landed
            on my desk. If I build a tool for it, it shows up here. Until
            then, everything already on the shelf is a tap away.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className="h-11" onClick={() => navigate({ name: 'feature-request' })}>
              Request a tool
            </Button>
            <Button variant="outline" className="h-11 bg-transparent" onClick={() => navigate({ name: 'home' })}>
              Browse the catalog instead
            </Button>
          </div>
        </section>
      )}

      {/* Weak-match notice (audit #14): first-person, above the results, so
          the counts below read as "nearest", never as fake exactness. The
          suggested queries reuse the homepage zero-state's example jobs. */}
      {weakMatch && (
        <section
          className="mt-6 rounded-xl border border-dashed bg-muted/30 p-5"
          aria-label="Weak match notice"
        >
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CircleAlert className="size-4 text-muted-foreground" aria-hidden="true" />
            Nothing matches “{trimmed}” closely.
          </p>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
            What follows is the nearest of my catalog, not a real match. I would
            rather show that gap honestly than dress up the hit count. Try a job
            the tools actually serve:
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SEED_QUERIES.map((seed) => (
              <button
                key={seed}
                type="button"
                onClick={() => submit(seed)}
                className="inline-flex min-h-[36px] items-center rounded-full border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
              >
                {seed}
              </button>
            ))}
          </div>
        </section>
      )}

      {liveTools.length > 0 && (
        <section className="mt-9" aria-labelledby="search-tools">
          <h2 id="search-tools" className="font-display text-lg font-semibold tracking-[-0.01em]">
            Tools{' '}
            {/* The count is a muted caption, never a headline — results lead.
                tabular-nums: the digit width stops changing as N updates. */}
            <span className="ml-1 text-sm font-normal tabular-nums text-muted-foreground">
              {countLabel(liveTools.length)}
            </span>
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {liveTools.slice(0, 12).map((t) => (
              <ToolHitCard key={t.app.id} app={t.app} query={trimmed} />
            ))}
          </div>
        </section>
      )}

      {plannedTools.length > 0 && liveTools.length < 6 && (
        <section className="mt-8" aria-labelledby="search-planned">
          <h2 id="search-planned" className="text-sm font-semibold text-muted-foreground">
            On the way
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {plannedTools.slice(0, 3).map((t) => (
              <ToolHitCard key={t.app.id} app={t.app} query={trimmed} />
            ))}
          </div>
        </section>
      )}

      {themes.length > 0 && (
        <section className="mt-9" aria-labelledby="search-themes">
          <h2 id="search-themes" className="font-display text-lg font-semibold tracking-[-0.01em]">
            Categories{' '}
            <span className="ml-1 text-sm font-normal tabular-nums text-muted-foreground">
              {countLabel(themes.length)}
            </span>
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                      <span className="truncate text-base font-semibold">
                        <Marked text={c.label} query={trimmed} />
                      </span>
                      {/* Category size at readable size (audit #12) — and at
                          full muted ink: the earlier /70 tint measured 2.94:1
                          on light --card, below the 4.5:1 a 13px count needs.
                          Muted-foreground clears it in both modes. */}
                      <span className="ml-auto text-[13px] font-medium tabular-nums text-muted-foreground">
                        {n} tools
                      </span>
                    </span>
                    <span className="mt-2 block text-[13px] leading-relaxed text-muted-foreground">
                      <Marked text={c.purpose} query={trimmed} />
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
            <span className="ml-1 text-sm font-normal tabular-nums text-muted-foreground">
              {countLabel(posts.length)}
            </span>
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {posts.slice(0, 6).map((p) => (
              <li key={p.slug}>
                <a
                  {...spaAnchorProps(`/blog/${p.slug}`, () =>
                    navigate({ name: 'post', slug: p.slug }),
                  )}
                  className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  <span className="flex items-center gap-2 text-base font-semibold">
                    <Clock className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">
                      <Marked text={p.title} query={trimmed} />
                    </span>
                  </span>
                  <span className="mt-2 block text-[13px] leading-relaxed text-muted-foreground">
                    <Marked text={p.description} query={trimmed} />
                  </span>
                  <span className="mt-auto pt-3 text-xs font-medium tabular-nums text-primary">
                    {p.readingMinutes} min read
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* The hero combobox ends its result rows with a keyboard-hint footer;
          this page's results are plain links — no arrow-key navigation, no
          esc handler — so the same visual line carries honest wording
          instead of borrowed key hints. */}
      {trimmed && total > 0 && (
        <p className="mt-8 border-t border-border px-3 py-2 text-xs text-muted-foreground">
          Open a tool, or refine your search above.
        </p>
      )}

      {trimmed && total > 0 && (
        <p className="mt-8 text-xs text-muted-foreground">
          Not what you needed? Any result can be requested, too:{' '}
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

'use client'

import { INSTANT_TOOLS as TOOLS } from '@/components/instant/instant-tool-map'

// InstantSurface — renders an instant tool at its own URL (/zip, /image…).
// Instant tools have no session, no code, no relay: the whole page is the
// tool, running locally. Layout mirrors the session-tool landing pages so
// the surfaces stay consistent. ACTION FIRST: header, then the working tool,
// then everything else (how-it-works, what-it-does, FAQs) below the fold.
// Doctrine: DESIGN.md at the repo root.

import { AppIcon } from '@/components/platform/app-icon'
import { BrandMark } from '@/components/platform/app-icon'
import { getTopApp, getCategory, getLiveApps, type AppDef } from '@/lib/registry'
import { getArticle } from '@/lib/content'
import { APP_FAQS } from '@/lib/seo'
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from '@/lib/site'
import { POSTS } from '@/lib/blog'
import { RelatedBox, type RelatedEntry } from '@/components/platform/related-box'
import { ToolActions } from '@/components/platform/tool-actions'
import { ArrowLeft, ChevronRight, Clock } from 'lucide-react'
import { Check, ShieldCheck } from 'lucide-react'
import { usePlatform } from '@/lib/store'
import { copyWithFeedback } from '@/components/instant/instant-kit'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { Button } from '@/components/ui/button'
import { useRef, useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'

// The embeddable rule is pinned by the embed twin page,
// src/app/embed/[slug]/page.tsx (embeddableIds(), lines 28-34): a tool
// embeds only when it is live and its kind is 'instant'. Session tools need
// their relay context and get an honest "not embeddable" panel there
// instead. That helper is local to the embed page's module, so the rule is
// replicated here — keep the two in sync.
function isEmbeddableApp(id: string): boolean {
  return getLiveApps().some((a) => a.id === id && a.kind === 'instant')
}

function ToolHeader({ app }: { app: AppDef }) {
  // R30: instant tools get the same breadcrumb the session-tool landing pages
  // have had since R28 — the header previously offered no way back except the
  // logo, so keyboard and screen-reader users landed with no anchor.
  const navigate = usePlatform((s) => s.navigate)
  const category = getCategory(app.category)
  return (
    <header className="border-b pb-5">
      <nav aria-label="Breadcrumb" className="mb-3">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
          <li>
            {/* A real anchor, not a button: the crumb carries /'s href, so
                middle/right-click "open in new tab" works like the session
                tool pages; a plain click stays in the SPA. */}
            <a
              {...spaAnchorProps('/', () => navigate({ name: 'home' }))}
              className="flex items-center gap-1.5 rounded-md px-1 py-0.5 -ml-1 transition-colors hover:text-foreground hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ArrowLeft className="size-4" aria-hidden="true" /> Discover
            </a>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5 text-muted-foreground/60" />
          </li>
          <li>{category.label}</li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5 text-muted-foreground/60" />
          </li>
          <li aria-current="page" className="font-medium text-foreground">
            {app.name}
          </li>
        </ol>
      </nav>
      {/* flex-wrap: at 375px the Pin/Share/Report row can't sit beside the
          title — wrapping it below keeps the page free of horizontal scroll. */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl border bg-card">
          <AppIcon name={app.icon} className="size-5 text-primary" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">{app.name}</h1>
        </div>
        {/* R28: Pin + Share on every tool page — the star writes into the
            same local memory the Discover strip and the ⌘K palette read;
            Share hands over location.href, share-state hashes included. */}
        {/* Left-aligned with the icon+title rail (pixel-review fix): the old
            ml-auto pushed the chips flush right, breaking the one-column
            rhythm; flex-wrap keeps narrow viewports stacking without overflow. */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="hidden items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground lg:flex">
            <BrandMark className="size-3.5" variant="mono" aria-hidden="true" />
            Instant — no session, no code
          </span>
          {/* Q2 embeds line: a one-click Copy embed beside Pin/Share, only on
              the tools /embed/<id> actually serves (the rule above). Same
              snippet shape /api/oembed returns and the section below keeps. */}
          {isEmbeddableApp(app.id) && (
            <Button
              variant="ghost"
              size="sm"
              data-testid="embed-copy"
              aria-label={`Copy embed code for ${app.name}`}
              className="h-11 md:h-9 gap-1.5"
              onClick={async () => {
                if (typeof window === 'undefined') return
                // One shape everywhere: the embed section below renders the
                // site-canonical twin of this snippet, and /api/oembed emits
                // the same fixed-size frame for consumers.
                const snippet = `<iframe src="${window.location.origin}/embed/${app.id}" width="800" height="600" title="${app.name} — ${SITE_NAME}" loading="lazy" style="border:0;border-radius:12px" allowfullscreen></iframe>`
                // copyWithFeedback toasts the house failure line itself when
                // the clipboard refuses, so success is the only extra toast.
                if (await copyWithFeedback(snippet)) {
                  toast.success('Embed code copied — paste it into any page or CMS.')
                }
              }}
            >
              <Copy className="size-4" aria-hidden="true" />
              Copy embed
            </Button>
          )}
          <ToolActions appId={app.id} name={app.name} />
        </div>
      </div>
      <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">{app.tagline}</p>
      {/* The persistent tagline (R12): the same site invitation on every page
          type — instant tools included, so every instant tool page carries the
          full context for whoever (human or AI) lands here. */}
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <BrandMark className="size-3" aria-hidden="true" />
        <span>Part of ShareOnWeb — {SITE_TAGLINE} Built by Harsh Vardhan.</span>
      </p>
    </header>
  )
}

function cnInstant(...classes: Array<string | false>): string {
  return classes.filter(Boolean).join(' ')
}

export function InstantSurface({ appId }: { appId: string }) {
  const app = getTopApp(appId)
  const Tool = TOOLS[appId]
  const [embedCopied, setEmbedCopied] = useState(false)
  const snippetRef = useRef<HTMLInputElement>(null)
  if (!app || app.kind !== 'instant' || !Tool) return null

  const faqs = (APP_FAQS[app.id] ?? []).slice(0, 4)

  // One source of truth for the embed snippet — the readonly input and the
  // copy action must never drift. allow="clipboard-write" is what lets the
  // embedded tool's own copy buttons work inside the cross-origin iframe.
  const embedSnippet = `<iframe src="${SITE_URL}/embed/${app.id}" width="100%" height="720" allow="clipboard-write" style="border:0;border-radius:12px" loading="lazy" title="${app.name} — ShareOnWeb"></iframe>`

  // The similar boxes (R12): same-theme siblings, live only, never this tool.
  const similarTools: RelatedEntry[] = getLiveApps()
    .filter((a) => a.category === app.category && a.id !== app.id)
    .slice(0, 6)
    .map((a) => ({
      href: `/${a.id}`,
      label: a.name,
      note: a.tagline,
      icon: <AppIcon name={a.icon} className="size-4" aria-hidden="true" />,
      badge:
        a.kind === 'instant' ? (a.serverAssisted ? 'server-assisted' : 'on-device') : 'live',
    }))
  const similarReads: RelatedEntry[] = POSTS.slice(0, 3).map((p) => ({
    href: `/blog/${p.slug}`,
    label: p.title,
    note: p.description,
    icon: <Clock className="size-4" aria-hidden="true" />,
    badge: `${p.readingMinutes} min read`,
  }))

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <ToolHeader app={app} />
      <div className="mt-6">
        <Tool />
      </div>

      {app.howItWorks?.length ? (
        <section className="mt-8 border-t pt-6" aria-label={`How ${app.name} works`}>
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">How it works</h2>
          <ol className="mt-3 grid gap-3 sm:grid-cols-3">
            {app.howItWorks.map((step, i) => (
              <li key={step} className="flex gap-3 rounded-xl border bg-card p-3.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <p className="text-sm leading-relaxed text-muted-foreground">{step}</p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* --------------------------------- the written page (below the action) */}
      <div className="mt-8 grid gap-10 border-t pt-6 lg:grid-cols-[1fr_300px] lg:gap-12">
        <div>
          <section aria-labelledby="what-it-does">
            <h2
              id="what-it-does"
              className="font-display text-lg font-semibold tracking-[-0.02em]"
            >
              What {app.name} does
            </h2>
            {/* the article: importance-ordered long-form, written for reading */}
            {(() => {
              const article = getArticle(app.id)
              if (!article) {
                return (
                  <p className="mt-3 max-w-[62ch] text-pretty leading-relaxed text-foreground/90">
                    {app.description}
                  </p>
                )
              }
              return (
                <div className="mt-4 max-w-[68ch]">
                  {article.lede.map((p, i) => (
                    <p
                      key={i}
                      className={cnInstant(
                        'text-pretty leading-relaxed',
                        i === 0 ? 'text-foreground' : 'mt-4 text-foreground/85',
                      )}
                    >
                      {p}
                    </p>
                  ))}
                  {article.sections.map((section) => (
                    <section key={section.heading} className="mt-7">
                      <h3 className="text-lg font-semibold tracking-tight">{section.heading}</h3>
                      {section.paragraphs.map((p, i) => (
                        <p
                          key={i}
                          className={cnInstant(
                            'text-pretty leading-relaxed text-foreground/85',
                            i === 0 ? 'mt-4' : 'mt-3',
                          )}
                        >
                          {p}
                        </p>
                      ))}
                      {section.list && (
                        <ul className="mt-4 space-y-2">
                          {section.list.map((item) => (
                            <li key={item} className="flex items-start gap-2.5 text-sm">
                              <Check
                                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span className="text-foreground/90">{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              )
            })()}
            <ul className="mt-4 space-y-2.5">
              {app.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="text-foreground/90">{f}</span>
                </li>
              ))}
            </ul>
          </section>

          {faqs.length > 0 && (
            <section className="mt-8" aria-labelledby={`faq-${app.id}`}>
              <h2
                id={`faq-${app.id}`}
                className="font-display text-lg font-semibold tracking-[-0.02em]"
              >
                Quick answers about {app.name}
              </h2>
              <ul className="mt-3">
                {faqs.map((f) => (
                  <li key={f.q} className="border-t border-border py-4">
                    <h3 className="text-sm font-semibold">{f.q}</h3>
                    <p className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
                      {f.a}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6 lg:pt-1">
          <div className="rounded-lg border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              Private by construction
            </p>
            {app.serverNote ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {app.serverNote}
              </p>
            ) : app.serverAssisted ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                The tool itself runs in this browser tab — file reading included. The one honest
                exception is the AI answer: your text is sent to the AI provider once, used to build
                the reply, and never stored. No logs, no database.
              </p>
            ) : app.ai ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {app.name} runs entirely in this browser tab — your files are processed on
                your device and never upload. The one thing that travels is the model
                itself, fetched once from the vendor CDN so the work can happen here.
              </p>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {app.name} runs entirely in this browser tab. Your files are processed on your
                device and never touch a server — there is no upload step to trust, because there
                is no upload.
              </p>
            )}
          </div>
          <div className="border-t pt-4 text-sm">
            <p className="text-xs font-semibold text-muted-foreground">Free to use</p>
            {app.serverAssisted && !app.serverNote ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                No account, no watermark. The free daily AI quota shown on the meter is the only
                limit, and it resets at midnight UTC.
              </p>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                No account, no watermark, no daily limit. It is a tool, not a trial.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* R17 embeds (owner idea: "allow embeddings of our tools for others"):
          every on-device tool page ships its own iframe snippet. The embed
          route carries frame-ancestors:* — the allowance is explicit. */}
      <section className="mt-10 border-t pt-6" aria-label={`Embed ${app.name} on your site`}>
        <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">
          Embed {app.name} on your site
        </h2>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
          Paste this anywhere an iframe works. Your visitors use the tool right
          there — still on their own device, still account-free — with a small
          badge linking back here.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            ref={snippetRef}
            readOnly
            value={embedSnippet}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={`Embed snippet for ${app.name}`}
            className="h-10 min-w-0 flex-1 rounded-lg border bg-muted/30 px-3 font-mono text-base text-foreground/80 md:text-xs"
          />
          <Button
            variant="outline"
            className="h-10 shrink-0 gap-2"
            onClick={async () => {
              // Honest copy: await the write. If it fails, do the manual copy
              // for the user — focus and select the snippet — instead of just
              // telling them to do it.
              if (await copyWithFeedback(embedSnippet, { silent: true })) {
                setEmbedCopied(true)
                window.setTimeout(() => setEmbedCopied(false), 1500)
              } else {
                snippetRef.current?.focus()
                snippetRef.current?.select()
                toast.error('Copy failed — the snippet is selected; press Ctrl/Cmd+C to copy it.')
              }
            }}
          >
            {embedCopied ? (
              <Check className="size-4 text-primary" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            {embedCopied ? 'Copied' : 'Copy snippet'}
          </Button>
        </div>
      </section>

      {/* The similar boxes (R12): instant tool pages never dead-end either —
          same-theme siblings and the reads, identical to the session tools. */}
      <div className="mt-12 border-t pt-2">
        <RelatedBox
          title={`Similar tools — more in ${getCategory(app.category).label}`}
          links={similarTools}
          columns={3}
        />
        <RelatedBox title="Similar reads" links={similarReads} columns={3} />
      </div>
    </div>
  )
}

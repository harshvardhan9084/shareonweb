// /search/[q] — the crawlable search pages (R17). Server-rendered, static
// for every seed query, dynamic for anything else. A page carries real
// content: the matching tools with their real copy and a related-search
// mesh. Zero-match pages noindex themselves — the site never publishes a
// thin page just because someone searched a word.
//
// The chrome is deliberately plain server HTML with real <a> links: these
// pages are landing pages for people arriving from a search engine, and
// every link is crawlable without any hydration.

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BrandLockup } from '@/components/platform/app-icon'
import { AppIcon } from '@/components/platform/app-icon'
import { ArrowRight, Search } from 'lucide-react'
import { getCategory, type AppDef } from '@/lib/registry'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { matchTools, relatedSeeds, searchSeeds, unslugifyQuery } from '@/lib/search-seeds'
import { SITE_FEED_ALTERNATE_TYPES, clampDescription } from '@/lib/seo-pages'

export const dynamicParams = true

export function generateStaticParams(): Array<{ q: string }> {
  return searchSeeds().map((q) => ({ q }))
}

const TITLE_MAX = 70

function pageTitle(q: string): string {
  const base = `${q} — free tools · ${SITE_NAME}`
  if (base.length <= TITLE_MAX) return base
  const room = TITLE_MAX - ` — free tools · ${SITE_NAME}`.length
  return `${q.slice(0, Math.max(8, room))} — free tools · ${SITE_NAME}`
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ q: string }>
}): Promise<Metadata> {
  const { q: slug } = await params
  const query = unslugifyQuery(slug)
  const matches = matchTools(query)
  const base: Metadata = {
    title: pageTitle(query),
    alternates: { canonical: `/search/${slug}`, types: SITE_FEED_ALTERNATE_TYPES },
  }
  if (matches.length === 0) {
    // Zero-match pages are real noindex pages, not 404s: restore the same OG
    // card the matched branch uses, or they inherit the home og:title/og:url.
    return {
      ...base,
      robots: { index: false, follow: true },
      openGraph: searchOg(query, slug, 0),
    }
  }
  const names = matches.slice(0, 4).map((a) => a.name).join(', ')
  return {
    ...base,
    description: clampDescription(
      `${matches.length} free tool${matches.length === 1 ? '' : 's'} for “${query}” on ShareOnWeb: ${names}. No sign-up, no accounts.`,
    ),
    openGraph: searchOg(query, slug, matches.length),
  }
}

/** Shared OG card for /search/<q> — one object so both branches stay equal. */
function searchOg(query: string, slug: string, matchCount: number): Metadata['openGraph'] {
  return {
    title: pageTitle(query),
    // Same clamp as the meta description: unslugified queries are unbounded,
    // so the OG card gets the ≤158 budget too.
    description: clampDescription(
      `${matchCount} free tool${matchCount === 1 ? '' : 's'} for “${query}”.`,
    ),
    url: `${SITE_URL}/search/${slug}`,
    siteName: SITE_NAME,
    type: 'website',
    // Segment metadata merges shallowly — without this, the root /og.png
    // card is lost on every seeded /search/<q> page.
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: pageTitle(query),
      },
    ],
  }
}

function ToolCard({ app }: { app: AppDef }) {
  const cat = getCategory(app.category)
  return (
    <li className="h-full">
      <a
        href={`/${app.id}`}
        className="group flex h-full flex-col rounded-lg border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <AppIcon name={app.icon} className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold leading-snug group-hover:text-primary">{app.name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{cat.label}</p>
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{app.tagline}</p>
        <p className="mt-auto flex items-center gap-1.5 pt-3 text-sm font-medium text-primary">
          Open {app.name} <ArrowRight className="size-4" aria-hidden="true" />
        </p>
      </a>
    </li>
  )
}

export default async function SearchPage({ params }: { params: Promise<{ q: string }> }) {
  const { q: slug } = await params
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) notFound()
  const query = unslugifyQuery(slug)
  if (!query) notFound()
  const matches = matchTools(query)
  const related = relatedSeeds(query)

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3.5">
          <a href="/" aria-label={`${SITE_NAME} home`}>
            <BrandLockup markClassName="size-7" />
          </a>
          <a
            href="/"
            className="rounded-full border px-4 py-1.5 text-sm font-medium text-foreground hover:bg-accent"
          >
            All tools
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:py-14">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Search className="size-4" aria-hidden="true" /> Search results
        </p>
        <h1 className="mt-2 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-bold tracking-tight">
          Free tools for &ldquo;{query}&rdquo;
        </h1>

        {matches.length > 0 ? (
          <>
            <p className="mt-2 text-muted-foreground">
              {matches.length} tool{matches.length === 1 ? '' : 's'} — no sign-up, and each
              tool’s page states where it runs: on your device, or with its one network
              step named.
            </p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((app) => (
                <ToolCard key={app.id} app={app} />
              ))}
            </ul>
          </>
        ) : (
          <div className="mt-6 rounded-lg border border-dashed bg-card p-6">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Nothing in the catalog matches this yet. Try a broader word, or
              <a href="/feature-request" className="ml-1 font-medium text-primary hover:underline">
                request the tool
              </a>{' '}
              — it gets built.
            </p>
            <a
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              Browse all tools <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        )}

        {related.length > 0 && (
          <section className="mt-10" aria-label="Related searches">
            <h2 className="text-sm font-semibold text-muted-foreground">Related searches</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {related.map((s) => (
                <li key={s}>
                  <Link
                    href={`/search/${s}`}
                    className="rounded-full border bg-card px-3.5 py-1.5 text-sm text-foreground hover:border-primary/40 hover:bg-accent"
                  >
                    {s.replace(/-/g, ' ')}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground">
          <p>{SITE_NAME} — free online tools, no accounts, no ads.</p>
          <div className="flex gap-4">
            <a href="/about" className="hover:text-foreground">About</a>
            <a href="/how-to-use" className="hover:text-foreground">How to use</a>
            <a href="/privacy" className="hover:text-foreground">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

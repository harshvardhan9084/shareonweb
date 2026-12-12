import Link from 'next/link'
import type { Metadata } from 'next'
import { BrandMark } from '@/components/platform/app-icon'
import { Header } from '@/components/platform/header'
import { Footer } from '@/components/platform/footer'
import { SITE_NAME, SITE_TAGLINE, LIVE_TOOL_COUNT } from '@/lib/site'
import { ArrowRight, KeyRound, LayoutGrid, Lightbulb, Search } from 'lucide-react'

// The branded 404 (R13 rebuild — owner: "the '404' page is not good enough!").
// R29 (owner): it also rendered with NO site chrome — it cut through the
// website instead of sitting in it. It now wears the real Header/Footer like
// every other page (both are prop-less, SSR-safe), and the 404 content
// centers in the space between them. Server-rendered, works without JS, and
// refuses to be a dead end:
//   1. a search field that actually searches — a plain HTML GET form that
//      submits to /?s=<query>, the same results page the hero uses;
//   2. three curated doors (the catalog, the themes, the help center);
//   3. the request invitation, because a missing page is a described job.
// Every link is a real <Link> so the URL bar always shows where you land.

// Metadata for router-level 404s (unmatched paths and dynamicParams=false
// rejections): these renders skip every page's generateMetadata, so without
// this export they inherit the home title and the "/" canonical. Next 16
// resolves metadata FROM this boundary for 404 renders (app-render passes
// errorType 'not-found'), so the export genuinely applies — verified via
// curl: /foo/bar ships this title + noindex and NO canonical link.
// Do NOT replace this with a [...rest] catch-all page: the catch-all becomes
// the next matcher candidate when a dynamicParams=false route rejects, and
// its in-stream notFound() commits 200 — it regressed /blog/no-such-post,
// /themes/no-such-theme and /foo/bar from real 404s to soft 404s when tried.
export const metadata: Metadata = {
  title: 'Page not found · ShareOnWeb',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
}

const POPULAR: Array<{ slug: string; name: string }> = [
  { slug: 'share', name: 'Share' },
  { slug: 'zip', name: 'Zip & Unzip' },
  { slug: 'image', name: 'Image Toolkit' },
  { slug: 'pdf', name: 'PDF Toolkit' },
  { slug: 'qr', name: 'QR Studio' },
]

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        {/* The 404 content itself. The old container's own min-h and large
            vertical padding are gone — the flex shell above owns the page
            height and the spacing now, so nothing double-pads. */}
        <div className="relative flex w-full max-w-3xl flex-col items-center text-center">
          {/* the mark, dimmed — the site's face even when it is apologizing */}
          <span aria-hidden="true">
            <BrandMark className="size-10 text-muted-foreground/70" />
          </span>

          <p
            className="mt-6 font-display text-[clamp(4rem,14vw,7rem)] font-bold leading-none tracking-[-0.04em] text-foreground/12 select-none"
            aria-hidden="true"
          >
            404
          </p>
          <h1 className="-mt-6 font-display text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
            That address leads nowhere
          </h1>
          <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-muted-foreground">
            The link is mistyped, the page moved, or the session behind it expired after its
            24 hours. Nothing here is broken — {LIVE_TOOL_COUNT} working tools are one honest
            click away. Session codes always start with a number, like 7K2-T29.
          </p>

          {/* a search that really searches — plain GET, no JS needed */}
          <form action="/" method="get" className="mt-7 flex w-full max-w-md" role="search">
            <label htmlFor="nf-search" className="sr-only">
              Search the tools
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="nf-search"
                name="s"
                type="search"
                placeholder={`Search ${LIVE_TOOL_COUNT} tools instead…`}
                className="h-12 w-full rounded-l-full border bg-card pl-11 pr-4 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              />
            </div>
            <button
              type="submit"
              className="h-12 rounded-r-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
            >
              Search
            </button>
          </form>
          <span className="sr-only">
            The search opens the results page at /?s=your query.
          </span>

          <div className="mt-7 flex flex-wrap justify-center gap-2.5 text-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ArrowRight className="size-4" aria-hidden="true" />
              Discover the tools
            </Link>
            <Link
              href="/themes"
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
              All themes
            </Link>
            <Link
              href="/feature-request"
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Lightbulb className="size-4" aria-hidden="true" />
              Request a tool
            </Link>
            <Link
              href="/help"
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            >
              <KeyRound className="size-4" aria-hidden="true" />
              Help Center
            </Link>
          </div>

          {/* popular tools — real slugs, real places to land */}
          <nav aria-label="Popular tools" className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Or jump straight to a favorite
            </p>
            <ul className="mt-3 flex flex-wrap justify-center gap-2">
              {POPULAR.map((t) => (
                <li key={t.slug}>
                  <Link
                    href={`/${t.slug}`}
                    className="rounded-full border bg-card px-3.5 py-1.5 text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {t.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <p className="mt-10 text-xs text-muted-foreground">
            {SITE_NAME} — {SITE_TAGLINE.toLowerCase().endsWith('.') ? SITE_TAGLINE : `${SITE_TAGLINE}.`} Built by Harsh Vardhan.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}

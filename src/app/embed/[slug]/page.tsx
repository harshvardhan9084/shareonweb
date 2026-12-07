// /embed/[slug] — the tool embeds (R17, owner idea: "allow embeddings of our
// tools for others"). One tool, no site chrome, iframe-friendly: anyone can
// paste the snippet into their own page and their visitors use the tool right
// there — still on-device, still account-free, with a small honest badge
// linking home. Session tools (live rooms) are not embeddable yet — they
// need their relay context — and say so honestly.
//
// The slug is validated against the registry here; the tool lookup itself
// runs in the client half (embed-tool.tsx) because the tool map lives in the
// client graph.

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EmbedTool } from '@/components/instant/embed-tool'
import { getLiveApps, resolveAppId } from '@/lib/registry'
import { SITE_NAME } from '@/lib/site'

// R30: dynamicParams must stay open (default true) — with it pinned to false,
// Next 404s session-tool slugs at the router, before the honest "can't be
// embedded" panel below can run. Junk slugs still fall through to notFound()
// inside the page body, so the 404 stays honest there.
export const dynamicParams = true

function embeddableIds(): Set<string> {
  return new Set(
    getLiveApps()
      .filter((a) => a.kind === 'instant')
      .map((a) => a.id),
  )
}

export function generateStaticParams(): Array<{ slug: string }> {
  return Array.from(embeddableIds()).map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const app = getLiveApps().find((a) => a.id === (resolveAppId(slug) ?? slug))
  return {
    title: app ? `${app.name} — embed | ${SITE_NAME}` : `Embed | ${SITE_NAME}`,
    robots: { index: false, follow: false },
  }
}

export default async function EmbedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  // Variant/alias slugs (e.g. /embed/beam) resolve to their top-level tool —
  // same normalization the main app shell applies, so an embed link copied
  // from a variant page lands on the same honest answer.
  const resolved = resolveAppId(slug) ?? slug
  const app = getLiveApps().find((a) => a.id === resolved)
  if (!app) notFound()

  // Session tools need their relay context and cannot run inside someone
  // else's iframe — say so honestly here instead of dropping the visitor
  // into the generic 404, and hand over the one real way in: the full page.
  if (!embeddableIds().has(resolved)) {
    return (
      <div className="min-h-screen bg-background p-3 sm:p-5">
        <main className="mx-auto w-full max-w-4xl">
          <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
            <h1 className="font-display text-lg font-semibold tracking-[-0.01em]">
              {app.name}
            </h1>
            <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">
              This tool runs in a live session, so it can&apos;t be embedded here.
            </p>
            <Link
              href={`/${slug}`}
              target="_top"
              className="mt-5 rounded-full border px-3 py-1 font-medium text-foreground hover:bg-accent"
            >
              Open full page ↗
            </Link>
          </div>
          <p className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
            <span>
              {app.name} is a {SITE_NAME} tool — free, no accounts, files stay on the device.
            </span>
            <Link
              href={`/${app.id}`}
              target="_top"
              className="rounded-full border px-3 py-1 font-medium text-foreground hover:bg-accent"
            >
              Open full page ↗
            </Link>
          </p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-3 sm:p-5">
      <main className="mx-auto w-full max-w-4xl">
        {/* The embeddable body renders with no site chrome, so the tool name
            is the page's one heading — screen readers get an anchor here. */}
        <h1 className="sr-only">{app.name}</h1>
        <EmbedTool appId={resolved} />
        <p className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
          <span>
            {app.name} runs here via{' '}
            <Link
              href={`/${app.id}`}
              target="_top"
              className="font-medium text-primary hover:underline"
            >
              {SITE_NAME}
            </Link>{' '}
            — free, no accounts, files stay on the device.
          </span>
          <Link
            href={`/${app.id}`}
            target="_top"
            className="rounded-full border px-3 py-1 font-medium text-foreground hover:bg-accent"
          >
            Open full page ↗
          </Link>
        </p>
      </main>
    </div>
  )
}

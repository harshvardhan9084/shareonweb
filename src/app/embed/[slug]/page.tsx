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
import { APP_ALIASES, getLiveApps, resolveAppId } from '@/lib/registry'
import { SITE_NAME } from '@/lib/site'

// Soft-404 fix: the valid embed slug set is enumerable (every live tool id,
// the session tools that render the honest "not embeddable" panel, and the
// variant aliases that resolve to either), so it is fully pinned into
// generateStaticParams with dynamicParams=false — junk slugs 404 at the
// router with a real 404 status instead of an in-stream not-found shell that
// commits 200. The R30 honest panel for session tools survives: it is one of
// the prerendered outputs.
export const dynamicParams = false

function embeddableIds(): Set<string> {
  return new Set(
    getLiveApps()
      .filter((a) => a.kind === 'instant')
      .map((a) => a.id),
  )
}

export function generateStaticParams(): Array<{ slug: string }> {
  const liveIds = new Set(getLiveApps().map((a) => a.id))
  const slugs = new Set<string>()
  for (const id of liveIds) slugs.add(id)
  for (const [alias, target] of Object.entries(APP_ALIASES)) {
    if (liveIds.has(target)) slugs.add(alias)
  }
  return Array.from(slugs).map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const app = getLiveApps().find((a) => a.id === (resolveAppId(slug) ?? slug))
  // Noindex embeds must not inherit the layout's home canonical — canonical:null
  // (R33 pattern) suppresses the link tag for every slug that renders here.
  return {
    title: app ? `${app.name} — embed | ${SITE_NAME}` : `Embed | ${SITE_NAME}`,
    robots: { index: false, follow: false },
    alternates: { canonical: null },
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
      <div className="min-h-dvh bg-background p-3 sm:p-5">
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
    <div className="min-h-dvh bg-background p-3 sm:p-5">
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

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
import { getLiveApps } from '@/lib/registry'
import { SITE_NAME } from '@/lib/site'

export const dynamicParams = false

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
  const app = getLiveApps().find((a) => a.id === slug)
  return {
    title: app ? `${app.name} — embed | ${SITE_NAME}` : `Embed | ${SITE_NAME}`,
    robots: { index: false, follow: false },
  }
}

export default async function EmbedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!embeddableIds().has(slug)) notFound()
  const app = getLiveApps().find((a) => a.id === slug)
  if (!app) notFound()

  return (
    <div className="min-h-screen bg-background p-3 sm:p-5">
      <main className="mx-auto w-full max-w-4xl">
        <EmbedTool appId={slug} />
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

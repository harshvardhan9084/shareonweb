'use client'

// The embed's client half. The tool lookup happens HERE, inside the client
// graph, because the tool map (instant-tool-map.ts) is a client-graph list:
// imported from a server component under Turbopack it arrives as an empty
// binding. The server page validates the slug against the registry; this
// component renders the mapped tool, with an honest fallback if one ever
// drifts out of sync.

import Link from 'next/link'
import { INSTANT_TOOLS } from '@/components/instant/instant-tool-map'
import { getApp } from '@/lib/registry'

export function EmbedTool({ appId }: { appId: string }) {
  const Tool = INSTANT_TOOLS[appId]
  const app = getApp(appId)
  if (!Tool || !app) {
    return (
      <div className="rounded-lg border border-dashed bg-card p-6 text-sm text-muted-foreground">
        This tool cannot be embedded yet.{' '}
        <Link href={`/${appId}`} target="_top" className="font-medium text-primary hover:underline">
          Open it on ShareOnWeb instead.
        </Link>
      </div>
    )
  }
  return <Tool />
}

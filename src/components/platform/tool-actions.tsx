'use client'

// ToolActions — the two actions every tool page owes its visitor (R28):
// Pin (star the tool into "Pinned tools" on Discover and the top of the
// ⌘K palette) and Share (the site is literally named ShareOnWeb, yet its
// own pages had no share affordance — only the embed snippet). Share uses
// the Web Share API where the platform has one and falls back to a plain
// link copy everywhere else. The share URL is location.href, so tools with
// share-state hashes (#r=, #pal=, #p=) hand over the state too.

import { useEffect, useState } from 'react'
import { usePlatform } from '@/lib/store'
import { useToolHistory } from '@/lib/tool-history'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Check, Flag, Link2, Share2, Star } from 'lucide-react'
import { ContinueDevice } from '@/components/platform/continue-device'

/** The one-shot sessionStorage handoff into the request form (R29). Same
 * pattern as the generator's suggestion handoff: written here, consumed and
 * removed on first mount of /feature-request. */
const REPORT_KEY = 'sow.report.tool.v1'

export function ToolActions({ appId, name }: { appId: string; name: string }) {
  const pinned = useToolHistory((s) => s.pinned.includes(appId))
  const togglePin = useToolHistory((s) => s.togglePin)
  const [copied, setCopied] = useState(false)
  // The Web Share API probe is resolved in a deferred check, not during
  // render: the tool pages are server-rendered, and a render-time navigator
  // check would mismatch (the repo's deferred-check pattern, same as the
  // color tool's EyeDropper probe).
  const [canShare, setCanShare] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(
      () => setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function'),
      0,
    )
    return () => window.clearTimeout(t)
  }, [])

  function share() {
    const url = window.location.href
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      navigator
        .share({ title: `${name} — ShareOnWeb`, url })
        .then(() => setCopied(false))
        .catch(() => {
          // A closed share sheet is the user's choice, not an error.
        })
      return
    }
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopied(true)
        toast.success(`${name} link copied`)
        window.setTimeout(() => setCopied(false), 2000)
      })
      .catch(() => toast.error('Copy failed — copy the address from the bar instead.'))
  }

  function report() {
    // The request form is a flat SPA view (no query params survive its
    // navigation), so the tool travels by one-shot sessionStorage handoff.
    try {
      window.sessionStorage.setItem(
        REPORT_KEY,
        JSON.stringify({ id: appId, name, href: window.location.pathname }),
      )
    } catch {
      // Storage refused — the form still opens, just without the prefill.
    }
    usePlatform.getState().navigate({ name: 'feature-request' })
  }

  return (
    <div role="group" aria-label={`${name} page actions`} className="flex items-center gap-2">
      <ContinueDevice appId={appId} />
      <Button
        variant="outline"
        size="sm"
        className="h-11 md:h-9 gap-1.5 bg-transparent"
        aria-pressed={pinned}
        title={pinned ? `Unpin ${name} from Pinned tools` : `Pin ${name} to Pinned tools`}
        aria-label={pinned ? `Unpin ${name} from Pinned tools` : `Pin ${name} to Pinned tools`}
        onClick={() => togglePin(appId)}
      >
        <Star
          className={cn('size-4', pinned && 'fill-current text-primary')}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{pinned ? 'Pinned' : 'Pin'}</span>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-11 md:h-9 gap-1.5 bg-transparent"
        title={canShare ? `Share ${name}` : `Copy the link to ${name}`}
        aria-label={canShare ? `Share ${name}` : `Copy the link to ${name}`}
        onClick={share}
      >
        {copied ? (
          <Check className="size-4 text-primary" aria-hidden="true" />
        ) : canShare ? (
          <Share2 className="size-4" aria-hidden="true" />
        ) : (
          <Link2 className="size-4" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{copied ? 'Copied' : 'Share'}</span>
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="h-11 md:h-9 gap-1.5 bg-transparent text-muted-foreground"
        title={`Report a problem in ${name}`}
        aria-label="Report a problem"
        onClick={report}
      >
        <Flag className="size-4" aria-hidden="true" />
        <span className="hidden md:inline">Report a problem</span>
      </Button>
    </div>
  )
}

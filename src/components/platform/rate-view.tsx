'use client'

// /rate — stars and an optional note, stored ONLY in this browser's
// localStorage (no server exists to send them to, and the page says so).
// The real, visible feedback paths are starring the repo and sharing the link.
// The localStorage read goes through useSyncExternalStore: the server render
// and the hydration pass see "no rating yet" (matching HTML), then the store
// syncs to the saved value right after hydration.

import { useMemo, useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ContentShell, ProseP, ProseMeta } from '@/components/platform/content-shell'
import { SITE_RELATED } from '@/lib/related-links'
import { GITHUB_REPO_URL, SITE_URL } from '@/lib/site'
import { toast } from 'sonner'
import { Check, Github, Share2, Star, Trash2 } from 'lucide-react'

const KEY = 'sow.rating.v1'

interface SavedRating {
  stars: number
  note?: string
  updatedAt: string
}

// A tiny external store over the one localStorage key: same pattern the
// React docs recommend for reading browser storage without cascading effects.
const listeners = new Set<() => void>()
let cache: string | null | undefined

function notify() {
  for (const l of listeners) l()
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  // A 'storage' event reaches this tab only when ANOTHER tab wrote the key.
  // Reset the cache to "unread" (undefined — null is a valid cached "no
  // rating") so the next getSnapshot re-reads what they wrote, then notify.
  // Without the invalidation React bails out on the stale value and the
  // other tab's change never renders.
  const onStorage = () => {
    cache = undefined
    cb()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot(): string | null {
  if (cache === undefined) {
    try {
      cache = window.localStorage.getItem(KEY)
    } catch {
      cache = null
    }
  }
  return cache
}

function getServerSnapshot(): null {
  return null
}

function persist(record: SavedRating | null) {
  try {
    if (record) window.localStorage.setItem(KEY, JSON.stringify(record))
    else window.localStorage.removeItem(KEY)
  } catch {
    // quota/blocked storage — persist() still syncs the in-memory store
  }
  cache = record ? JSON.stringify(record) : null
  notify()
}

function parseRating(raw: string | null): SavedRating | null {
  try {
    const parsed = JSON.parse(raw ?? 'null') as SavedRating
    if (typeof parsed?.stars !== 'number' || parsed.stars < 1 || parsed.stars > 5) return null
    return parsed
  } catch {
    return null
  }
}

const STAR_WORDS: Record<number, string> = {
  1: 'Not for me',
  2: 'Rough, but usable',
  3: 'Does the job',
  4: 'Really good',
  5: 'Exactly what I needed',
}

export function RateView() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const saved = useMemo(() => parseRating(raw), [raw])
  // The live selection: null means "show whatever was saved".
  const [picked, setPicked] = useState<number | null>(null)
  const [note, setNote] = useState<string>('')
  const stars = picked ?? saved?.stars ?? 0

  const save = () => {
    if (stars < 1) {
      toast.error('Pick a star count first — that is the rating.')
      return
    }
    const record: SavedRating = {
      stars,
      note: note.trim() || undefined,
      updatedAt: new Date().toISOString(),
    }
    if (!note.trim() && saved?.note) record.note = saved.note
    persist(record)
    toast.success('Saved in this browser. It stays on this device — nothing was sent.')
  }

  const clear = () => {
    persist(null)
    setPicked(null)
    setNote('')
    toast.success('Rating removed from this browser.')
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL)
      toast.success('Link copied — paste it to whoever needs these tools.')
    } catch {
      toast.error('The clipboard refused. The address is ' + SITE_URL)
    }
  }

  return (
    <ContentShell
      related={SITE_RELATED["rate"]}
      eyebrow="Rate"
      title="Rate ShareOnWeb — honestly, to your own browser"
      description="There is no rating server and no account to attach a score to, so the rating you give here is stored only in this browser's local storage. The public feedback loops — the ones other people actually see — are the GitHub star and a shared link."
    >
      <div className="space-y-5">
        {/* Toggle pattern (site-wide): Tab reaches each star, Enter/Space
            presses it, and aria-pressed carries the state — radiogroup/radio
            had no arrow-key model to back it up. Selected stars use --primary,
            not --warning: on a light card --warning sat below the 3:1
            non-text contrast bar, --primary clears it in both themes. */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Your rating in stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              aria-pressed={n <= stars}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onClick={() => setPicked(n)}
              // Touch-target floor (site law: >=44px on mobile): size-11 on
              // the button below sm; desktop keeps the 40px box (32px star +
              // p-1) exactly as it was. Flex centering keeps the star put at
              // both sizes.
              className="inline-flex items-center justify-center rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none max-sm:size-11"
            >
              <Star
                className={
                  n <= stars
                    ? 'size-8 fill-primary text-primary'
                    : 'size-8 fill-muted-foreground/30 text-muted-foreground/30'
                }
                aria-hidden="true"
              />
            </button>
          ))}
          {stars > 0 && (
            <span className="ml-1 text-sm font-medium">{STAR_WORDS[stars]}</span>
          )}
        </div>

        <div>
          <label htmlFor="rate-note" className="mb-1.5 block text-sm font-medium">
            A note, if you want one (kept on this device only)
          </label>
          <Textarea
            id="rate-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What works, what doesn't, what you'd want next…"
            className="min-h-24 bg-card"
            maxLength={600}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button onClick={save}>
            <Check className="size-4" aria-hidden="true" /> {saved ? 'Update my rating' : 'Save my rating'}
          </Button>
          {saved && (
            <Button variant="outline" className="bg-transparent" onClick={clear}>
              <Trash2 className="size-4" aria-hidden="true" /> Remove it
            </Button>
          )}
          {saved && (
            <ProseMeta>
              Saved <time dateTime={saved.updatedAt}>{new Date(saved.updatedAt).toLocaleString()}</time>{' '}
              — {saved.stars}/5, on this device only.
            </ProseMeta>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <ProseP className="text-foreground font-medium">
          The feedback other people can see:
        </ProseP>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noopener noreferrer">
              <Github className="size-4" aria-hidden="true" /> Star the repository
            </a>
          </Button>
          <Button variant="outline" className="bg-transparent" onClick={() => void copyLink()}>
            <Share2 className="size-4" aria-hidden="true" /> Copy the site link
          </Button>
        </div>
        <ProseP>
          Found something broken or missing? The feature-request page turns your
          description into a ready-to-file GitHub issue — that is the fastest way to
          get it fixed, and the builder reads every one.
        </ProseP>
      </div>
    </ContentShell>
  )
}

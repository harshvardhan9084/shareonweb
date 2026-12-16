'use client'

// Screen Info — answers "what is my screen resolution" with everything the
// browser will honestly say: the screen in CSS pixels, the window viewport,
// the device pixel ratio, the physical-pixel size behind them (the
// wallpaper-size hint), and the environment facts the navigator exposes —
// platform, languages, time zone, CPU cores, device memory, user agent.
//
// Hydration doctrine: the server render knows nothing about any device, so
// every value is read in a useEffect after mount. Before that the page shows
// a "reading your device…" skeleton line with placeholder dashes, and the
// server and client first renders agree byte for byte. resize,
// orientationchange and online/offline listeners keep the numbers live — an
// "updated hh:mm:ss" stamp makes the liveness visible. Nothing is stored,
// nothing is sent: no localStorage key, no network call anywhere.

import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

/** Every fact this page reports. All values are display-ready strings —
 *  they are read from the live browser, never computed at render time. */
interface ScreenFacts {
  screenCss: string
  dpr: string
  physical: string
  colorDepth: string
  viewport: string
  orientation: string
  touch: string
  online: string
  platform: string
  languages: string
  timezone: string
  cores: string
  memory: string
  userAgent: string
}

interface FactRow {
  key: keyof ScreenFacts
  label: string
  /** Wide rows (the user agent) break out of the row grid and wrap. */
  wide?: boolean
}

interface FactGroup {
  title: string
  rows: FactRow[]
  /** Small print shown at the bottom of the card (the wallpaper hint). */
  note?: string
}

// The report's shape is static, so the server can render the labels and card
// titles while every value stays a placeholder until the mount effect fills
// them in — that is what keeps SSR and the first client render identical.
const GROUPS: FactGroup[] = [
  {
    title: 'Screen',
    rows: [
      { key: 'screenCss', label: 'Screen resolution (CSS px)' },
      { key: 'dpr', label: 'Device pixel ratio' },
      { key: 'physical', label: 'Physical pixels' },
      { key: 'colorDepth', label: 'Color depth' },
    ],
    note: 'Physical pixels = screen resolution × DPR — the pixel size your wallpaper wants.',
  },
  {
    title: 'Browser window',
    rows: [
      { key: 'viewport', label: 'Viewport (window)' },
      { key: 'orientation', label: 'Orientation' },
      { key: 'touch', label: 'Touch input' },
      { key: 'online', label: 'Online' },
    ],
  },
  {
    title: 'Environment',
    rows: [
      { key: 'platform', label: 'Platform' },
      { key: 'languages', label: 'Languages' },
      { key: 'timezone', label: 'Time zone' },
      { key: 'cores', label: 'CPU cores' },
      { key: 'memory', label: 'Device memory' },
      { key: 'userAgent', label: 'User agent', wide: true },
    ],
  },
]

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** Local hh:mm:ss — the stamp under "Copy the report" that proves the page
 *  is live (manual formatting, so the shape is always HH:mm:ss). */
function hhmmss(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
}

/** Read every fact from the live browser. Called only after mount and from
 *  event handlers — never at render — so it can touch window and navigator
 *  freely. Missing optional APIs come back as "not exposed", honestly. */
function readFacts(): ScreenFacts {
  const nav = navigator
  const dpr = window.devicePixelRatio || 1
  // userAgentData (Chromium) and deviceMemory (Chromium, deliberately
  // coarse) are not in the standard DOM types — they are read through
  // narrow, explicit intersections instead of any.
  const uaData = (nav as Navigator & { userAgentData?: { platform: string } }).userAgentData
  const deviceMemory = (nav as Navigator & { deviceMemory?: number }).deviceMemory
  const cores = nav.hardwareConcurrency
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const portrait = window.matchMedia('(orientation: portrait)').matches
  const touchPoints = nav.maxTouchPoints
  return {
    screenCss: `${screen.width} × ${screen.height} px`,
    dpr: `${dpr}×`,
    physical: `${Math.round(screen.width * dpr)} × ${Math.round(screen.height * dpr)} px`,
    colorDepth: `${screen.colorDepth}-bit`,
    viewport: `${window.innerWidth} × ${window.innerHeight} px`,
    orientation: portrait ? 'portrait' : 'landscape',
    touch:
      coarse || 'ontouchstart' in window || touchPoints > 0
        ? `yes${touchPoints > 0 ? ` (${touchPoints} point${touchPoints === 1 ? '' : 's'})` : ''}`
        : 'no',
    online: nav.onLine ? 'yes' : 'no — offline',
    platform: uaData?.platform || nav.platform || 'not exposed',
    languages:
      (nav.languages && nav.languages.length > 0 ? nav.languages.join(', ') : nav.language) ||
      'not exposed',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'not exposed',
    cores: typeof cores === 'number' && cores > 0 ? String(cores) : 'not exposed',
    memory:
      typeof deviceMemory === 'number' && deviceMemory > 0
        ? `≥ ${deviceMemory} GB (bracketed)`
        : 'not exposed',
    userAgent: nav.userAgent || 'not exposed',
  }
}

export function ScreenInfoTool() {
  // null until the mount effect has read the device — the SSR-safe state.
  const [facts, setFacts] = useState<ScreenFacts | null>(null)
  const [stamp, setStamp] = useState('')
  const [copied, setCopied] = useState(false)

  // The one place device values are ever read: after mount, and again on
  // every resize / orientationchange / online / offline event, so the report
  // stays current with no polling. Listeners come off on unmount.
  useEffect(() => {
    const read = () => {
      setFacts(readFacts())
      setStamp(hhmmss(new Date()))
    }
    read()
    window.addEventListener('resize', read)
    window.addEventListener('orientationchange', read)
    window.addEventListener('online', read)
    window.addEventListener('offline', read)
    return () => {
      window.removeEventListener('resize', read)
      window.removeEventListener('orientationchange', read)
      window.removeEventListener('online', read)
      window.removeEventListener('offline', read)
    }
  }, [])

  async function copyReport() {
    if (!facts) return
    // The plain-text block is built from the same GROUPS the page renders,
    // so what you copy is exactly what you see — the two cannot drift.
    const lines: string[] = [`Screen Info — captured ${stamp}`]
    for (const group of GROUPS) {
      lines.push('')
      lines.push(group.title)
      for (const row of group.rows) lines.push(`  ${row.label}: ${facts[row.key]}`)
    }
    const ok = await copyWithFeedback(lines.join('\n'))
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">Your screen and browser, read live</h2>
            {/* Before mount this is the skeleton line; after mount it announces
                the live state (and later updates) to assistive tech. */}
            <p
              role="status"
              aria-live="polite"
              data-testid="screen-status"
              className={cn('mt-0.5 text-xs text-muted-foreground', !facts && 'animate-pulse')}
            >
              {facts
                ? 'Live — the numbers follow resizes, rotation, zoom and connection changes.'
                : 'Reading your device…'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span data-testid="screen-stamp" className="text-xs tabular-nums text-muted-foreground">
              {stamp ? `updated ${stamp}` : 'updated —'}
            </span>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => void copyReport()}
              disabled={!facts}
              data-testid="screen-copy"
            >
              {copied ? (
                <Check className="size-4 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy the report'}
            </Button>
          </div>
        </div>

        <div data-testid="screen-report" className="mt-4 max-h-96 overflow-y-auto pr-1">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {GROUPS.map((group) => (
              <section key={group.title} className="rounded-xl border bg-muted/30 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.title}
                </h3>
                <dl className="mt-2">
                  {group.rows.map((row) => (
                    <div
                      key={row.key}
                      className={cn(
                        'border-b border-border/60 py-1.5 last:border-0',
                        row.wide ? 'block space-y-1' : 'flex justify-between gap-4',
                      )}
                    >
                      <dt className={cn('shrink-0 text-muted-foreground', row.wide ? 'text-sm' : 'text-sm')}>
                        {row.label}
                      </dt>
                      <dd
                        title={facts?.[row.key]}
                        className={cn(
                          'font-mono text-xs leading-5 tabular-nums',
                          row.wide
                            ? 'break-all text-left'
                            : 'text-right',
                          !facts && 'text-muted-foreground',
                        )}
                      >
                        {facts ? facts[row.key] : '…'}
                      </dd>
                    </div>
                  ))}
                </dl>
                {group.note && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{group.note}</p>
                )}
              </section>
            ))}
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Honest limits: browser zoom is not directly readable — the gap between the viewport and the
          screen is the hint (zoom in and the viewport shrinks; zoom out and it grows). Device memory
          exists only in Chromium, and the browser rounds it to a coarse bracket, not an exact number.
          Platform and user-agent strings say only what the browser chooses to share — they can be
          overridden, and their spelling varies between browsers.
        </p>
      </div>

      <PrivacyStrip detail="Reads your screen and browser facts and shows them — that is all it does. Nothing is stored, nothing is sent, there is no localStorage key, and closing the tab erases the visit completely." />
    </div>
  )
}

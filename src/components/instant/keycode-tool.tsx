'use client'

// Key Code Reader — reads the real KeyboardEvent for any key press and shows
// what the browser actually saw: key, code, keyCode (labeled deprecated, kept
// for the internet's old snippets), location, modifiers, repeat, isComposing.
// A copyable log keeps the last twenty presses for comparing keyboards.
//
// Capture mode is OFF by default: with it on, the tool calls preventDefault()
// so Tab, space and quote reach the log instead of moving focus — and the
// page states plainly which combinations stay browser-reserved no matter
// what (Ctrl+T, Cmd+W and friends never reach any web page).
//
// Hydration doctrine: no event exists before mount, so the SSR render shows
// the idle panel and the first client render matches it byte for byte.

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

const LOCATION_NAMES = ['standard', 'left', 'right', 'numpad'] as const
const LOG_LIMIT = 20

interface KeySnapshot {
  key: string
  code: string
  keyCode: number
  location: string
  chord: string
  ctrl: boolean
  alt: boolean
  shift: boolean
  meta: boolean
  repeat: boolean
  composing: boolean
  capsLock: boolean | null
  stamp: string
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** Local hh:mm:ss, manual formatting so the shape never depends on locale. */
function hhmmss(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
}

function readEvent(e: KeyboardEvent): KeySnapshot {
  const caps = e.getModifierState?.('CapsLock')
  const platform = navigator.platform || ''
  const metaName = /mac/i.test(platform) ? 'Cmd' : 'Meta'
  const parts: string[] = []
  if (e.ctrlKey) parts.push('Ctrl')
  if (e.altKey) parts.push('Alt')
  if (e.shiftKey) parts.push('Shift')
  if (e.metaKey) parts.push(metaName)
  parts.push(e.key === ' ' ? 'Space' : e.key)
  return {
    key: e.key === ' ' ? 'Space' : e.key,
    code: e.code || 'not exposed',
    keyCode: e.keyCode,
    location: LOCATION_NAMES[e.location] ?? `location ${e.location}`,
    chord: parts.join('+'),
    ctrl: e.ctrlKey,
    alt: e.altKey,
    shift: e.shiftKey,
    meta: e.metaKey,
    repeat: e.repeat,
    composing: e.isComposing,
    capsLock: typeof caps === 'boolean' ? caps : null,
    stamp: hhmmss(new Date()),
  }
}

const FIELD_ROWS: Array<{ key: keyof KeySnapshot; label: string; note?: string }> = [
  { key: 'key', label: 'key', note: 'what the browser prints — layout- and modifiers-aware' },
  { key: 'code', label: 'code', note: 'the physical key on a US reference layout' },
  { key: 'keyCode', label: 'keyCode', note: 'deprecated, kept for the old snippets' },
  { key: 'location', label: 'location' },
  { key: 'chord', label: 'combination' },
  { key: 'repeat', label: 'held down (repeat)' },
  { key: 'composing', label: 'IME composing' },
  { key: 'capsLock', label: 'CapsLock', note: 'where the browser reports it' },
]

export function KeyCodeTool() {
  const [last, setLast] = useState<KeySnapshot | null>(null)
  const [log, setLog] = useState<KeySnapshot[]>([])
  const [capture, setCapture] = useState(false)
  const [copied, setCopied] = useState(false)
  const [listening, setListening] = useState(false)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // The log always records what the browser delivered. In capture mode
      // the default action is swallowed so Tab/space/quote reach the panel
      // instead of jumping focus; browser-reserved combos never arrive here
      // at all, and the copy below says so.
      if (capture) e.preventDefault()
      const snap = readEvent(e)
      setLast(snap)
      setLog((prev) => [snap, ...prev].slice(0, LOG_LIMIT))
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [capture])

  async function copyLog() {
    const lines = log.map((s) => `${s.stamp}  key=${s.key}  code=${s.code}  keyCode=${s.keyCode}  ${s.chord}`)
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
            <h2 className="text-sm font-semibold">Press any key — the page reports what the browser saw</h2>
            <p
              role="status"
              aria-live="polite"
              className={cn('mt-0.5 text-xs text-muted-foreground', !last && 'animate-pulse')}
              data-testid="key-status"
            >
              {last ? 'Listening — press another key, the panel keeps up.' : 'Waiting for the first key press. Click anywhere on the page, then type.'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="flex items-center gap-2">
              <Switch id="kc-capture" checked={capture} onCheckedChange={setCapture} />
              <Label htmlFor="kc-capture" className="cursor-pointer">
                capture mode
              </Label>
            </span>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => {
                setLog([])
                setLast(null)
              }}
              data-testid="key-clear"
            >
              <X className="size-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        </div>

        {capture && !last && (
          <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
            Capture mode is on: the page swallows the normal action of every key it receives, so Tab, space and quote land in the log instead of moving focus. Switch it off when you are done.
          </p>
        )}

        <div ref={panel} tabIndex={-1} className="mt-4" data-testid="key-panel">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {FIELD_ROWS.map((row) => {
              const value = last ? last[row.key] : null
              const display =
                value === null || value === undefined
                  ? '…'
                  : typeof value === 'boolean'
                    ? value
                      ? 'yes'
                      : 'no'
                    : String(value)
              return (
                <div key={row.key} className="rounded-lg border bg-muted/30 px-3 py-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{row.label}</p>
                  <p className="mt-0.5 break-all font-mono text-sm text-foreground/90" data-testid={`key-${row.key}`}>
                    {display}
                  </p>
                  {row.note && <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{row.note}</p>}
                </div>
              )
            })}
            <div className="rounded-lg border bg-muted/30 px-3 py-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Modifiers held</p>
              <p className="mt-0.5 font-mono text-sm text-foreground/90" data-testid="key-mods">
                {last
                  ? [
                      last.ctrl ? 'Ctrl' : null,
                      last.alt ? 'Alt' : null,
                      last.shift ? 'Shift' : null,
                      last.meta ? (navigator.platform && /mac/i.test(navigator.platform) ? 'Cmd' : 'Meta') : null,
                    ]
                      .filter(Boolean)
                      .join(' + ') || 'none'
                  : '…'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Log — the last {LOG_LIMIT} presses
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[36px]"
              onClick={() => void copyLog()}
              disabled={log.length === 0}
              data-testid="key-copy"
            >
              {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy the log'}
            </Button>
          </div>
          <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border" data-testid="key-log">
            {log.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                Nothing yet. The log fills as you press keys and clears with the tab.
              </p>
            ) : (
              <ul className="divide-y divide-border/50">
                {log.map((s, i) => (
                  <li key={`${s.stamp}-${i}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-1.5 font-mono text-[11px]">
                    <span className="text-muted-foreground">{s.stamp}</span>
                    <span className="font-semibold text-foreground/90">{s.chord}</span>
                    <span className="text-muted-foreground">
                      key={s.key} code={s.code} keyCode={s.keyCode}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Honest limits: some combinations never reach any web page — the browser keeps Ctrl+T, Ctrl+W, Cmd+W and friends for itself, so they cannot appear here, capture mode or not. The key value follows your active keyboard layout while code follows the physical US layout, so a French AZERTY pressing the key labelled A reports key=Q with code=KeyA, which is exactly what the two fields are for. keyCode is the deprecated legacy number, shown because half the internet’s old snippets ask for it; new code should read key and code. IME composition (typing Japanese or Chinese through an input method) shows composing=yes and the key field carries the intermediate value the IME reports.
        </p>
      </div>

      <PrivacyStrip detail="Reads keyboard events inside this tab and shows them — that is all it does. The log lives in memory only: no localStorage key, nothing sent anywhere, gone when the tab closes." />
    </div>
  )
}

'use client'

// Screen Light — turn the whole display into one flat color: pure white as a
// soft box for video calls, reading and tracing; warm amber as a night lamp;
// black for OLED checks; red / green / blue for dead-pixel and backlight-
// uniformity sweeps; or any custom hex from the picker. The setup screen
// keeps every control reachable; the light itself is a fixed overlay that
// shows nothing but the color — tap or arrow through the presets to sweep,
// F toggles the browser's full screen, Esc always brings you back, and an
// optional timer closes the lamp by itself. Works offline, nothing is sent:
// the light is this tab painting a color, nothing more.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Lightbulb } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { toast } from 'sonner'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

interface Preset {
  name: string
  hex: string
}

const PRESETS: Preset[] = [
  { name: 'White', hex: '#ffffff' },
  { name: 'Warm', hex: '#ffd9a3' },
  { name: 'Black', hex: '#000000' },
  { name: 'Red', hex: '#ff0000' },
  { name: 'Green', hex: '#00ff00' },
  { name: 'Blue', hex: '#0000ff' },
]

const TIMER_OPTIONS = [0, 5, 15, 30, 60]

/** Accept #rgb or #rrggbb (leading # optional) and normalize to lowercase
 *  #rrggbb; null when the text is not a color. */
function normalizeHex(raw: string): string | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw.trim())
  if (!match) return null
  const hex = match[1].toLowerCase()
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
  return `#${full}`
}

/** The next preset in cycle order from a given color. A custom color that
 *  matches no preset re-enters the cycle at its ends: right from White,
 *  left from Blue. */
function cycleColor(hex: string, dir: 1 | -1): string {
  const idx = PRESETS.findIndex((p) => p.hex === hex)
  if (idx === -1) return dir === 1 ? PRESETS[0].hex : PRESETS[PRESETS.length - 1].hex
  return PRESETS[(idx + dir + PRESETS.length) % PRESETS.length].hex
}

export function ScreenLightTool() {
  const [color, setColor] = useState('#ffffff')
  // The hex text field's draft is kept in sync at every mutation point
  // (swatch, picker, valid hex typing, preset cycling) rather than by a
  // sync effect — setState never runs synchronously inside an effect body.
  const [hexDraft, setHexDraft] = useState('#ffffff')
  const [brightness, setBrightness] = useState(100)
  // 0 = off; otherwise minutes until the light closes itself.
  const [timerMinutes, setTimerMinutes] = useState(0)
  const [active, setActive] = useState(false)
  // Fullscreen capability and the document's fullscreen state are probed
  // after mount (the deferred-probe pattern): these pages are
  // server-rendered, and a render-time check would mismatch.
  const [canFullscreen, setCanFullscreen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const overlayRef = useRef<HTMLDivElement>(null)
  const goButtonRef = useRef<HTMLButtonElement>(null)

  const hexInvalid = normalizeHex(hexDraft) === null

  const applyColor = useCallback((hex: string) => {
    setColor(hex)
    setHexDraft(hex)
  }, [])

  const stepPreset = useCallback(
    (dir: 1 | -1) => {
      applyColor(cycleColor(color, dir))
    },
    [applyColor, color],
  )

  const exitLight = useCallback(() => {
    setActive(false)
    // "Esc brings you back" means the regular page — if the light session
    // (or the user) put the document in full screen, undo that too.
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    goButtonRef.current?.focus()
  }, [])

  const enterLight = useCallback(() => {
    setActive(true)
    if (canFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    }
  }, [canFullscreen])

  // Hand keyboard focus to the light once it exists, so Tab continues from
  // the overlay instead of the controls now hidden behind it. Deferred with
  // a timeout so the overlay is mounted before focus() runs.
  useEffect(() => {
    if (!active) return
    const t = window.setTimeout(() => overlayRef.current?.focus(), 0)
    return () => window.clearTimeout(t)
  }, [active])

  // Probe fullscreen support and sync the document's fullscreen state once,
  // after mount — never synchronously in the effect body.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setCanFullscreen(
        typeof document !== 'undefined' &&
          typeof document.documentElement.requestFullscreen === 'function',
      )
      setIsFullscreen(!!document.fullscreenElement)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Keep isFullscreen honest when the browser enters or leaves full screen
  // by any other path (native Esc, F11, browser menu).
  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  // Light-mode keys, document-level so they work however focus landed here:
  // Esc exits, arrows sweep the presets, F toggles full screen.
  useEffect(() => {
    if (!active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return
      if (e.key === 'Escape') {
        e.preventDefault()
        exitLight()
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        stepPreset(e.key === 'ArrowRight' ? 1 : -1)
        return
      }
      if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
        else document.documentElement.requestFullscreen().catch(() => {})
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [active, exitLight, stepPreset])

  // Auto-close timer. The deadline lives outside React state; a 1 s interval
  // checks it and closes the light when it passes. setState only ever runs
  // from the interval callback — never synchronously in the effect body.
  useEffect(() => {
    if (!active || timerMinutes === 0) return
    const deadline = Date.now() + timerMinutes * 60_000
    const id = window.setInterval(() => {
      if (Date.now() < deadline) return
      toast.info(`Timer ended — the light closed itself after ${timerMinutes} minutes.`)
      exitLight()
    }, 1000)
    return () => window.clearInterval(id)
  }, [active, timerMinutes, exitLight])

  // Leaving the page entirely should also leave full screen — the light is
  // gone, and a stranded fullscreen would surprise the next page.
  useEffect(() => {
    return () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <p id="screen-light-colors-label" className="text-sm font-medium">
          Color presets
        </p>
        <div
          role="group"
          aria-labelledby="screen-light-colors-label"
          className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6"
        >
          {PRESETS.map((p) => (
            <button
              key={p.hex}
              type="button"
              data-testid={`screen-light-preset-${p.name.toLowerCase()}`}
              onClick={() => applyColor(p.hex)}
              aria-pressed={color === p.hex}
              className={cn(
                'flex h-16 flex-col items-center justify-center gap-1.5 rounded-lg border p-1 transition-colors',
                color === p.hex ? 'border-primary ring-2 ring-primary' : 'hover:bg-muted',
              )}
            >
              <span
                aria-hidden="true"
                className="h-7 w-full max-w-12 rounded-md border border-border/60"
                style={{ backgroundColor: p.hex }}
              />
              <span className="text-xs font-medium">{p.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-4">
          <Label htmlFor="screen-light-hex">Custom color</Label>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="color"
              aria-label="Custom color picker"
              data-testid="screen-light-picker"
              value={color}
              onChange={(e) => applyColor(e.target.value)}
              className="size-11 shrink-0 cursor-pointer rounded-md border bg-card p-1"
            />
            <Input
              id="screen-light-hex"
              data-testid="screen-light-hex"
              value={hexDraft}
              onChange={(e) => {
                const raw = e.target.value
                setHexDraft(raw)
                const normalized = normalizeHex(raw)
                if (normalized) setColor(normalized)
              }}
              aria-invalid={hexInvalid}
              aria-describedby="screen-light-hex-hint"
              placeholder="#ffcc00"
              maxLength={7}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="w-36 font-mono"
            />
          </div>
          <p
            id="screen-light-hex-hint"
            className={cn('mt-1.5 text-xs', hexInvalid ? 'text-destructive' : 'text-muted-foreground')}
          >
            {hexInvalid
              ? 'That is not a color — use #rgb or #rrggbb. The light keeps the last valid color.'
              : 'Hex format #rgb or #rrggbb — the picker and the text stay in sync.'}
          </p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="screen-light-brightness">Brightness — {brightness}%</Label>
            <Slider
              id="screen-light-brightness"
              data-testid="screen-light-brightness"
              aria-label="Brightness"
              min={20}
              max={100}
              step={1}
              value={[brightness]}
              onValueChange={([v]) => setBrightness(v)}
              className="mt-3"
            />
          </div>
          <div>
            <Label htmlFor="screen-light-timer">Auto-close timer</Label>
            <Select value={String(timerMinutes)} onValueChange={(v) => setTimerMinutes(Number(v))}>
              <SelectTrigger
                id="screen-light-timer"
                data-testid="screen-light-timer"
                aria-label="Auto-close timer"
                className="mt-2 w-full sm:w-44"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMER_OPTIONS.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {m === 0 ? 'Off' : `${m} minutes`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {timerMinutes === 0
                ? 'Stays on until you press Esc.'
                : `Closes itself after ${timerMinutes} minutes.`}
            </p>
          </div>
        </div>

        <div className="mt-5 border-t pt-4">
          <Button
            ref={goButtonRef}
            type="button"
            data-testid="screen-light-go"
            onClick={enterLight}
            className="h-11 w-full text-base sm:w-auto sm:min-w-72"
          >
            <Lightbulb className="size-4" aria-hidden="true" />
            {canFullscreen && !isFullscreen ? 'Go full screen' : 'Turn on the light'}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            {canFullscreen
              ? 'F toggles full screen. Esc brings you back. The screen itself shows nothing but light.'
              : 'Esc brings you back. The screen itself shows nothing but light. This browser does not offer full screen, so the light fills the tab instead.'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            While the light is on, tap or click it — or press ArrowLeft / ArrowRight — to step through the
            presets, which is what you want for dead-pixel sweeps.
          </p>
        </div>
      </div>

      {active && (
        <div className="fixed inset-0 z-50" data-testid="screen-light-overlay">
          <div
            ref={overlayRef}
            role="button"
            tabIndex={0}
            aria-label="Screen light. Click, or press Enter, to cycle the color presets. Escape exits."
            onClick={() => stepPreset(1)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                stepPreset(1)
              }
            }}
            className="absolute inset-0 cursor-pointer select-none outline-none"
            style={{ backgroundColor: color }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ backgroundColor: '#000000', opacity: (100 - brightness) / 100 }}
            />
          </div>
          <p role="status" className="sr-only">
            Screen light on. Press Escape to exit.
          </p>
        </div>
      )}

      <PrivacyStrip detail="Works offline, nothing is sent: the light is just this tab painting a color — no account, no upload, no network call." />
      <p className="text-xs text-muted-foreground">
        The light is this tab rendering a color — it cannot change your device's backlight brightness.
      </p>
    </div>
  )
}

'use client'

// Screen Light — turn the whole display into one flat color: pure white as a
// soft box for video calls, reading and tracing; warm amber as a night lamp;
// black for OLED checks; red / green / blue for dead-pixel and backlight-
// uniformity sweeps; or any custom hex from the picker. The setup screen
// keeps every control reachable; the light itself is a fixed overlay that
// shows nothing but the color — tap or arrow through the presets to sweep,
// F toggles the browser's full screen, Esc always brings you back, an
// optional timer closes the lamp by itself, and an optional strobe flashes
// the color against black at 1-10 flashes per second (cautioned for
// photosensitive people). Works offline, nothing is sent: the light is this
// tab painting a color, nothing more.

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
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

interface Preset {
  name: string
  hex: string
}

// Light preferences persist under sow-screenlight-settings-v1: the color,
// the hex draft, brightness, the auto-close timer and the strobe settings —
// reopening the lamp restores the same light. A color choice is not a
// secret. The ON/OFF SESSION ITSELF IS NEVER RESTORED: a light that turns
// itself on over the user's shoulder after a reload would be hostile.
// (There is no separate color-temperature control — warmth lives in the
// preset colors.)

const PRESETS: Preset[] = [
  { name: 'White', hex: '#ffffff' },
  { name: 'Warm', hex: '#ffd9a3' },
  { name: 'Black', hex: '#000000' },
  { name: 'Red', hex: '#ff0000' },
  { name: 'Green', hex: '#00ff00' },
  { name: 'Blue', hex: '#0000ff' },
]

const TIMER_OPTIONS = [0, 5, 15, 30, 60]

const DEFAULTS = {
  color: '#ffffff',
  hexDraft: '#ffffff',
  brightness: 100,
  timerMinutes: 0,
  strobe: false,
  strobeHz: 4,
}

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
  const [settings, set] = useToolSettings('screenlight', DEFAULTS)
  const { color, brightness, timerMinutes, strobe, strobeHz } = settings
  // The hex text field's draft is persisted too (it is part of the last
  // choice); it is kept in sync at every mutation point (swatch, picker,
  // valid hex typing, preset cycling) rather than by a sync effect —
  // setState never runs synchronously inside an effect body.
  const hexDraft = settings.hexDraft
  const [active, setActive] = useState(false)
  // Strobe: when on, the overlay alternates the current color with black at
  // strobeHz flashes per second; strobeOn is which phase it is in right now.
  const [strobeOn, setStrobeOn] = useState(false)
  // Fullscreen capability and the document's fullscreen state are probed
  // after mount (the deferred-probe pattern): these pages are
  // server-rendered, and a render-time check would mismatch.
  const [canFullscreen, setCanFullscreen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const overlayRef = useRef<HTMLDivElement>(null)
  const goButtonRef = useRef<HTMLButtonElement>(null)

  const hexInvalid = normalizeHex(hexDraft) === null

  const applyColor = useCallback((hex: string) => {
    set({ color: hex, hexDraft: hex })
  }, [set])

  const stepPreset = useCallback(
    (dir: 1 | -1) => {
      applyColor(cycleColor(color, dir))
    },
    [applyColor, color],
  )

  const exitLight = useCallback(() => {
    setActive(false)
    // end the strobe phase with the session — the interval's cleanup runs on
    // this path too, and a re-entered light starts on the color, not mid-flash
    setStrobeOn(false)
    // "Esc brings you back" means the regular page — if the light session
    // (or the user) put the document in full screen, undo that too.
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    // Focus lands on the next frame: this commit still carries inert on the
    // setup card, and a synchronous focus() would be refused by the browser.
    requestAnimationFrame(() => goButtonRef.current?.focus())
  }, [])

  const enterLight = useCallback(() => {
    setActive(true)
    // a fresh session always starts on the color, never mid-flash
    setStrobeOn(false)
    if (canFullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    }
  }, [canFullscreen])

  // Turning strobe off ends the black phase immediately, so the plain color
  // and the brightness dimmer resume without waiting for a timer tick.
  const toggleStrobe = useCallback((on: boolean) => {
    set({ strobe: on })
    if (!on) setStrobeOn(false)
  }, [set])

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
      toast.info(`Timer ended. The light closed itself after ${timerMinutes} minutes.`)
      exitLight()
    }, 1000)
    return () => window.clearInterval(id)
  }, [active, timerMinutes, exitLight])

  // Strobe: alternate the overlay between the current color and black at the
  // chosen rate — strobeOn flips every half-period, so strobeHz full flashes
  // happen per second. The interval lives only while the light is on and
  // strobing, and its cleanup runs on every path that ends the session (Esc,
  // the auto-close timer, unmount) plus when the rate changes; tapping and
  // arrow sweeps keep working underneath it. setState runs only from the
  // interval callback, never synchronously in the effect body.
  useEffect(() => {
    if (!active || !strobe) return
    const id = window.setInterval(() => setStrobeOn((v) => !v), Math.max(1, Math.round(500 / strobeHz)))
    return () => window.clearInterval(id)
  }, [active, strobe, strobeHz])

  // Leaving the page entirely should also leave full screen — the light is
  // gone, and a stranded fullscreen would surprise the next page.
  useEffect(() => {
    return () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])

  return (
    <div className="space-y-4">
      {/* While the light covers the page, the setup controls must not stay
          tabbable behind the fixed overlay: inert pulls this whole card out
          of the tab order and pointer/AT interaction until the light exits.
          React 19 supports the boolean inert prop; Escape still works because
          the light's keys are document-level. */}
      <div className="rounded-xl border bg-card p-4 sm:p-5" inert={active || undefined}>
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
                const normalized = normalizeHex(raw)
                set({ hexDraft: raw, ...(normalized ? { color: normalized } : {}) })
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
              ? 'That is not a color; use #rgb or #rrggbb. The light keeps the last valid color.'
              : 'Hex format #rgb or #rrggbb: the picker and the text stay in sync.'}
          </p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            {/* Neither Slider can take an html-associable id: Radix puts it on
                the root span, which is not labelable, so the old htmlFor
                pairing did nothing. The thumbs carry aria-labels instead. */}
            <Label>Brightness: {brightness}%</Label>
            <Slider
              data-testid="screen-light-brightness"
              aria-label="Brightness"
              min={20}
              max={100}
              step={1}
              value={[brightness]}
              onValueChange={([v]) => set({ brightness: v })}
              className="mt-3"
            />
          </div>
          <div>
            <Label htmlFor="screen-light-timer">Auto-close timer</Label>
            <Select value={String(timerMinutes)} onValueChange={(v) => set({ timerMinutes: Number(v) })}>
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

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="flex min-h-11 items-center gap-2.5 text-sm">
              <Switch
                checked={strobe}
                onCheckedChange={toggleStrobe}
                aria-label="Strobe (flashing)"
                data-testid="screen-light-strobe"
              />
              Strobe (flashing)
            </label>
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
              Flashing light. Skip this around photosensitive people.
            </p>
          </div>
          <div>
            <Label>Strobe rate: {strobeHz} flashes/s</Label>
            <Slider
              data-testid="screen-light-strobe-hz"
              aria-label="Strobe rate"
              min={1}
              max={10}
              step={1}
              value={[strobeHz]}
              onValueChange={([v]) => set({ strobeHz: v })}
              className="mt-3"
            />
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
            While the light is on, tap or click it (or press ArrowLeft / ArrowRight) to step through the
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
            style={{ backgroundColor: strobe && strobeOn ? 'var(--stage-deep)' : color }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ backgroundColor: 'var(--stage-deep)', opacity: strobe ? 0 : (100 - brightness) / 100 }}
            />
          </div>
          <p role="status" className="sr-only">
            {strobe
              ? `Screen light on, flashing ${strobeHz} times per second. Press Escape to exit.`
              : 'Screen light on. Press Escape to exit.'}
          </p>
        </div>
      )}

      <PrivacyStrip detail="Works offline, nothing is sent: the light is just this tab painting a color. Your color, brightness, timer and strobe choices are saved only in this browser (sow-screenlight-settings-v1), and the light itself never turns back on by itself after a reload." />
      <p className="text-xs text-muted-foreground">
        The light is this tab rendering a color. It cannot change your device's backlight brightness.
      </p>
    </div>
  )
}

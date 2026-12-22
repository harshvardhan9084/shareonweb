'use client'

// Contrast checker: two colors in, one WCAG contrast ratio out. The ratio
// comes from the published relative-luminance formula — channels linearized,
// then 0.2126R + 0.7152G + 0.0722B — and the two luminances are printed
// beside the score so the math can be checked rather than trusted. Four
// verdict badges land against the thresholds that matter: AA normal 4.5:1,
// AAA normal 7:1, AA large 3:1, and UI components & icons 3:1, while a live
// sample block renders the pair on real text and fake UI so the verdict is
// read on elements, not on a number alone. Alpha is deliberately
// unsupported: a semi-transparent pair resolves to a different solid color
// depending on what sits underneath it, and scoring a color you are not
// actually shipping would be a lie with decimals. Nothing is stored —
// reload resets the panel, because the pair belongs to the moment.

import { useState } from 'react'
import { ArrowUpDown, Eraser } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Rgb = { r: number; g: number; b: number }

const DEFAULTS = { fg: '#0e3a30', bg: '#f2f9fb' }

const HEX = /^[0-9a-fA-F]+$/

/** "abc" or "aabbcc", with or without the # — a string return is the refusal
 *  reason, named for the problem. Parsed channels are 0–255 by construction. */
function parseHex(raw: string): Rgb | string {
  const v = raw.trim().replace(/^#/, '')
  if (v.length === 3 && HEX.test(v)) {
    const c = (i: number) => parseInt(v[i] + v[i], 16)
    return { r: c(0), g: c(1), b: c(2) }
  }
  if (v.length === 6 && HEX.test(v)) {
    return {
      r: parseInt(v.slice(0, 2), 16),
      g: parseInt(v.slice(2, 4), 16),
      b: parseInt(v.slice(4, 6), 16),
    }
  }
  if (v.length === 3 || v.length === 6) return `"${raw.trim()}" mixes non-hex characters — use 0–9 and a–f`
  return `6 hex digits after the # (or 3), got "${v === '' ? 'nothing' : v}"`
}

/** WCAG relative luminance: linearize each channel, then the published weights. */
function luminance(c: Rgb): number {
  const lin = (ch: number): number => {
    const s = ch / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
}

function toHex(c: Rgb): string {
  return '#' + [c.r, c.g, c.b].map((x) => x.toString(16).padStart(2, '0')).join('')
}

/** Ratio plus the parts it came from, so the page can print the math beside it. */
function evaluate(fg: Rgb, bg: Rgb) {
  const lf = luminance(fg)
  const lb = luminance(bg)
  const hi = Math.max(lf, lb)
  const lo = Math.min(lf, lb)
  return { lf, lb, hi, lo, ratio: (hi + 0.05) / (lo + 0.05), fgHex: toHex(fg), bgHex: toHex(bg) }
}

const VERDICTS = [
  { id: 'verdict-aa', name: 'AA normal', min: 4.5, label: '4.5', note: 'body text — the legal floor' },
  { id: 'verdict-aaa', name: 'AAA normal', min: 7, label: '7', note: 'enhanced — long-form reading' },
  { id: 'verdict-large', name: 'AA large', min: 3, label: '3', note: '18pt+, or 14pt bold' },
  { id: 'verdict-ui', name: 'UI & icons', min: 3, label: '3', note: 'buttons, borders, glyphs' },
] as const

function ColorRow(props: { id: string; label: string; value: string; set: (v: string) => void; parsed: Rgb | string }) {
  const { id, label, value, set, parsed } = props
  return (
    <div className="space-y-1.5">
      <Label htmlFor={`cc-${id}`}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={`cc-${id}`}
          type="text"
          inputMode="text"
          value={value}
          onChange={(e) => set(e.target.value)}
          aria-invalid={typeof parsed === 'string'}
          className="flex-1 font-mono"
        />
        <input
          type="color"
          aria-label={`${label} — picker`}
          value={typeof parsed === 'string' ? '#000000' : toHex(parsed)}
          onChange={(e) => set(e.target.value)}
          className="size-9 shrink-0 cursor-pointer rounded-md border p-1"
        />
      </div>
      {typeof parsed === 'string' && <p className="text-xs text-destructive">{parsed}</p>}
    </div>
  )
}

export function ContrastCheckerTool() {
  const [fg, setFg] = useState(DEFAULTS.fg)
  const [bg, setBg] = useState(DEFAULTS.bg)

  const fgParsed = parseHex(fg)
  const bgParsed = parseHex(bg)
  const pair =
    typeof fgParsed === 'string' || typeof bgParsed === 'string' ? null : { fg: fgParsed, bg: bgParsed }
  const result = pair ? evaluate(pair.fg, pair.bg) : null

  const swap = () => {
    setFg(bg)
    setBg(fg)
  }
  const clearAll = () => {
    setFg(DEFAULTS.fg)
    setBg(DEFAULTS.bg)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button type="button" variant="ghost" size="sm" onClick={swap}>
          <ArrowUpDown className="size-3.5" aria-hidden="true" /> Swap colors
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ColorRow id="fg" label="Foreground (text)" value={fg} set={setFg} parsed={fgParsed} />
        <ColorRow id="bg" label="Background" value={bg} set={setBg} parsed={bgParsed} />
      </div>

      <div className="space-y-3" aria-live="polite">
        {result ? (
          <>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Contrast ratio</p>
              <p data-testid="contrast-ratio" className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
                {result.ratio.toFixed(2)}:1
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">The math</span> — relative luminance L = 0.2126R +
                0.7152G + 0.0722B over linearized channels: foreground {result.lf.toFixed(4)}, background{' '}
                {result.lb.toFixed(4)}; ratio = ({result.hi.toFixed(4)} + 0.05) ÷ ({result.lo.toFixed(4)} + 0.05) ={' '}
                {result.ratio.toFixed(2)}:1.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {VERDICTS.map((v) => {
                const pass = result.ratio >= v.min
                return (
                  <div key={v.id} className="rounded-xl border bg-card p-4">
                    <Badge
                      data-testid={v.id}
                      variant="outline"
                      className={
                        pass
                          ? 'border-primary/40 bg-primary/10 text-primary'
                          : 'border bg-muted text-muted-foreground'
                      }
                    >
                      {v.name} — {v.label}:1 · {pass ? 'Pass' : 'Fail'}
                    </Badge>
                    <p className="mt-2 text-xs text-muted-foreground">{v.note}</p>
                  </div>
                )
              })}
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">The pair on real elements</p>
              <div
                className="mt-2 space-y-3 rounded-xl border p-5"
                style={{ backgroundColor: result.bgHex, color: result.fgHex }}
              >
                <p className="text-2xl font-semibold">Large text earns its leniency</p>
                <p className="text-sm leading-relaxed">
                  Body-size copy is where contrast quietly fails: thin strokes and antialiasing eat the margin a
                  headline never misses. If these sentences read cleanly and the badges above say Pass, the pair is
                  fit for real content — not just for a demo card.
                </p>
                <div className="flex items-center gap-3">
                  <span
                    className="rounded-md border px-3 py-1.5 text-xs font-medium"
                    style={{ borderColor: 'currentColor' }}
                  >
                    Fake button
                  </span>
                  <span className="size-4 rounded-full" style={{ backgroundColor: 'currentColor' }} aria-hidden="true" />
                  <span className="text-xs">UI pieces score at 3:1</span>
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            The numbers wait for two valid hex colors — the reason each refusal happened is named under its own
            field, because scoring a color that does not parse would be worse than no score at all.
          </p>
        )}
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Alpha is not supported on purpose: a semi-transparent pair resolves to a different solid color depending on
        what sits underneath it, so an honest score would need your real backdrop — flattening the stack is a
        decision this tool refuses to make silently. And WCAG is a floor for readable text, not a style award: a
        pair can clear 7:1 and still look muddy, or miss 4.5:1 and survive on large, bold, well-set type.
      </p>

      <PrivacyStrip detail="The luminance math is hand-written and runs in this tab per keystroke — no library, no network, no storage. Reload resets both colors; nothing about your palette is remembered anywhere." />
    </div>
  )
}

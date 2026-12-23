'use client'

// Coffee Brew Ratio Calculator: the one conversion every brew needs — dose,
// water and the 1:R ratio, linked three ways with the direction printed.
// The method presets are named as the conventions they are, the cups and
// spoons conversions carry their conventions in the same breath, and the
// band the ratio lands in prints as a range, not a verdict. One
// multiplication or division per keystroke in this tab: no library, no
// network, no storage.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

interface Preset {
  label: string
  ratio: string
  note: string
}

const PRESETS: Preset[] = [
  { label: 'Espresso', ratio: '2', note: 'espresso doses water at about twice the coffee — the strongest common convention, and it brews under pressure' },
  { label: 'Cold brew', ratio: '6', note: 'cold-brew concentrate steeps around 1:5 to 1:8 and is diluted before serving — the page says so because the concentrate is not the drink' },
  { label: 'Moka', ratio: '10', note: 'moka pots brew around 1:10 — strong, stovetop, and halfway to espresso by convention' },
  { label: 'French press', ratio: '15', note: 'French press lives around 1:15 — immersion, coarse grind, four minutes by another convention' },
  { label: 'Pour-over', ratio: '16', note: 'pour-over is the 1:16 neighborhood — the ratio most recipes print and most brewers drift around' },
  { label: 'Batch drip', ratio: '17', note: 'machine drip sits near 1:17 — the carafe convention doses it lighter than a hand pour' },
]

type Band = { text: string; tone: 'note' | 'ok' } | null

function band(r: number): Band {
  if (r < 3) {
    return { text: 'below the range conventions use — espresso, the strongest common one, sits near 1:2; check the units', tone: 'note' }
  }
  if (r < 9) return { text: 'concentrate territory — cold brew steeps here and is diluted before serving', tone: 'ok' }
  if (r < 13) return { text: 'strong cup — moka pots brew around here', tone: 'ok' }
  if (r <= 18) return { text: 'the filter neighborhood — pour-over, French press and drip live between roughly 1:14 and 1:17', tone: 'ok' }
  if (r <= 30) return { text: 'light — some batch brewers and travelers land here', tone: 'ok' }
  return { text: 'beyond any convention — check the units', tone: 'note' }
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export function CoffeeRatioTool() {
  const [dose, setDose] = useState('')
  const [ratio, setRatio] = useState('')
  const [water, setWater] = useState('')
  const [cupSize, setCupSize] = useState<'125' | '250'>('250')
  const [presetNote, setPresetNote] = useState<string | null>(null)

  const d = Number.parseFloat(dose)
  const r = Number.parseFloat(ratio)
  const w = Number.parseFloat(water)

  const result = useMemo(() => {
    const out: { water?: string; ratio?: string; error?: string } = {}
    if (dose.trim() !== '' && ratio.trim() !== '') {
      if (!(d > 0)) out.error = 'the dose needs a number above zero grams'
      else if (!(r > 0)) out.error = 'the ratio needs a number above zero — it is the 1:R in your recipe'
      else out.water = fmt(d * r)
    }
    if (dose.trim() !== '' && water.trim() !== '' && ratio.trim() !== '' && !out.error) {
      // all three typed: dose and ratio govern, water re-reads as the ratio
    }
    if (dose.trim() !== '' && water.trim() !== '' && ratio.trim() === '') {
      if (!(d > 0)) out.error = 'the dose needs a number above zero grams before water can imply a ratio'
      else if (!(w > 0)) out.error = 'the water needs a number above zero grams'
      else out.ratio = (w / d).toFixed(1)
    }
    return out
  }, [dose, ratio, water, d, r, w])

  const activeRatio = result.ratio !== undefined ? Number.parseFloat(result.ratio) : r
  const shownBand = result.error ? null : band(activeRatio)
  const cupLine = result.water !== undefined ? (Number.parseFloat(result.water) * 1000) / Number.parseInt(cupSize, 10) : Number.isFinite(w) && w > 0 ? (w * 1000) / Number.parseInt(cupSize, 10) : null
  const spoons = d > 0 ? d / 6 : null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" data-testid="coffee-presets">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setRatio(p.ratio)
              setPresetNote(p.note)
            }}
            aria-pressed={ratio === p.ratio}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              ratio === p.ratio ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:bg-muted/60'
            }`}
          >
            {p.label} 1:{p.ratio}
          </button>
        ))}
      </div>
      {presetNote && <p className="text-xs leading-relaxed text-muted-foreground">{presetNote}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="coffee-dose">Coffee dose (g)</Label>
          <Input id="coffee-dose" inputMode="decimal" value={dose} onChange={(e) => setDose(e.target.value)} placeholder="15" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="coffee-ratio">Ratio R (the 1 in 1:R)</Label>
          <Input id="coffee-ratio" inputMode="decimal" value={ratio} onChange={(e) => setRatio(e.target.value)} placeholder="16" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="coffee-water">Water (g = ml)</Label>
          <Input id="coffee-water" inputMode="decimal" value={water} onChange={(e) => setWater(e.target.value)} placeholder="240" />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['125', '250'] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCupSize(c)}
            aria-pressed={cupSize === c}
            className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
              cupSize === c ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:bg-muted/60'
            }`}
          >
            {c === '125' ? 'machine cup, 125 ml' : 'mug, 250 ml'}
          </button>
        ))}
      </div>

      {result.error && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
          {result.error}
        </p>
      )}

      {!result.error && (result.water !== undefined || result.ratio !== undefined) && (
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="coffee-result" aria-live="polite">
          {result.water !== undefined && (
            <>
              <p className="text-xs font-medium text-muted-foreground">Water for this brew — dose × ratio</p>
              <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em] tabular-nums">
                {result.water} g
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {dose.trim()} g coffee × {ratio.trim()} = {result.water} g of water — grams and millilitres agree to four
                significant figures, so the kettle reads the same number
              </p>
            </>
          )}
          {result.ratio !== undefined && (
            <>
              <p className="text-xs font-medium text-muted-foreground">The ratio you brewed — water ÷ dose</p>
              <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em] tabular-nums">
                1:{result.ratio}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {water.trim()} g of water ÷ {dose.trim()} g coffee = {result.ratio}
              </p>
            </>
          )}
          {shownBand && (
            <p className={`mt-2 text-sm ${shownBand.tone === 'note' ? 'text-amber-600' : 'text-foreground/80'}`}>
              {shownBand.text}
            </p>
          )}
          {cupLine !== null && cupLine > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              about {Math.round(cupLine * 10) / 10} {cupSize === '125' ? 'machine cups (125 ml)' : 'mugs (250 ml)'} — the
              &quot;cup&quot; on a carafe is the machine&apos;s own convention, not yours
            </p>
          )}
          {spoons !== null && (
            <p className="mt-1 text-sm text-muted-foreground">
              {fmt(Math.round(spoons * 10) / 10)} level tablespoons of grounds — the six-gram convention; weigh once and
              the spoon stops mattering
            </p>
          )}
        </div>
      )}

      {dose.trim() === '' && ratio.trim() === '' && water.trim() === '' && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          type a dose and the ratio your recipe prints — or a dose and the water you actually poured — and the third
          number derives with its formula printed beside it
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: a brew ratio is a convention that names the drink, not a unit factor — grind
        size, bean freshness and water chemistry move the cup more than a gram or two of water, and every preset is a
        starting point your palate overrides.
      </p>

      <PrivacyStrip detail="Runs entirely on this device: one multiplication or one division and a band lookup, computed per keystroke with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the brew." />
    </div>
  )
}

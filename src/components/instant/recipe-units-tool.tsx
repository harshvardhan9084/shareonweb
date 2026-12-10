'use client'

// Recipe Converter — volume ⇄ volume, ingredient ⇄ grams, a recipe scaler
// and an oven row, all computed in this tab as plain arithmetic.
//
// (A) Volume converts through exact published factors anchored to the
// milliliter. The US set derives from the exact US gallon (231 in³ =
// 3785.411784 ml); the UK set from the exact imperial gallon (4546.09 ml). A
// UK fluid ounce is about 4% smaller than a US one and a UK pint about 20%
// larger — the difference is stated on the panel, never hidden. Kitchen
// shorthand (1 tsp = 5 ml, 1 tbsp = 15 ml) rounds the exact gallon-derived
// values (4.93 ml, 14.79 ml); both truths stay visible. This deliberately
// complements the general Unit Converter, which carries the full SI volume
// table — this panel stays in cooking units and adds the UK/imperial pair.
//
// (B) Ingredient scale: cups/tbsp/tsp ⇄ grams and ounces via per-cup gram
// weights — the commonly published averages for 25 ingredients. tbsp = cup/16
// and tsp = cup/48 exactly (US measure); 1 oz = 28.349523125 g exactly (a
// sixteenth of the international pound). The gram weights themselves are
// estimates — brands, packing and humidity move them — and the panel says so
// in those words.
//
// (C) Recipe scaler: parses one ingredient per line — quantity (decimals,
// plain fractions, mixed numbers like "1 1/2" and the vulgar fraction glyphs
// ½ ¼ ¾ ⅓ ⅔ ⅛ …), then a unit matched against the volume/weight list in
// singular or plural, then the ingredient itself. Quantities multiply by a
// ×¼–×8 factor and re-emit as vulgar fractions where clean (1/2 → ½, mixed
// "1 ½"), plain decimals otherwise ("1.5 tbsp", never "1.500"). Units never
// silently change — no tsp→tbsp consolidation. Lines without a quantity or
// with an unknown unit pass through unchanged and are counted.
//
// (D) Oven: °F ⇄ °C both ways (°F = °C × 9/5 + 32, affine — not a factor),
// plus a fan-assist row labeled as the rule of thumb it is.

import { useState } from 'react'
import { ArrowLeftRight, ArrowUpDown, Check, Copy } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DRAFT_KEY = 'sow-recipe-units-draft-v1'

const OZ_G = 28.349523125 // exactly 453.59237 g (1 lb) ÷ 16

// Control settings (sow-recipe-units-settings-v1): the volume pair and its
// typed values, the ingredient row, the scale factor, significant digits, the
// system preset and the oven fields — the persistence rule: no output ever
// needs its inputs retyped.
type SystemChoice = 'us' | 'metric'
type IngUnit = 'cup' | 'tbsp' | 'tsp' | 'g' | 'oz'

interface RecipeSettings {
  system: SystemChoice
  sig: number
  fromSym: string
  toSym: string
  leftText: string
  rightText: string
  active: 'left' | 'right'
  ingId: string
  ingAmount: string
  ingUnit: IngUnit
  factor: number
  ovenF: string
  ovenC: string
}

const DEFAULTS: RecipeSettings = {
  system: 'us',
  sig: 6,
  fromSym: 'cup',
  toSym: 'ml',
  leftText: '1',
  rightText: '',
  active: 'left',
  ingId: 'ap-flour',
  ingAmount: '1',
  ingUnit: 'cup',
  factor: 2,
  ovenF: '',
  ovenC: '',
}

// ------------------------------------------------------- numbers and units ---

const NUM_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/

type NumParse = { ok: true; v: number } | { ok: false; why: string }

function parseNum(text: string): NumParse {
  const t = text.trim()
  if (t === '') return { ok: false, why: '' }
  if (!NUM_RE.test(t)) {
    return { ok: false, why: 'not a number — digits with an optional decimal point, like 2, 1.5 or .75' }
  }
  const v = Number(t)
  if (!Number.isFinite(v)) return { ok: false, why: 'that value overflows a 64-bit float' }
  return { ok: true, v }
}

/** Honest number formatting: `sig` significant digits, plain decimal. */
function formatSig(v: number, sig: number): string {
  if (Number.isNaN(v)) return ''
  if (!Number.isFinite(v)) return '—'
  if (v === 0) return '0'
  const abs = Math.abs(v)
  if (abs >= 1e15 || abs < 1e-9) return v.toExponential(Math.max(0, sig - 1))
  const rounded = Number(v.toPrecision(sig))
  let s = String(rounded)
  const ei = s.indexOf('e')
  if (ei !== -1) {
    const exp = Math.abs(Number(s.slice(ei + 1)))
    s = rounded.toFixed(exp + sig - 1)
  }
  return s
}

interface VolUnit {
  sym: string
  name: string
  ml: number
  note: string
}

const VOLUME_UNITS: VolUnit[] = [
  { sym: 'ml', name: 'milliliter', ml: 1, note: 'SI reference' },
  { sym: 'l', name: 'liter', ml: 1000, note: 'exactly 1000 ml' },
  { sym: 'tsp', name: 'teaspoon (US)', ml: 4.92892159375, note: 'exactly 1/768 US gallon — shorthand says 5 ml' },
  { sym: 'tbsp', name: 'tablespoon (US)', ml: 14.78676478125, note: 'exactly 1/256 US gallon — shorthand says 15 ml' },
  { sym: 'fl oz', name: 'fluid ounce (US)', ml: 29.5735295625, note: 'exactly 1/128 US gallon' },
  { sym: 'cup', name: 'cup (US)', ml: 236.5882365, note: 'exactly 1/16 US gallon' },
  { sym: 'pint', name: 'pint (US)', ml: 473.176473, note: 'exactly 1/8 US gallon' },
  { sym: 'qt', name: 'quart (US)', ml: 946.352946, note: 'exactly 1/4 US gallon' },
  { sym: 'gal', name: 'gallon (US)', ml: 3785.411784, note: 'exactly 231 cubic inches' },
  { sym: 'fl oz UK', name: 'fluid ounce (UK)', ml: 28.4130625, note: 'imperial gallon 4546.09 ml ÷ 160 — ~4% smaller than US' },
  { sym: 'pint UK', name: 'pint (UK)', ml: 568.26125, note: 'imperial gallon ÷ 8 — ~20% larger than a US pint' },
]

function findUnit(sym: string): VolUnit {
  return VOLUME_UNITS.find((u) => u.sym === sym) ?? VOLUME_UNITS[0]
}

// ------------------------------------------------------- ingredient weights ---

interface Ingredient {
  id: string
  name: string
  /** Commonly published grams per US cup — an estimate, not a standard. */
  gPerCup: number
}

const INGREDIENTS: Ingredient[] = [
  { id: 'ap-flour', name: 'All-purpose flour', gPerCup: 120 },
  { id: 'bread-flour', name: 'Bread flour', gPerCup: 127 },
  { id: 'ww-flour', name: 'Whole-wheat flour', gPerCup: 113 },
  { id: 'cake-flour', name: 'Cake flour', gPerCup: 114 },
  { id: 'sugar', name: 'Granulated sugar', gPerCup: 200 },
  { id: 'brown-sugar', name: 'Brown sugar, packed', gPerCup: 213 },
  { id: 'powdered-sugar', name: 'Powdered sugar', gPerCup: 121 },
  { id: 'butter', name: 'Butter', gPerCup: 227 },
  { id: 'oil', name: 'Oil (neutral)', gPerCup: 218 },
  { id: 'milk', name: 'Milk', gPerCup: 244 },
  { id: 'water', name: 'Water', gPerCup: 236 },
  { id: 'cream', name: 'Heavy cream', gPerCup: 232 },
  { id: 'cocoa', name: 'Cocoa powder', gPerCup: 128 },
  { id: 'chips', name: 'Chocolate chips', gPerCup: 170 },
  { id: 'rice', name: 'Rice, uncooked', gPerCup: 185 },
  { id: 'oats', name: 'Rolled oats', gPerCup: 90 },
  { id: 'almond-flour', name: 'Almond flour', gPerCup: 96 },
  { id: 'honey', name: 'Honey', gPerCup: 336 },
  { id: 'maple', name: 'Maple syrup', gPerCup: 322 },
  { id: 'peanut-butter', name: 'Peanut butter', gPerCup: 258 },
  { id: 'salt', name: 'Salt, table', gPerCup: 273 },
  { id: 'baking-powder', name: 'Baking powder', gPerCup: 208 },
  { id: 'baking-soda', name: 'Baking soda', gPerCup: 230 },
  { id: 'yeast', name: 'Yeast, instant', gPerCup: 128 },
  { id: 'cornstarch', name: 'Cornstarch', gPerCup: 130 },
]

/** Grams for one amount in a volume unit, from the per-cup average. */
function gramsFor(amount: number, unit: IngUnit, gPerCup: number): number {
  if (unit === 'cup') return amount * gPerCup
  if (unit === 'tbsp') return (amount * gPerCup) / 16
  if (unit === 'tsp') return (amount * gPerCup) / 48
  if (unit === 'g') return amount
  return amount * OZ_G // oz
}

// ------------------------------------------------------------ recipe scaler ---

const GLYPHS: Record<string, string> = {
  '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3',
  '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8',
  '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5', '⅙': '1/6', '⅚': '5/6',
}

const GLYPH_OUT: Record<string, string> = {
  '1/2': '½', '1/4': '¼', '3/4': '¾', '1/3': '⅓', '2/3': '⅔',
  '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞',
}

const UNIT_ALIASES: Array<{ canon: string; label: string; aliases: string[] }> = [
  { canon: 'cup', label: 'cup|cups', aliases: ['cup', 'cups'] },
  { canon: 'tbsp', label: 'tbsp', aliases: ['tbsp', 'tbsps', 'tbs', 'tablespoon', 'tablespoons'] },
  { canon: 'tsp', label: 'tsp', aliases: ['tsp', 'tsps', 'teaspoon', 'teaspoons'] },
  { canon: 'ml', label: 'ml', aliases: ['ml', 'milliliter', 'milliliters', 'millilitre', 'millilitres'] },
  { canon: 'l', label: 'l', aliases: ['l', 'liter', 'liters', 'litre', 'litres'] },
  { canon: 'fl oz', label: 'fl oz', aliases: ['fl oz', 'fluid ounce', 'fluid ounces'] },
  { canon: 'oz', label: 'oz', aliases: ['oz', 'ozs', 'ounce', 'ounces'] },
  { canon: 'g', label: 'g', aliases: ['g', 'gram', 'grams', 'gramme', 'grammes'] },
  { canon: 'kg', label: 'kg', aliases: ['kg', 'kilogram', 'kilograms'] },
  { canon: 'lb', label: 'lb', aliases: ['lb', 'lbs', 'pound', 'pounds'] },
]

// Longest aliases first so "fluid ounce" wins over nothing shorter colliding;
// a match must end at a word boundary (space or end of string).
const SORTED_ALIASES = UNIT_ALIASES.flatMap((u) => u.aliases.map((a) => ({ canon: u.canon, alias: a }))).sort(
  (x, y) => y.alias.length - x.alias.length,
)

function fracToNum(f: string): number | null {
  const [a, b] = f.split('/')
  const num = Number(a)
  const den = Number(b)
  if (!den || !Number.isFinite(num) || !Number.isFinite(den)) return null
  return num / den
}

/** Quantity string → number, or null when unreadable. */
function parseQty(q: string): number | null {
  const g = GLYPHS[q]
  if (g !== undefined) return fracToNum(g)
  if (q.includes('/')) {
    if (q.includes(' ')) {
      const parts = q.split(/\s+/)
      const whole = Number(parts[0])
      const frac = parts[1] !== undefined ? fracToNum(parts[1]) : null
      if (!Number.isFinite(whole) || frac === null) return null
      return whole + frac
    }
    return fracToNum(q)
  }
  const n = Number(q)
  return Number.isFinite(n) ? n : null
}

/** Sensible quantity formatting: vulgar fractions where clean, decimals
 *  otherwise — "1.5 tbsp", never "1.500". */
function fmtQty(v: number): string {
  const whole = Math.floor(v + 1e-9)
  const frac = v - whole
  if (frac < 1e-9) return String(whole)
  for (const den of [2, 3, 4, 8]) {
    const n = frac * den
    const rounded = Math.round(n)
    if (Math.abs(n - rounded) < 1e-6) {
      const g = GLYPH_OUT[`${rounded}/${den}`]
      if (g !== undefined) return whole > 0 ? `${whole} ${g}` : g
    }
  }
  const s = v.toFixed(2)
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s
}

interface ScaleLine {
  line: number
  kind: 'scaled' | 'passthrough' | 'empty'
  out: string
  why?: string
}

interface ScaleResult {
  lines: ScaleLine[]
  scaled: number
  passed: number
  output: string
}

const QTY_RE = /^(\d+\s+\d+\/\d+|\d+\.\d+|\d+\/\d+|\d+|[½¼¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚])(?:\s+|$)/

function scaleRecipe(text: string, factor: number): ScaleResult {
  const lines: ScaleLine[] = []
  let scaled = 0
  let passed = 0
  const rawLines = text.split('\n')
  for (let i = 0; i < rawLines.length; i++) {
    const raw = (rawLines[i] ?? '').trim()
    const lineNo = i + 1
    if (raw === '') {
      lines.push({ line: lineNo, kind: 'empty', out: '' })
      continue
    }
    const m = QTY_RE.exec(raw)
    if (!m) {
      passed += 1
      lines.push({ line: lineNo, kind: 'passthrough', out: raw, why: 'no quantity at the start of the line' })
      continue
    }
    const qty = parseQty(m[1])
    if (qty === null) {
      passed += 1
      lines.push({ line: lineNo, kind: 'passthrough', out: raw, why: 'unreadable quantity' })
      continue
    }
    if (qty > 1000) {
      passed += 1
      lines.push({ line: lineNo, kind: 'passthrough', out: raw, why: 'quantity over 1000 — suspicious parse' })
      continue
    }
    const rest = raw.slice(m[0].length)
    const norm = rest.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim()
    let unit: { canon: string; alias: string } | null = null
    for (const a of SORTED_ALIASES) {
      if (norm === a.alias || norm.startsWith(`${a.alias} `)) {
        unit = a
        break
      }
    }
    if (!unit) {
      passed += 1
      lines.push({ line: lineNo, kind: 'passthrough', out: raw, why: 'unit not in the volume/weight list' })
      continue
    }
    const ingredient = rest.trim()
    const value = qty * factor
    const label =
      unit.canon === 'cup' ? (Math.abs(value - 1) < 1e-9 ? 'cup' : 'cups') : unit.canon
    scaled += 1
    lines.push({ line: lineNo, kind: 'scaled', out: `${fmtQty(value)} ${label} ${ingredient}` })
  }
  const output = lines.map((l) => l.out).join('\n')
  return { lines, scaled, passed, output }
}

// ------------------------------------------------------------------ sample ---

// A real short list — "2 eggs" deliberately has no unit, so the honest
// pass-through counting is visible immediately.
const SAMPLE_SCALE = [
  '2 cups all-purpose flour',
  '1 1/2 tsp baking powder',
  '½ cup brown sugar, packed',
  '0.75 cup milk',
  '1.5 tbsp butter',
  '1/4 tsp fine salt',
  '2 eggs',
  '1 tsp vanilla extract',
].join('\n')

const HONESTY_NOTE =
  'Per-cup gram weights are the commonly published averages; brands and humidity differ — treat them as good estimates. tbsp and tsp derive from the cup exactly (1/16 and 1/48); ounces are exact (1 oz = 28.349523125 g).'

interface RecipeDraft {
  scaleText: string
}

export function RecipeUnitsTool() {
  // Controls persist as settings; the scaler's ingredient list autosaves as a
  // draft (both keys are named in the PrivacyStrip below).
  const [settings, set] = useToolSettings<RecipeSettings>('recipe-units', DEFAULTS)
  const [draft, setDraft] = useDraft<RecipeDraft>(DRAFT_KEY, { scaleText: '' })
  const [outCopied, setOutCopied] = useState(false)

  const setScale = (v: string) => setDraft((d) => ({ ...d, scaleText: v.replace(/\r\n?/g, '\n') }))

  // Panel A — two live inputs, the typed side is the source of truth.
  const fromU = findUnit(settings.fromSym)
  const toU = findUnit(settings.toSym)
  const srcText = settings.active === 'left' ? settings.leftText : settings.rightText
  const src = parseNum(srcText)
  const out =
    src.ok && srcText.trim() !== ''
      ? (settings.active === 'left' ? (src.v * fromU.ml) / toU.ml : (src.v * toU.ml) / fromU.ml)
      : null
  const leftShown = settings.active === 'left' ? settings.leftText : out === null ? '' : formatSig(out, settings.sig)
  const rightShown = settings.active === 'right' ? settings.rightText : out === null ? '' : formatSig(out, settings.sig)
  const leftError = settings.active === 'left' && settings.leftText.trim() !== '' && !src.ok ? src.why : ''
  const rightError = settings.active === 'right' && settings.rightText.trim() !== '' && !src.ok ? src.why : ''

  function setSide(side: 'left' | 'right', text: string) {
    set({ active: side, ...(side === 'left' ? { leftText: text } : { rightText: text }) })
  }

  function swapPair() {
    set({ fromSym: settings.toSym, toSym: settings.fromSym })
  }

  function applySystem(system: SystemChoice) {
    // The preset changes the selected units; typed values stay.
    set({ system, ...(system === 'us' ? { fromSym: 'cup', toSym: 'ml' } : { fromSym: 'ml', toSym: 'cup' }) })
  }

  // Panel B — ingredient ⇄ grams/oz.
  const ing = INGREDIENTS.find((x) => x.id === settings.ingId) ?? INGREDIENTS[0]
  const ingAmount = parseNum(settings.ingAmount)
  const ingIsVolume = settings.ingUnit === 'cup' || settings.ingUnit === 'tbsp' || settings.ingUnit === 'tsp'
  let ingGrams: number | null = null
  if (ingAmount.ok && settings.ingAmount.trim() !== '' && ing) {
    ingGrams = gramsFor(ingAmount.v, settings.ingUnit, ing.gPerCup)
  }

  // Panel C — scaler.
  const scale = scaleRecipe(draft.scaleText, settings.factor)
  const passthrough = scale.lines.filter((l) => l.kind === 'passthrough')

  async function copyScaled() {
    const ok = await copyWithFeedback(scale.output)
    if (ok) {
      setOutCopied(true)
      setTimeout(() => setOutCopied(false), 1600)
    }
  }

  // Panel D — oven, both directions live; each field writes the other.
  const fNum = parseNum(settings.ovenF)
  const cNum = parseNum(settings.ovenC)
  const fError = settings.ovenF.trim() !== '' && !fNum.ok ? fNum.why : ''
  const cError = settings.ovenC.trim() !== '' && !cNum.ok ? cNum.why : ''

  function setOvenF(text: string) {
    const p = parseNum(text)
    const c = p.ok && text.trim() !== '' ? formatSig((p.v - 32) * (5 / 9), 4) : ''
    set({ ovenF: text, ovenC: c })
  }

  function setOvenC(text: string) {
    const p = parseNum(text)
    const f = p.ok && text.trim() !== '' ? formatSig(p.v * (9 / 5) + 32, 4) : ''
    set({ ovenC: text, ovenF: f })
  }

  return (
    <div className="space-y-4">
      {/* Panel A — volume ⇄ volume */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h2 className="text-sm font-semibold">Volume ⇄ volume</h2>
          <div className="flex gap-2" role="group" aria-label="System preset">
            {(
              [
                { id: 'us', label: 'US preset' },
                { id: 'metric', label: 'Metric preset' },
              ] as Array<{ id: SystemChoice; label: string }>
            ).map((c) => (
              <Button
                key={c.id}
                type="button"
                size="sm"
                variant={settings.system === c.id ? 'default' : 'outline'}
                aria-pressed={settings.system === c.id}
                data-testid={`recipe-units-system-${c.id}`}
                onClick={() => applySystem(c.id)}
                className="min-h-11 rounded-full px-4"
                title="changes the selected units; typed values stay"
              >
                {c.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Significant digits">
            <span className="text-xs text-muted-foreground">digits:</span>
            {[3, 4, 5, 6, 7, 8].map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={settings.sig === n ? 'default' : 'outline'}
                aria-pressed={settings.sig === n}
                data-testid={`recipe-units-sig-${n}`}
                onClick={() => set({ sig: n })}
                className="min-h-9 min-w-9 rounded-full px-2.5"
              >
                {n}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div>
            <Label htmlFor="recipe-units-value">Volume A</Label>
            <div className="mt-1.5 flex gap-2">
              <Input
                id="recipe-units-value"
                data-testid="recipe-units-value"
                value={settings.leftText}
                onChange={(e) => setSide('left', e.target.value)}
                inputMode="decimal"
                aria-label="Volume value, left side"
                className="font-mono"
                autoComplete="off"
              />
              <Select value={settings.fromSym} onValueChange={(v) => set({ fromSym: v })}>
                <SelectTrigger aria-label="Volume A unit" className="w-36 shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VOLUME_UNITS.map((u) => (
                    <SelectItem key={u.sym} value={u.sym}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {leftError && (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {leftError}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="recipe-units-result">Volume B — converts either way</Label>
            <div className="mt-1.5 flex gap-2">
              <Input
                id="recipe-units-result"
                data-testid="recipe-units-result"
                value={rightShown}
                onChange={(e) => setSide('right', e.target.value)}
                inputMode="decimal"
                aria-label="Volume value, right side"
                className="font-mono"
                autoComplete="off"
              />
              <Select value={settings.toSym} onValueChange={(v) => set({ toSym: v })}>
                <SelectTrigger aria-label="Volume B unit" className="w-36 shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VOLUME_UNITS.map((u) => (
                    <SelectItem key={u.sym} value={u.sym}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {rightError && (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {rightError}
              </p>
            )}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="min-h-[44px] min-w-[44px] text-muted-foreground"
            aria-label="Swap the two units"
            title="Swap units"
            onClick={swapPair}
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
          </Button>
          <p className="text-xs text-muted-foreground">
            1 {fromU.name} = {formatSig(fromU.ml, settings.sig)} ml · {fromU.note}
          </p>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          The US set derives from the exact US gallon (231 in³ = 3785.411784 ml); the UK set from the exact imperial
          gallon (4546.09 ml). A UK fluid ounce is ~4% smaller than US, a UK pint ~20% larger — the US/UK difference is
          stated, never hidden. Kitchen shorthand rounds tsp to 5 ml and tbsp to 15 ml; the exact gallon-derived values
          are used here. The general Unit Converter carries the full SI volume table — this panel stays in cooking units.
        </p>
      </div>

      {/* Panel B — ingredient scale */}
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Ingredient ⇄ grams / ounces</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <div>
            <Label htmlFor="recipe-units-ingredient-name">Ingredient</Label>
            <Select value={settings.ingId} onValueChange={(v) => set({ ingId: v })}>
              <SelectTrigger id="recipe-units-ingredient-name" aria-label="Ingredient" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INGREDIENTS.map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.name} — {x.gPerCup} g/cup
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="recipe-units-ingredient">Amount</Label>
            <Input
              id="recipe-units-ingredient"
              data-testid="recipe-units-ingredient"
              value={settings.ingAmount}
              onChange={(e) => set({ ingAmount: e.target.value })}
              inputMode="decimal"
              aria-label="Ingredient amount"
              className="mt-1.5 font-mono"
              autoComplete="off"
            />
          </div>
          <div>
            <Label htmlFor="recipe-units-ingredient-unit">Unit</Label>
            <Select value={settings.ingUnit} onValueChange={(v) => set({ ingUnit: v as IngUnit })}>
              <SelectTrigger id="recipe-units-ingredient-unit" aria-label="Ingredient unit" className="mt-1.5 w-full sm:w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cup">cups</SelectItem>
                <SelectItem value="tbsp">tbsp</SelectItem>
                <SelectItem value="tsp">tsp</SelectItem>
                <SelectItem value="g">grams</SelectItem>
                <SelectItem value="oz">ounces</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {settings.ingAmount.trim() !== '' && !ingAmount.ok && (
          <p className="mt-1 text-xs text-destructive" role="alert">
            {ingAmount.why}
          </p>
        )}
        <div className="mt-3" data-testid="recipe-units-ingredient-result">
          {ingGrams !== null && ing ? (
            ingIsVolume ? (
              <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Grams</dt>
                <dd className="font-mono">{formatSig(ingGrams, settings.sig)} g</dd>
                <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Ounces</dt>
                <dd className="font-mono">{formatSig(ingGrams / OZ_G, settings.sig)} oz</dd>
              </dl>
            ) : (
              <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Cups</dt>
                <dd className="font-mono">{formatSig(ingGrams / ing.gPerCup, settings.sig)}</dd>
                <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Tablespoons</dt>
                <dd className="font-mono">{formatSig((ingGrams / ing.gPerCup) * 16, settings.sig)}</dd>
                <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Teaspoons</dt>
                <dd className="font-mono">{formatSig((ingGrams / ing.gPerCup) * 48, settings.sig)}</dd>
                <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Ounces</dt>
                <dd className="font-mono">{formatSig(ingGrams / OZ_G, settings.sig)} oz</dd>
              </dl>
            )
          ) : (
            <p className="text-sm text-muted-foreground">Pick an ingredient and type an amount — both directions fill in live.</p>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{HONESTY_NOTE}</p>
      </div>

      {/* Panel C — recipe scaler */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h2 className="text-sm font-semibold">Recipe scaler</h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Scale factor">
            {(
              [
                { v: 0.25, label: '×¼' },
                { v: 0.5, label: '×½' },
                { v: 1, label: '×1' },
                { v: 1.5, label: '×1½' },
                { v: 2, label: '×2' },
                { v: 3, label: '×3' },
                { v: 4, label: '×4' },
                { v: 8, label: '×8' },
              ] as Array<{ v: number; label: string }>
            ).map((c) => (
              <Button
                key={c.v}
                type="button"
                size="sm"
                variant={settings.factor === c.v ? 'default' : 'outline'}
                aria-pressed={settings.factor === c.v}
                data-testid={`recipe-units-factor-${c.v}`}
                onClick={() => set({ factor: c.v })}
                className="min-h-11 rounded-full px-3.5"
              >
                {c.label}
              </Button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid="recipe-units-sample"
              onClick={() => setScale(SAMPLE_SCALE)}
            >
              Try a sample
            </Button>
            {draft.scaleText && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setScale('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          One ingredient per line: quantity, unit (cups, tbsp, tsp, ml, l, fl oz, oz, g, kg, lb — singular or plural),
          then the ingredient. &quot;1 1/2&quot;, &quot;0.75&quot;, &quot;½&quot; all parse.
        </p>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div>
            <Label htmlFor="recipe-units-scale-input">Recipe lines</Label>
            <Textarea
              id="recipe-units-scale-input"
              data-testid="recipe-units-scale-input"
              value={draft.scaleText}
              onChange={(e) => setScale(e.target.value)}
              placeholder={'2 cups flour\n1.5 tbsp butter\n½ cup sugar\n2 eggs'}
              aria-label="Recipe ingredient lines to scale"
              className="mt-1.5 min-h-48 text-sm"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <Label htmlFor="recipe-units-scale-output">Scaled ×{fmtQty(settings.factor)}</Label>
              <span className="text-xs tabular-nums text-muted-foreground" role="status" aria-live="polite" data-testid="recipe-units-scale-count">
                {draft.scaleText
                  ? `${scale.scaled} line${scale.scaled === 1 ? '' : 's'} scaled, ${scale.passed} passed through unchanged`
                  : 'paste a list or try the sample'}
              </span>
            </div>
            <Textarea
              id="recipe-units-scale-output"
              data-testid="recipe-units-scale-output"
              readOnly
              value={scale.output}
              placeholder="The scaled list appears here live as you type."
              aria-label="Scaled recipe lines, read-only"
              className="min-h-48 text-sm"
            />
            <div className="mt-2">
              <Button type="button" size="sm" className="min-h-[44px]" onClick={copyScaled} disabled={!scale.output} data-testid="recipe-units-scale-copy">
                {outCopied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                {outCopied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>
        </div>
        {passthrough.length > 0 && (
          <div className="mt-2 max-h-36 overflow-y-auto rounded-lg border bg-background px-3 py-2" data-testid="recipe-units-scale-report">
            <p className="text-xs font-medium text-muted-foreground">Passed through unchanged:</p>
            <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
              {passthrough.slice(0, 8).map((l) => (
                <li key={l.line}>
                  line {l.line}: <span className="font-mono">{l.out}</span> — {l.why}
                </li>
              ))}
              {passthrough.length > 8 && <li>… and {passthrough.length - 8} more</li>}
            </ul>
          </div>
        )}
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Quantities scale in their own unit — no tsp→tbsp consolidation — and re-emit as vulgar fractions where clean,
          decimals otherwise. Units match singular or plural (&quot;2 cups&quot;, &quot;1 cup&quot;).
        </p>
      </div>

      {/* Panel D — oven */}
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Oven °F ⇄ °C</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="recipe-units-oven-f">Fahrenheit</Label>
            <Input
              id="recipe-units-oven-f"
              data-testid="recipe-units-oven-f"
              value={settings.ovenF}
              onChange={(e) => setOvenF(e.target.value)}
              inputMode="decimal"
              aria-label="Oven temperature in Fahrenheit"
              className="mt-1.5 font-mono"
              autoComplete="off"
            />
            {fError && (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {fError}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="recipe-units-oven-c">Celsius</Label>
            <Input
              id="recipe-units-oven-c"
              data-testid="recipe-units-oven-c"
              value={settings.ovenC}
              onChange={(e) => setOvenC(e.target.value)}
              inputMode="decimal"
              aria-label="Oven temperature in Celsius"
              className="mt-1.5 font-mono"
              autoComplete="off"
            />
            {cError && (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {cError}
              </p>
            )}
          </div>
        </div>
        <div className="mt-2 flex items-start gap-2 rounded-lg border bg-background px-3 py-2">
          <ArrowUpDown className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Fan-assist rule of thumb: most guides suggest setting the dial about 20 °C / 25 °F lower for a fan oven —
            every oven differs, so treat this as a starting point, not a standard.
          </p>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">°F = °C × 9/5 + 32 — degrees are affine, not proportional.</p>
      </div>

      <PrivacyStrip detail="Every panel computes in this tab as you type — nothing is sent anywhere. The scaler's list autosaves to this browser only (a localStorage draft, sow-recipe-units-draft-v1) and the unit pair, ingredient row, factor, digits and oven fields in sow-recipe-units-settings-v1; Clear wipes the draft." />
    </div>
  )
}

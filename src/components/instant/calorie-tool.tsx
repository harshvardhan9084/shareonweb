'use client'

// Calorie calculator: BMR, TDEE and a macro split from the Mifflin-St Jeor
// equations, the published formulas with the strongest validation behind
// them. Every figure prints with its equation and the actual values
// substituted, so the math can be checked instead of trusted; refusals are
// sentences that name the limit rather than silent clamps. Metric and
// imperial inputs convert to kg and cm before anything computes, and a
// custom macro split that misses 100 scales by proportion with the scaling
// printed. Nothing is stored and nothing is sent anywhere; reload resets.

import { useState } from 'react'
import { Eraser, TriangleAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

type Sex = 'male' | 'female'
type Units = 'metric' | 'imperial'
type ActivityId = 'sedentary' | 'light' | 'moderate' | 'heavy' | 'athlete'
type GoalId = 'maintain' | 'mildLoss' | 'loss' | 'mildGain' | 'gain'
type MacroPreset = 'balanced' | 'proteinForward' | 'lowerCarb' | 'custom'

const DEFAULTS = {
  sex: 'male' as Sex,
  age: '30',
  units: 'metric' as Units,
  cm: '178',
  kg: '72',
  ft: '5',
  inch: '10',
  lb: '160',
  activity: 'moderate' as ActivityId,
  goal: 'maintain' as GoalId,
  preset: 'balanced' as MacroPreset,
  carb: '40',
  protein: '30',
  fat: '30',
}

const SEXES: Sex[] = ['male', 'female']

const ACT_BY_ID: Record<ActivityId, { label: string; note: string; mult: number }> = {
  sedentary: { label: 'Sedentary', note: 'desk job, little sport', mult: 1.2 },
  light: { label: 'Light', note: 'one to three workouts a week', mult: 1.375 },
  moderate: { label: 'Moderate', note: 'three to five', mult: 1.55 },
  heavy: { label: 'Heavy', note: 'six or more', mult: 1.725 },
  athlete: { label: 'Athlete', note: 'physical job or daily training', mult: 1.9 },
}
const ACTIVITY_ORDER: ActivityId[] = ['sedentary', 'light', 'moderate', 'heavy', 'athlete']

const GOAL_BY_ID: Record<GoalId, { label: string; delta: number }> = {
  maintain: { label: 'Maintain', delta: 0 },
  mildLoss: { label: 'Mild loss', delta: -250 },
  loss: { label: 'Loss', delta: -500 },
  mildGain: { label: 'Mild gain', delta: 250 },
  gain: { label: 'Gain', delta: 500 },
}
const GOAL_ORDER: GoalId[] = ['maintain', 'mildLoss', 'loss', 'mildGain', 'gain']

const PRESET_BY_ID: Record<Exclude<MacroPreset, 'custom'>, { carbs: number; protein: number; fat: number }> = {
  balanced: { carbs: 40, protein: 30, fat: 30 },
  proteinForward: { carbs: 30, protein: 40, fat: 30 },
  lowerCarb: { carbs: 25, protein: 40, fat: 35 },
}
const PRESET_LABELS: Record<MacroPreset, string> = {
  balanced: 'Balanced (40 carb / 30 protein / 30 fat)',
  proteinForward: 'Protein-forward (30 / 40 / 30)',
  lowerCarb: 'Lower-carb (25 / 40 / 35)',
  custom: 'Custom (set your own split)',
}
const PRESET_ORDER: MacroPreset[] = ['balanced', 'proteinForward', 'lowerCarb', 'custom']

const MACRO_ROWS: Array<{ key: 'carbs' | 'protein' | 'fat'; label: string; perGram: number }> = [
  { key: 'carbs', label: 'Carbs', perGram: 4 },
  { key: 'protein', label: 'Protein', perGram: 4 },
  { key: 'fat', label: 'Fat', perGram: 9 },
]

/** Grouped decimal, at most maxFrac fraction digits. Two decimals is enough
 *  that every printed sum reproduces by hand from the printed operands. */
function fmt(n: number, maxFrac = 2): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: maxFrac })
}

/** The goal delta with its sign, as printed in the radio labels. */
function deltaLabel(delta: number): string {
  return delta < 0 ? `−${fmt(Math.abs(delta), 0)}` : `+${fmt(delta, 0)}`
}

/** Age 10 to 100. A number return is valid; a string return is the refusal. */
function ageNum(v: string): number | string {
  const n = Number(v)
  if (!Number.isFinite(n)) return `"${v.trim()}" is not a number; age takes years`
  const a = Math.round(n * 100) / 100
  if (a < 10 || a > 100) return `Age ${fmt(a)} sits outside the accepted range of 10 to 100 years`
  return a
}

/** Height converted to cm first, then validated against 80 to 250. The
 *  refusal names the converted value so the limit is checkable. */
function heightCm(units: Units, cmRaw: string, ftRaw: string, inRaw: string): number | string {
  if (units === 'metric') {
    const n = Number(cmRaw)
    if (!Number.isFinite(n)) return `"${cmRaw.trim()}" is not a number; height takes centimeters`
    const cm = Math.round(n * 100) / 100
    if (cm < 80 || cm > 250) return `Height ${fmt(cm)} cm sits outside the accepted range of 80 to 250 cm`
    return cm
  }
  const ft = Number(ftRaw)
  const inch = Number(inRaw)
  if (!Number.isFinite(ft) || !Number.isFinite(inch)) return 'Height needs numbers in both the feet and the inches fields'
  const cm = Math.round((ft * 12 + inch) * 2.54 * 100) / 100
  if (cm < 80 || cm > 250) return `Height converts to ${fmt(cm)} cm; the accepted range is 80 to 250 cm`
  return cm
}

/** Weight converted to kg first (lb × 0.45359237), validated against 25 to 300. */
function weightKg(units: Units, kgRaw: string, lbRaw: string): number | string {
  if (units === 'metric') {
    const n = Number(kgRaw)
    if (!Number.isFinite(n)) return `"${kgRaw.trim()}" is not a number; weight takes kilograms`
    const kg = Math.round(n * 100) / 100
    if (kg < 25 || kg > 300) return `Weight ${fmt(kg)} kg sits outside the accepted range of 25 to 300 kg`
    return kg
  }
  const lb = Number(lbRaw)
  if (!Number.isFinite(lb)) return `"${lbRaw.trim()}" is not a number; weight takes pounds`
  const kg = Math.round(lb * 0.45359237 * 100) / 100
  if (kg < 25 || kg > 300) return `Weight converts to ${fmt(kg)} kg; the accepted range is 25 to 300 kg`
  return kg
}

interface Split {
  carbs: number
  protein: number
  fat: number
  /** When a custom split missed 100: the X/Y/Z it was before scaling. */
  scaledFrom: string | null
}

/** The percent split behind the macro table. Presets are fixed; a custom
 *  split that does not sum to 100 scales by proportion and says so. */
function splitOf(preset: MacroPreset, carbRaw: string, proteinRaw: string, fatRaw: string): Split | string {
  if (preset !== 'custom') return { ...PRESET_BY_ID[preset], scaledFrom: null }
  const carb = Number(carbRaw)
  const protein = Number(proteinRaw)
  const fat = Number(fatRaw)
  if (!Number.isFinite(carb) || !Number.isFinite(protein) || !Number.isFinite(fat)) {
    return 'The custom split needs a number in each of the three percent fields'
  }
  if (carb < 0 || protein < 0 || fat < 0) {
    return 'Macro percentages cannot be negative; the split scales by proportion, so type what each macro should carry'
  }
  const sum = carb + protein + fat
  if (sum <= 0) return 'The three percentages add up to 0, so there is nothing to scale from'
  if (Math.abs(sum - 100) < 0.01) return { carbs: carb, protein: protein, fat: fat, scaledFrom: null }
  const scale = 100 / sum
  return {
    carbs: Math.round(carb * scale * 10) / 10,
    protein: Math.round(protein * scale * 10) / 10,
    fat: Math.round(fat * scale * 10) / 10,
    scaledFrom: `${fmt(carb)}/${fmt(protein)}/${fmt(fat)}`,
  }
}

/** The WHO band label with its numeric range, one of the four printed here. */
function bmiBand(bmi: number): { name: string; range: string } {
  if (bmi < 18.5) return { name: 'Underweight', range: 'BMI under 18.5' }
  if (bmi < 25) return { name: 'Healthy', range: 'BMI 18.5 to 24.9' }
  if (bmi < 30) return { name: 'Overweight', range: 'BMI 25 to 29.9' }
  return { name: 'Obese', range: 'BMI 30 and up' }
}

interface Results {
  bmrFig: number
  tdeeFig: number
  targetFig: number
  bmrLine: string
  tdeeLine: string
  targetLine: string
  actLabel: string
  goalLabel: string
  bmi: number
  bmiLine: string
  bandName: string
  bandRange: string
  hM: number
  rangePrimary: string
  rangeSub: string
  carbs: number
  protein: number
  fat: number
  scaledFrom: string | null
  floorHit: boolean
}

/** The whole computation, gated: null until age, height, weight and the
 *  split are all valid. Each stage rounds to 2 decimals, the precision the
 *  formula lines print, so every line reproduces exactly from the last. */
function computeAll(
  ageIn: number | string,
  hIn: number | string,
  wIn: number | string,
  splitIn: Split | string,
  sex: Sex,
  units: Units,
  actId: ActivityId,
  goalId: GoalId,
): Results | null {
  if (typeof ageIn !== 'number' || typeof hIn !== 'number' || typeof wIn !== 'number' || typeof splitIn === 'string') {
    return null
  }
  const act = ACT_BY_ID[actId]
  const goal = GOAL_BY_ID[goalId]
  const sexConst = sex === 'male' ? 5 : -161
  const bmr = Math.round((10 * wIn + 6.25 * hIn - 5 * ageIn + sexConst) * 100) / 100
  const tdee = Math.round(bmr * act.mult * 100) / 100
  const target = Math.round((tdee + goal.delta) * 100) / 100
  const targetFig = Math.round(target)
  const m = hIn / 100
  const bmi = wIn / (m * m)
  const band = bmiBand(bmi)
  const lo = 18.5 * m * m
  const hi = 24.9 * m * m
  const lbLo = lo / 0.45359237
  const lbHi = hi / 0.45359237
  const floorKcal = sex === 'male' ? 1500 : 1200
  return {
    bmrFig: Math.round(bmr),
    tdeeFig: Math.round(tdee),
    targetFig,
    bmrLine: `10×${fmt(wIn)} + 6.25×${fmt(hIn)} − 5×${fmt(ageIn)} ${sex === 'male' ? '+ 5' : '− 161'} = ${fmt(bmr)}`,
    tdeeLine: `${fmt(bmr)} × ${act.mult} = ${fmt(tdee)}`,
    targetLine: `${fmt(tdee)} ${goal.delta < 0 ? '−' : '+'} ${fmt(Math.abs(goal.delta))} = ${fmt(target)}`,
    actLabel: act.label,
    goalLabel: goal.label,
    bmi,
    bmiLine: `${fmt(wIn)} ÷ ${fmt(m)}² = ${bmi.toFixed(1)} kg/m²`,
    bandName: band.name,
    bandRange: band.range,
    hM: m,
    rangePrimary: units === 'metric' ? `${fmt(lo, 1)} to ${fmt(hi, 1)} kg` : `${fmt(lbLo, 1)} to ${fmt(lbHi, 1)} lb`,
    rangeSub: units === 'metric'
      ? `band 18.5 to 24.9 × ${fmt(m)}²; ${fmt(lbLo, 0)} to ${fmt(lbHi, 0)} lb`
      : `band 18.5 to 24.9 × ${fmt(m)}²; ${fmt(lo, 1)} to ${fmt(hi, 1)} kg`,
    carbs: splitIn.carbs,
    protein: splitIn.protein,
    fat: splitIn.fat,
    scaledFrom: splitIn.scaledFrom,
    floorHit: targetFig < floorKcal,
  }
}

/** A labelled numeric field with its refusal slot: the sentence lives under
 *  the field it refuses, the contrast-checker pattern. */
function NumField(props: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  invalid?: boolean
  refusal?: string | null
}) {
  const { id, label, value, onChange, invalid, refusal } = props
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className="font-mono"
      />
      {refusal && <p className="text-xs leading-relaxed text-destructive">{refusal}</p>}
    </div>
  )
}

/** One stat well inside a result card: label, figure, formula line beneath. */
function Well(props: {
  label: string
  figure: string
  unit: string
  note?: string
  primary?: boolean
  testid?: string
}) {
  const { label, figure, unit, note, primary, testid } = props
  return (
    <div className={cn('min-w-0 rounded-lg border px-3.5 py-3', primary ? 'border-primary/40 bg-primary/5' : 'bg-muted/30')}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        data-testid={testid}
        className={cn(
          'mt-0.5 font-display font-semibold tracking-[-0.02em] tabular-nums',
          primary ? 'text-3xl text-primary' : 'text-xl',
        )}
      >
        {figure}
        <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>
      </p>
      {note && <p className="mt-1 text-xs leading-relaxed text-muted-foreground tabular-nums">{note}</p>}
    </div>
  )
}

export function CalorieTool() {
  const [sex, setSex] = useState(DEFAULTS.sex)
  const [age, setAge] = useState(DEFAULTS.age)
  const [units, setUnits] = useState(DEFAULTS.units)
  const [cm, setCm] = useState(DEFAULTS.cm)
  const [kg, setKg] = useState(DEFAULTS.kg)
  const [ft, setFt] = useState(DEFAULTS.ft)
  const [inch, setInch] = useState(DEFAULTS.inch)
  const [lb, setLb] = useState(DEFAULTS.lb)
  const [activity, setActivity] = useState(DEFAULTS.activity)
  const [goal, setGoal] = useState(DEFAULTS.goal)
  const [preset, setPreset] = useState(DEFAULTS.preset)
  const [carbPct, setCarbPct] = useState(DEFAULTS.carb)
  const [proteinPct, setProteinPct] = useState(DEFAULTS.protein)
  const [fatPct, setFatPct] = useState(DEFAULTS.fat)

  const clearAll = () => {
    setSex(DEFAULTS.sex)
    setAge(DEFAULTS.age)
    setUnits(DEFAULTS.units)
    setCm(DEFAULTS.cm)
    setKg(DEFAULTS.kg)
    setFt(DEFAULTS.ft)
    setInch(DEFAULTS.inch)
    setLb(DEFAULTS.lb)
    setActivity(DEFAULTS.activity)
    setGoal(DEFAULTS.goal)
    setPreset(DEFAULTS.preset)
    setCarbPct(DEFAULTS.carb)
    setProteinPct(DEFAULTS.protein)
    setFatPct(DEFAULTS.fat)
  }

  // Switching systems converts the on-screen numbers too, so a value always
  // carries the unit printed next to it (the Body Metrics pattern).
  const switchUnits = (u: Units) => {
    if (u === units) return
    if (u === 'imperial') {
      const cmN = Number(cm)
      if (cm.trim() !== '' && Number.isFinite(cmN)) {
        const totalIn = cmN / 2.54
        const ftPart = Math.floor(totalIn / 12)
        setFt(String(ftPart))
        setInch(String(Math.round((totalIn - ftPart * 12) * 10) / 10))
      }
      const kgN = Number(kg)
      if (kg.trim() !== '' && Number.isFinite(kgN)) setLb(String(Math.round((kgN / 0.45359237) * 10) / 10))
    } else {
      const ftN = Number(ft)
      const inN = Number(inch)
      if ((ft.trim() !== '' || inch.trim() !== '') && Number.isFinite(ftN) && Number.isFinite(inN)) {
        setCm(String(Math.round((ftN * 12 + inN) * 2.54 * 10) / 10))
      }
      const lbN = Number(lb)
      if (lb.trim() !== '' && Number.isFinite(lbN)) setKg(String(Math.round(lbN * 0.45359237 * 10) / 10))
    }
    setUnits(u)
  }

  // Parse and validate: helpers return numbers, or refusal sentences.
  const ageR = ageNum(age)
  const hR = heightCm(units, cm, ft, inch)
  const wR = weightKg(units, kg, lb)
  const splitR = splitOf(preset, carbPct, proteinPct, fatPct)

  const ageTouched = age.trim() !== ''
  const heightTouched = units === 'metric' ? cm.trim() !== '' : ft.trim() !== '' || inch.trim() !== ''
  const weightTouched = units === 'metric' ? kg.trim() !== '' : lb.trim() !== ''
  const customTouched = carbPct.trim() !== '' || proteinPct.trim() !== '' || fatPct.trim() !== ''

  const ageRefusal = ageTouched && typeof ageR === 'string' ? ageR : null
  const heightRefusal = heightTouched && typeof hR === 'string' ? hR : null
  const weightRefusal = weightTouched && typeof wR === 'string' ? wR : null
  const splitRefusal = preset === 'custom' && customTouched && typeof splitR === 'string' ? splitR : null
  const firstRefusal = [ageRefusal, heightRefusal, weightRefusal, splitRefusal].find((s) => s !== null) ?? null
  const splitInvalid = splitRefusal !== null

  const results = computeAll(ageR, hR, wR, splitR, sex, units, activity, goal)
  const act = ACT_BY_ID[activity]

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <span id="cal-sex-label" className="text-sm font-medium">Sex</span>
          <RadioGroup
            aria-labelledby="cal-sex-label"
            value={sex}
            onValueChange={(v) => setSex(v as Sex)}
            className="flex gap-4"
          >
            {SEXES.map((s) => (
              <Label key={s} htmlFor={`cal-sex-${s}`} className="flex cursor-pointer items-center gap-2 font-normal">
                <RadioGroupItem value={s} id={`cal-sex-${s}`} />
                {s === 'male' ? 'Male' : 'Female'}
              </Label>
            ))}
          </RadioGroup>
        </div>
        <div className="min-w-0 space-y-1.5">
          <span id="cal-units-label" className="text-sm font-medium">Units</span>
          <RadioGroup
            aria-labelledby="cal-units-label"
            value={units}
            onValueChange={(v) => switchUnits(v as Units)}
            className="flex gap-4"
          >
            {(['metric', 'imperial'] as const).map((u) => (
              <Label key={u} htmlFor={`cal-units-${u}`} className="flex cursor-pointer items-center gap-2 font-normal">
                <RadioGroupItem value={u} id={`cal-units-${u}`} />
                {u === 'metric' ? 'Metric (cm, kg)' : 'Imperial (ft + in, lb)'}
              </Label>
            ))}
          </RadioGroup>
        </div>
      </div>

      {units === 'metric' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <NumField id="cal-age" label="Age (years, 10 to 100)" value={age} onChange={setAge} invalid={ageRefusal !== null} refusal={ageRefusal} />
          <NumField id="cal-height" label="Height (cm)" value={cm} onChange={setCm} invalid={heightRefusal !== null} refusal={heightRefusal} />
          <NumField id="cal-weight" label="Weight (kg)" value={kg} onChange={setKg} invalid={weightRefusal !== null} refusal={weightRefusal} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <NumField id="cal-age" label="Age (years, 10 to 100)" value={age} onChange={setAge} invalid={ageRefusal !== null} refusal={ageRefusal} />
          <NumField id="cal-height-ft" label="Height (ft)" value={ft} onChange={setFt} invalid={heightRefusal !== null} refusal={heightRefusal} />
          <NumField id="cal-height-in" label="Height (in)" value={inch} onChange={setInch} />
          <NumField id="cal-weight" label="Weight (lb)" value={lb} onChange={setLb} invalid={weightRefusal !== null} refusal={weightRefusal} />
        </div>
      )}

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="cal-activity">Activity level</Label>
        <Select value={activity} onValueChange={(v) => setActivity(v as ActivityId)}>
          <SelectTrigger id="cal-activity" className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTIVITY_ORDER.map((id) => {
              const a = ACT_BY_ID[id]
              return (
                <SelectItem key={id} value={id}>
                  {a.label} ×{a.mult} ({a.note})
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {act.label}: {act.note}; the TDEE multiplier is ×{act.mult}.
        </p>
      </div>

      <div className="min-w-0 space-y-1.5">
        <span id="cal-goal-label" className="text-sm font-medium">Goal (kcal/day)</span>
        <RadioGroup
          aria-labelledby="cal-goal-label"
          value={goal}
          onValueChange={(v) => setGoal(v as GoalId)}
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
        >
          {GOAL_ORDER.map((id) => {
            const g = GOAL_BY_ID[id]
            return (
              <Label
                key={id}
                htmlFor={`cal-goal-${id}`}
                className={cn(
                  'flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-normal',
                  goal === id ? 'border-primary/40 bg-primary/5' : 'bg-background',
                )}
              >
                <RadioGroupItem value={id} id={`cal-goal-${id}`} />
                <span className="min-w-0">
                  {g.label} <span className="tabular-nums">{deltaLabel(g.delta)}</span>
                </span>
              </Label>
            )
          })}
        </RadioGroup>
      </div>

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="cal-macro-preset">Macro preset</Label>
        <Select value={preset} onValueChange={(v) => setPreset(v as MacroPreset)}>
          <SelectTrigger id="cal-macro-preset" className="w-full min-w-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRESET_ORDER.map((id) => (
              <SelectItem key={id} value={id}>
                {PRESET_LABELS[id]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {preset === 'custom' && (
          <div className="grid grid-cols-3 gap-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="cal-carb">Carbs %</Label>
              <Input
                id="cal-carb"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                value={carbPct}
                onChange={(e) => setCarbPct(e.target.value)}
                aria-invalid={splitInvalid || undefined}
                className="font-mono"
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="cal-protein-pct">Protein %</Label>
              <Input
                id="cal-protein-pct"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                value={proteinPct}
                onChange={(e) => setProteinPct(e.target.value)}
                aria-invalid={splitInvalid || undefined}
                className="font-mono"
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="cal-fat-pct">Fat %</Label>
              <Input
                id="cal-fat-pct"
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                value={fatPct}
                onChange={(e) => setFatPct(e.target.value)}
                aria-invalid={splitInvalid || undefined}
                className="font-mono"
              />
            </div>
          </div>
        )}
        {preset === 'custom' && !customTouched && typeof splitR === 'string' && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Type three percentages; they do not have to sum to 100, the tool scales them by proportion.
          </p>
        )}
        {splitRefusal && <p className="text-xs leading-relaxed text-destructive">{splitRefusal}</p>}
      </div>

      <div className="space-y-4" aria-live="polite">
        {results ? (
          <>
            {results.floorHit && (
              <div className="flex items-start gap-2 rounded-xl border border-warning/60 bg-warning/15 px-4 py-3">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p className="text-sm leading-relaxed">
                  At <span className="font-medium tabular-nums">{fmt(results.targetFig)} kcal</span>, this target sits below the commonly
                  cited daily minimum for your sex; long intakes this low deserve professional supervision.
                </p>
              </div>
            )}

            <div className="min-w-0 rounded-xl border bg-card p-4">
              <h2 className="text-sm font-semibold">Calories per day</h2>
              <p className="mt-1 text-xs text-muted-foreground">BMR by Mifflin-St Jeor, times activity, plus the goal delta</p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <Well label="BMR at rest" figure={fmt(results.bmrFig)} unit="kcal" note={results.bmrLine} />
                <Well
                  label={`TDEE, ${results.actLabel.toLowerCase()} activity`}
                  figure={fmt(results.tdeeFig)}
                  unit="kcal"
                  note={results.tdeeLine}
                  testid="calorie-tdee"
                />
                <Well
                  primary
                  label={`Daily target (${results.goalLabel.toLowerCase()})`}
                  figure={fmt(results.targetFig)}
                  unit="kcal"
                  note={results.targetLine}
                  testid="calorie-target"
                />
              </div>
            </div>

            <div className="min-w-0 rounded-xl border bg-card p-4">
              <h2 className="text-sm font-semibold">Body mass index</h2>
              <p className="mt-1 text-xs text-muted-foreground">The WHO bands, plus the weight range this height implies</p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <div className="min-w-0 rounded-lg border bg-muted/30 px-3.5 py-3">
                  <p className="text-xs font-medium text-muted-foreground">BMI and band</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-semibold tracking-[-0.02em] tabular-nums">{results.bmi.toFixed(1)}</span>
                    <Badge
                      variant="outline"
                      className={
                        results.bandName === 'Healthy'
                          ? 'border-primary/40 bg-primary/10 text-primary'
                          : 'border bg-muted text-muted-foreground'
                      }
                    >
                      {results.bandName} ({results.bandRange})
                    </Badge>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground tabular-nums">{results.bmiLine}</p>
                </div>
                <div className="min-w-0 rounded-lg border bg-muted/30 px-3.5 py-3">
                  <p className="text-xs font-medium text-muted-foreground">Healthy weight at {fmt(results.hM)} m</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{results.rangePrimary}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground tabular-nums">{results.rangeSub}</p>
                </div>
              </div>
            </div>

            <div className="min-w-0 rounded-xl border bg-card p-4">
              <h2 className="text-sm font-semibold">Macros at the target</h2>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {PRESET_LABELS[preset]} at {fmt(results.targetFig)} kcal/day
              </p>
              {results.scaledFrom && (
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground tabular-nums">
                  The custom split applies by proportion: your split was {results.scaledFrom}; scaled to{' '}
                  {fmt(results.carbs, 1)}/{fmt(results.protein, 1)}/{fmt(results.fat, 1)}.
                </p>
              )}
              <div className="overflow-x-auto">
              <table className="mt-3 w-full text-sm">
                <caption className="sr-only">Carb, protein and fat amounts at the target calories</caption>
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th scope="col" className="pb-2 font-medium">Macro</th>
                    <th scope="col" className="pb-2 text-right font-medium">Percent</th>
                    <th scope="col" className="pb-2 text-right font-medium">kcal</th>
                    <th scope="col" className="pb-2 text-right font-medium">Grams</th>
                  </tr>
                </thead>
                <tbody data-testid="calorie-macro-grams">
                  {MACRO_ROWS.map((row) => {
                    const pct = results[row.key]
                    const kcal = (results.targetFig * pct) / 100
                    const grams = Math.round(kcal / row.perGram)
                    return (
                      <tr key={row.key} className="border-t">
                        <td className="py-2 pr-2 font-medium">{row.label}</td>
                        <td className="py-2 text-right tabular-nums">{fmt(pct, 1)}%</td>
                        <td className="py-2 text-right tabular-nums">{fmt(kcal)}</td>
                        <td className="py-2 text-right tabular-nums">{fmt(grams, 0)} g</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground tabular-nums">
                Grams = kcal × percent ÷ 100 ÷ 4 for carbs and protein, ÷ 9 for fat, all at the {fmt(results.targetFig)} kcal target.
              </p>
            </div>
          </>
        ) : (
          <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            {firstRefusal ?? 'Results wait for a valid age, height, weight and macro split; each refusal is named under its own field.'}
          </p>
        )}
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        These are estimates from published equations, not medical advice; a doctor or dietitian plans real intakes.
      </p>

      <PrivacyStrip detail="Every number is computed in this tab from the equations printed beside it: no network, no storage, reload resets the panel." />
    </div>
  )
}

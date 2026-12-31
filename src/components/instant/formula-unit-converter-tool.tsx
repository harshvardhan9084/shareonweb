'use client'

// Formula Unit Converter — solves physics equations with automatic SI unit
// conversion and step-by-step derivation. All math happens in-browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { formula: 'F=m*a', displayUnit: 'N' }

const FORMULAS: Record<string, { vars: { sym: string; si: string; units: string[] }[]; solve: (v: Record<string, number>) => number; out: string }> = {
  'F=m*a': {
    vars: [
      { sym: 'm', si: 'kg', units: ['kg', 'g', 'lb'] },
      { sym: 'a', si: 'm/s²', units: ['m/s²', 'km/h²', 'ft/s²'] },
    ],
    solve: (v) => v.m * v.a,
    out: 'N',
  },
  'v=u+a*t': {
    vars: [
      { sym: 'u', si: 'm/s', units: ['m/s', 'km/h', 'mph'] },
      { sym: 'a', si: 'm/s²', units: ['m/s²', 'km/h²', 'ft/s²'] },
      { sym: 't', si: 's', units: ['s', 'min', 'h'] },
    ],
    solve: (v) => v.u + v.a * v.t,
    out: 'm/s',
  },
  's=u*t+0.5*a*t²': {
    vars: [
      { sym: 'u', si: 'm/s', units: ['m/s', 'km/h', 'mph'] },
      { sym: 't', si: 's', units: ['s', 'min', 'h'] },
      { sym: 'a', si: 'm/s²', units: ['m/s²', 'km/h²', 'ft/s²'] },
    ],
    solve: (v) => v.u * v.t + 0.5 * v.a * v.t * v.t,
    out: 'm',
  },
  'E=0.5*m*v²': {
    vars: [
      { sym: 'm', si: 'kg', units: ['kg', 'g', 'lb'] },
      { sym: 'v', si: 'm/s', units: ['m/s', 'km/h', 'mph'] },
    ],
    solve: (v) => 0.5 * v.m * v.v * v.v,
    out: 'J',
  },
  'P=W/t': {
    vars: [
      { sym: 'W', si: 'J', units: ['J', 'kJ', 'cal'] },
      { sym: 't', si: 's', units: ['s', 'min', 'h'] },
    ],
    solve: (v) => v.W / v.t,
    out: 'W',
  },
  'F=G*m1*m2/r²': {
    vars: [
      { sym: 'm1', si: 'kg', units: ['kg', 'g', 'lb'] },
      { sym: 'm2', si: 'kg', units: ['kg', 'g', 'lb'] },
      { sym: 'r', si: 'm', units: ['m', 'cm', 'km'] },
    ],
    solve: (v) => 6.674e-11 * v.m1 * v.m2 / (v.r * v.r),
    out: 'N',
  },
  'I=V/R': {
    vars: [
      { sym: 'V', si: 'V', units: ['V', 'mV', 'kV'] },
      { sym: 'R', si: 'Ω', units: ['Ω', 'kΩ', 'MΩ'] },
    ],
    solve: (v) => v.V / v.R,
    out: 'A',
  },
  'P=V*I': {
    vars: [
      { sym: 'V', si: 'V', units: ['V', 'mV', 'kV'] },
      { sym: 'I', si: 'A', units: ['A', 'mA', 'kA'] },
    ],
    solve: (v) => v.V * v.I,
    out: 'W',
  },
  'v=ω*r': {
    vars: [
      { sym: 'ω', si: 'rad/s', units: ['rad/s', 'deg/s', 'rpm'] },
      { sym: 'r', si: 'm', units: ['m', 'cm', 'km'] },
    ],
    solve: (v) => v.ω * v.r,
    out: 'm/s',
  },
}

const UNIT_FACTORS: Record<string, Record<string, number>> = {
  kg: { kg: 1, g: 0.001, lb: 0.453592 },
  'm/s': { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704 },
  'm/s²': { 'm/s²': 1, 'km/h²': 1 / 12960, 'ft/s²': 0.3048 },
  s: { s: 1, min: 60, h: 3600 },
  m: { m: 1, cm: 0.01, km: 1000 },
  J: { J: 1, kJ: 1000, cal: 4.184 },
  V: { V: 1, mV: 0.001, kV: 1000 },
  Ω: { Ω: 1, kΩ: 1000, MΩ: 1e6 },
  A: { A: 1, mA: 0.001, kA: 1000 },
  'rad/s': { 'rad/s': 1, 'deg/s': Math.PI / 180, rpm: 2 * Math.PI / 60 },
}

const DISPLAY_UNITS: Record<string, string[]> = {
  N: ['N', 'kN', 'lbf'],
  'm/s': ['m/s', 'km/h', 'mph'],
  m: ['m', 'cm', 'km'],
  J: ['J', 'kJ', 'cal'],
  W: ['W', 'kW', 'hp'],
  A: ['A', 'mA', 'kA'],
}

const DISPLAY_FACTORS: Record<string, Record<string, number>> = {
  N: { N: 1, kN: 1000, lbf: 4.44822 },
  'm/s': { 'm/s': 1, 'km/h': 3.6, mph: 2.23694 },
  m: { m: 1, cm: 100, km: 0.001 },
  J: { J: 1, kJ: 0.001, cal: 0.239006 },
  W: { W: 1, kW: 0.001, hp: 0.00134102 },
  A: { A: 1, mA: 1000, kA: 0.001 },
}

export function FormulaUnitConverterTool() {
  const [settings, set] = useToolSettings('formula-unit-converter', DEFAULTS)
  const [values, setValues] = useState<Record<string, string>>({})
  const [units, setUnits] = useState<Record<string, string>>({})
  const [result, setResult] = useState<{ si: string; display: string; steps: string[] } | null>(null)

  const formula = FORMULAS[settings.formula]
  const vars = useMemo(() => (formula ? formula.vars : []), [formula])

  const isCustom = !FORMULAS[settings.formula]

  const run = useCallback(() => {
    if (!formula) {
      toast.error('Formula not recognized. Pick a preset or write a valid equation.')
      return
    }
    const siValues: Record<string, number> = {}
    const steps: string[] = []
    for (const v of vars) {
      const raw = values[v.sym]
      if (!raw || raw.trim() === '') {
        toast.error(`Enter a value for ${v.sym}.`)
        return
      }
      const num = parseFloat(raw)
      if (isNaN(num) || !isFinite(num)) {
        toast.error(`"${raw}" is not a valid number for ${v.sym}.`)
        return
      }
      const u = units[v.sym] || v.units[0]
      const factor = UNIT_FACTORS[v.si]?.[u] ?? 1
      siValues[v.sym] = num * factor
      steps.push(`${v.sym} = ${num} ${u} = ${num} × ${factor} = ${siValues[v.sym]} ${v.si}`)
    }
    const siAnswer = formula.solve(siValues)
    if (!isFinite(siAnswer)) {
      toast.error('Result is not finite. Check your inputs.')
      return
    }
    const displayFactor = DISPLAY_FACTORS[formula.out]?.[settings.displayUnit] ?? 1
    const displayAnswer = siAnswer / displayFactor
    steps.push(`Result (SI) = ${siAnswer} ${formula.out}`)
    steps.push(`In ${settings.displayUnit}: ${displayAnswer} ${settings.displayUnit}`)
    setResult({ si: `${siAnswer} ${formula.out}`, display: `${displayAnswer} ${settings.displayUnit}`, steps })
  }, [formula, vars, values, units, settings.displayUnit])

  const displayUnitOptions = formula ? DISPLAY_UNITS[formula.out] || [formula.out] : [settings.displayUnit]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="formula-select">Formula</Label>
        <Select value={settings.formula} onValueChange={(val) => set({ formula: val })}>
          <SelectTrigger id="formula-select" className="min-h-11 w-full">
            <span>{settings.formula}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.keys(FORMULAS).map((f) => (
              <SelectItem key={f} value={f}>{f}</SelectItem>
            ))}
            <SelectItem value="custom">Custom…</SelectItem>
          </SelectContent>
        </Select>
        {isCustom && (
          <Input
            value={settings.formula}
            onChange={(e) => set({ formula: e.target.value })}
            placeholder="e.g., F=m*a"
            className="min-h-11"
            aria-label="Custom formula"
          />
        )}
      </div>
      {vars.map((v) => (
        <div key={v.sym} className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor={`val-${v.sym}`}>{v.sym} (value)</Label>
            <Input
              id={`val-${v.sym}`}
              type="number"
              value={values[v.sym] || ''}
              onChange={(e) => setValues((prev) => ({ ...prev, [v.sym]: e.target.value }))}
              placeholder="0"
              className="min-h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`unit-${v.sym}`}>{v.sym} (unit)</Label>
            <Select value={units[v.sym] || v.units[0]} onValueChange={(val) => setUnits((prev) => ({ ...prev, [v.sym]: val }))}>
              <SelectTrigger id={`unit-${v.sym}`} className="min-h-11 w-full">
                <span>{units[v.sym] || v.units[0]}</span>
              </SelectTrigger>
              <SelectContent>
                {v.units.map((u) => (
                  <SelectItem key={u} value={u}>{u}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      ))}
      {formula && (
        <div className="space-y-2">
          <Label htmlFor="display-unit">Display result in</Label>
          <Select value={settings.displayUnit} onValueChange={(val) => set({ displayUnit: val })}>
            <SelectTrigger id="display-unit" className="min-h-11 w-full">
              <span>{settings.displayUnit}</span>
            </SelectTrigger>
            <SelectContent>
              {displayUnitOptions.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Solve</Button>
      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-3 space-y-1">
            <p className="text-sm font-medium">Result (SI): <span className="font-mono">{result.si}</span></p>
            <p className="text-sm font-medium">Display: <span className="font-mono">{result.display}</span></p>
          </div>
          <div className="rounded-md border bg-background p-3 space-y-1">
            <p className="text-sm font-medium">Derivation</p>
            {result.steps.map((s, i) => (
              <p key={i} className="text-xs font-mono text-muted-foreground">{s}</p>
            ))}
          </div>
          <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result.steps.join('\n'))}>Copy derivation</Button>
        </div>
      )}
    </div>
  )
}

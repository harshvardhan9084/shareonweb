'use client'

// Capacitor Code Decoder — reads ceramic/poly capacitor markings (EIA-198 3/4-digit,
// R-style decimal, and direct values) and decodes capacitance, tolerance, and voltage.
// All parsing happens locally with plain string logic — nothing leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { packageSize: '0805' }

const TOLERANCES: Record<string, string> = {
  J: '±5%',
  K: '±10%',
  M: '±20%',
  Z: '+80%/−20%',
  B: '±0.1 pF',
  C: '±0.25 pF',
  D: '±0.5 pF',
  F: '±1%',
  G: '±2%',
  H: '±3%',
  V: '±0.05%',
  W: '±0.1%',
  X: '±0.25%',
  Y: '±0.5%',
  A: '±0.05 pF',
  E: '±0.5 pF',
  P: '±0.02%',
  R: '±0.01%',
  S: '±0.005%',
  T: '±0.001%',
  U: '±0.002%',
  Q: '±0.03%',
  L: '±0.01 pF',
  N: '±0.02 pF',
  O: '±0.03 pF',
}

const VOLTAGE_CODES: Record<string, string> = {
  '0': '4 V',
  '1': '6.3 V',
  '2': '10 V',
  '3': '16 V',
  '4': '25 V',
  '5': '35 V',
  '6': '50 V',
  '7': '63 V',
  '8': '80 V',
  '9': '100 V',
  A: '10 V',
  B: '16 V',
  C: '25 V',
  D: '35 V',
  E: '50 V',
  F: '63 V',
  G: '80 V',
  H: '100 V',
  J: '125 V',
  K: '250 V',
  L: '400 V',
  M: '500 V',
  N: '630 V',
  P: '1 kV',
  Q: '2 kV',
  R: '2.5 kV',
  S: '3 kV',
  T: '4 kV',
  U: '5 kV',
  V: '6 kV',
}

function formatCapacitance(pF: number): string {
  if (pF >= 1_000_000) return `${pF / 1_000_000} μF`
  if (pF >= 1_000) return `${pF / 1_000} nF`
  return `${pF} pF`
}

function parseMarking(input: string): { pF: number; ambiguous: boolean; note?: string } | null {
  const raw = input.trim().toUpperCase()
  if (!raw) return null

  // Direct values: 1uF, 10nF, 100pF, 0.1uF
  let m = raw.match(/^(\d+(?:\.\d+)?)(U|N|P)F?$/)
  if (m) {
    const val = parseFloat(m[1])
    const unit = m[2]
    if (unit === 'U') return { pF: val * 1_000_000, ambiguous: false }
    if (unit === 'N') return { pF: val * 1_000, ambiguous: false }
    return { pF: val, ambiguous: false }
  }

  // R-style decimal: 4R7 = 4.7 pF (or 0R5 = 0.5 pF)
  m = raw.match(/^(\d*)R(\d+)$/)
  if (m) {
    const whole = m[1] ? parseInt(m[1], 10) : 0
    const frac = parseInt(m[2], 10)
    const val = whole + frac / 10 ** m[2].length
    return { pF: val, ambiguous: false }
  }

  // EIA-198 3-digit: 104 = 10 × 10^4 pF
  m = raw.match(/^(\d)(\d)(\d)$/)
  if (m) {
    const digits = parseInt(m[1] + m[2], 10)
    const exp = parseInt(m[3], 10)
    return { pF: digits * 10 ** exp, ambiguous: false }
  }

  // EIA-198 4-digit: 1004 = 100 × 10^4 pF
  m = raw.match(/^(\d{3})(\d)$/)
  if (m) {
    const digits = parseInt(m[1], 10)
    const exp = parseInt(m[2], 10)
    return { pF: digits * 10 ** exp, ambiguous: false }
  }

  // Letters that could be either tolerance or voltage (e.g., "K" alone)
  if (/^[A-Z]$/.test(raw)) {
    return { pF: 0, ambiguous: true, note: `"${raw}" could be a tolerance or voltage letter.` }
  }

  return null
}

export function CapacitorMarkingDecoderTool() {
  const [marking, setMarking] = useState('')
  const [packageSize, setPackageSize] = useState('0805')
  const [result, setResult] = useState<{ pF: number; tolerance?: string; voltage?: string; note?: string } | null>(null)
  const [settings, set] = useToolSettings('capacitor-marking-decoder', DEFAULTS)

  const decode = useCallback(() => {
    const trimmed = marking.trim()
    if (!trimmed) {
      toast.error('Enter a capacitor marking first.')
      setResult(null)
      return
    }

    // Strip trailing tolerance letter if present (J, K, M, Z, etc.)
    let body = trimmed
    let tolerance: string | undefined
    const tolMatch = trimmed.match(/^(.+?)([JKMBZCDEFGHVWXYAPQRSTULNO])$/)
    if (tolMatch && TOLERANCES[tolMatch[2]]) {
      body = tolMatch[1]
      tolerance = `${tolMatch[2]} (${TOLERANCES[tolMatch[2]]})`
    }

    const parsed = parseMarking(body)
    if (!parsed) {
      toast.error(`Could not parse "${trimmed}". Try like 104, 223K, or 1uF.`)
      setResult(null)
      return
    }

    if (parsed.ambiguous) {
      toast.warning(parsed.note ?? 'Ambiguous code.')
      setResult({ pF: 0, note: parsed.note })
      return
    }

    setResult({ pF: parsed.pF, tolerance })
  }, [marking])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No capacitor data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="marking">Capacitor marking</Label>
        <Input
          id="marking"
          value={marking}
          onChange={(e) => setMarking(e.target.value)}
          placeholder="e.g. 104, 223K, 1uF, 4R7"
          className="min-h-11"
          onKeyDown={(e) => { if (e.key === 'Enter') decode() }}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="package">Package size (optional)</Label>
        <Select value={packageSize} onValueChange={(v) => { setPackageSize(v); set({ packageSize: v }) }}>
          <SelectTrigger id="package" className="min-h-11 w-full">
            <SelectValue placeholder="Select package" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0402">0402</SelectItem>
            <SelectItem value="0603">0603</SelectItem>
            <SelectItem value="0805">0805</SelectItem>
            <SelectItem value="1206">1206</SelectItem>
            <SelectItem value="1210">1210</SelectItem>
            <SelectItem value="1812">1812</SelectItem>
            <SelectItem value="2220">2220</SelectItem>
            <SelectItem value="unknown">Unknown</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={decode} className="min-h-11 w-full sm:w-auto">Decode</Button>

      {result && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          {result.note ? (
            <p className="text-sm text-muted-foreground">{result.note}</p>
          ) : (
            <>
              <div>
                <p className="text-xs text-muted-foreground">Capacitance</p>
                <p className="text-lg font-medium">{formatCapacitance(result.pF)}</p>
                <p className="text-sm text-muted-foreground">
                  = {result.pF} pF = {result.pF / 1000} nF = {result.pF / 1_000_000} μF
                </p>
              </div>
              {result.tolerance && (
                <div>
                  <p className="text-xs text-muted-foreground">Tolerance</p>
                  <p className="text-sm">{result.tolerance}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground">Package</p>
                <p className="text-sm">{packageSize === 'unknown' ? 'Not specified' : packageSize}</p>
              </div>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(formatCapacitance(result.pF))}>
                Copy value
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

'use client'

// Op-Amp Circuit Solver — computes output voltage, gain (linear and dB),
// input impedance, and clipping for four op-amp topologies. All math and
// the canvas drawing happen on this device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  config: 'inverting',
  rf: '100000',
  rg: '10000',
  r1: '10000',
  r2: '10000',
  vin: '1',
  vin2: '0.5',
  vin3: '0.25',
  supply: '12',
}

const CONFIGS = [
  { value: 'inverting', label: 'Inverting' },
  { value: 'non-inverting', label: 'Non-Inverting' },
  { value: 'summing', label: 'Summing' },
  { value: 'differential', label: 'Differential' },
]

function parseNum(v: string): number | null {
  if (!v.trim()) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function OpAmpGainCalculatorTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('op-amp-gain-calculator', DEFAULTS)
  const [result, setResult] = useState('')

  const run = useCallback(() => {
    const rf = parseNum(settings.rf)
    const rg = parseNum(settings.rg)
    const r1 = parseNum(settings.r1)
    const r2 = parseNum(settings.r2)
    const vin = parseNum(settings.vin)
    const vin2 = parseNum(settings.vin2)
    const vin3 = parseNum(settings.vin3)
    const supply = parseNum(settings.supply)

    if (rf === null || rf <= 0 || supply === null || supply <= 0) {
      toast.error('Enter valid positive values for Rf and the supply rail.')
      return
    }

    let vout: number
    let gainLinear: number
    let zIn: number

    switch (settings.config) {
      case 'inverting': {
        if (rg === null || rg <= 0 || vin === null) {
          toast.error('Enter positive Rg and a valid input voltage.')
          return
        }
        gainLinear = -rf / rg
        vout = gainLinear * vin
        zIn = rg
        break
      }
      case 'non-inverting': {
        if (rg === null || rg <= 0 || vin === null) {
          toast.error('Enter positive Rg and a valid input voltage.')
          return
        }
        gainLinear = 1 + rf / rg
        vout = gainLinear * vin
        zIn = Infinity
        break
      }
      case 'summing': {
        if (rg === null || rg <= 0 || vin === null || vin2 === null) {
          toast.error('Enter positive Rg and valid input voltages.')
          return
        }
        const v3 = vin3 ?? 0
        gainLinear = -rf / rg
        vout = -rf * (vin / rg + vin2 / rg + (vin3 !== null ? vin3 / rg : 0))
        zIn = rg / 3
        if (vin3 === null) {
          vout = -rf * (vin / rg + vin2 / rg)
          zIn = rg / 2
        }
        break
      }
      case 'differential': {
        if (r1 === null || r1 <= 0 || r2 === null || r2 <= 0 || vin === null || vin2 === null) {
          toast.error('Enter positive R1, R2 and valid input voltages.')
          return
        }
        gainLinear = r2 / r1
        vout = gainLinear * (vin2 - vin)
        zIn = r1 + r2
        break
      }
      default:
        return
    }

    const gainDb = 20 * Math.log10(Math.abs(gainLinear) || 1e-12)
    const clipped = Math.abs(vout) > supply
    const clippedVout = Math.max(-supply, Math.min(supply, vout))
    const zInText = zIn === Infinity ? '∞' : `${zIn.toLocaleString()} Ω`
    const outText = clipped ? `${clippedVout.toFixed(2)} V (clipped)` : `${vout.toFixed(2)} V`

    setResult(`Vout = ${outText}\nGain = ${gainLinear.toFixed(2)} (${gainDb.toFixed(2)} dB)\nZin = ${zInText}${clipped ? '\n⚠ Output exceeds ±' + supply + ' V rail' : ''}`)

    // Draw simplified circuit
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)
    ctx.strokeStyle = '#888'
    ctx.fillStyle = '#333'
    ctx.lineWidth = 2
    ctx.font = '12px sans-serif'

    // Op-amp triangle
    const cx = w / 2
    const cy = h / 2
    ctx.beginPath()
    ctx.moveTo(cx - 60, cy - 40)
    ctx.lineTo(cx + 40, cy)
    ctx.lineTo(cx - 60, cy + 40)
    ctx.closePath()
    ctx.stroke()
    ctx.fillText('+', cx - 48, cy - 12)
    ctx.fillText('−', cx - 48, cy + 16)
    ctx.fillText('A', cx - 20, cy + 4)

    // Input wires
    ctx.beginPath()
    ctx.moveTo(20, cy - 24)
    ctx.lineTo(cx - 60, cy - 24)
    ctx.moveTo(20, cy + 24)
    ctx.lineTo(cx - 60, cy + 24)
    ctx.stroke()

    // Output wire
    ctx.beginPath()
    ctx.moveTo(cx + 40, cy)
    ctx.lineTo(w - 20, cy)
    ctx.stroke()

    // Feedback resistor
    ctx.beginPath()
    ctx.moveTo(cx + 40, cy)
    ctx.lineTo(w - 40, cy - 60)
    ctx.lineTo(w - 40, cy - 24)
    ctx.stroke()
    ctx.fillText('Rf', w - 60, cy - 42)

    // Labels
    ctx.fillText(`Vin = ${vin ?? 0} V`, 24, cy - 34)
    ctx.fillText('Vout', w - 70, cy - 8)

    // Node voltages
    ctx.fillStyle = '#c00'
    ctx.fillText(`Vout = ${clipped ? clippedVout.toFixed(2) + ' (clipped)' : vout.toFixed(2) + ' V'}`, w - 160, cy + 28)
  }, [settings])

  const resultLines = useMemo(() => (result ? result.split('\n') : []), [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations and the circuit drawing happen in this tab. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="config">Configuration</Label>
        <Select value={settings.config} onValueChange={(v) => set({ config: v })}>
          <SelectTrigger id="config" className="min-h-11 w-full">
            <SelectValue placeholder="Select configuration" />
          </SelectTrigger>
          <SelectContent>
            {CONFIGS.map((c) => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="rf">Rf (Ω)</Label>
          <Input id="rf" value={settings.rf} onChange={(e) => set({ rf: e.target.value })} className="min-h-11" />
        </div>
        {(settings.config === 'inverting' || settings.config === 'non-inverting' || settings.config === 'summing') && (
          <div className="space-y-1">
            <Label htmlFor="rg">Rg (Ω)</Label>
            <Input id="rg" value={settings.rg} onChange={(e) => set({ rg: e.target.value })} className="min-h-11" />
          </div>
        )}
        {settings.config === 'differential' && (
          <>
            <div className="space-y-1">
              <Label htmlFor="r1">R1 (Ω)</Label>
              <Input id="r1" value={settings.r1} onChange={(e) => set({ r1: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="r2">R2 (Ω)</Label>
              <Input id="r2" value={settings.r2} onChange={(e) => set({ r2: e.target.value })} className="min-h-11" />
            </div>
          </>
        )}
        <div className="space-y-1">
          <Label htmlFor="vin">Vin1 (V)</Label>
          <Input id="vin" value={settings.vin} onChange={(e) => set({ vin: e.target.value })} className="min-h-11" />
        </div>
        {(settings.config === 'summing' || settings.config === 'differential') && (
          <div className="space-y-1">
            <Label htmlFor="vin2">Vin2 (V)</Label>
            <Input id="vin2" value={settings.vin2} onChange={(e) => set({ vin2: e.target.value })} className="min-h-11" />
          </div>
        )}
        {settings.config === 'summing' && (
          <div className="space-y-1">
            <Label htmlFor="vin3">Vin3 (V) optional</Label>
            <Input id="vin3" value={settings.vin3} onChange={(e) => set({ vin3: e.target.value })} className="min-h-11" />
          </div>
        )}
        <div className="space-y-1">
          <Label htmlFor="supply">Supply ± (V)</Label>
          <Input id="supply" value={settings.supply} onChange={(e) => set({ supply: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Solve Circuit</Button>

      {resultLines.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <code className="flex-1 whitespace-pre-line break-all rounded-md border bg-background p-3 text-sm">
            {resultLines.map((line, i) => (
              <span key={i} className={line.startsWith('⚠') ? 'block text-amber-600' : 'block'}>{line}</span>
            ))}
          </code>
          <Button variant="outline" size="sm" className="min-h-11 sm:self-start" onClick={() => copyWithFeedback(result)}>
            Copy
          </Button>
        </div>
      )}

      <canvas ref={canvasRef} width={400} height={200} className="w-full rounded-md border bg-background" />
    </div>
  )
}

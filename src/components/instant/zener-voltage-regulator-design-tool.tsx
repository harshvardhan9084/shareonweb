'use client'

// Zener Regulator Design — computes the series resistor, load voltage range,
// and zener power dissipation for a zener shunt regulator. Everything is
// computed locally with plain math and drawn on a canvas in this tab.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  vinMin: '12',
  vinMax: '15',
  vz: '5.1',
  ilMin: '0',
  ilMax: '20',
  pzMax: '0.5',
  tolerance: '5',
}

const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]

function nearestE12(r: number): number {
  if (!isFinite(r) || r <= 0) return 0
  const decade = Math.pow(10, Math.floor(Math.log10(r)))
  const norm = r / decade
  let best = E12[0]
  let bestDiff = Math.abs(norm - E12[0])
  for (const v of E12) {
    const d = Math.abs(norm - v)
    if (d < bestDiff) { bestDiff = d; best = v }
  }
  return best * decade
}

function fmt(n: number, digits = 2): string {
  if (!isFinite(n)) return '—'
  return n.toFixed(digits)
}

export function ZenerVoltageRegulatorDesignTool() {
  const [settings, set] = useToolSettings('zener-voltage-regulator-design', DEFAULTS)
  const [results, setResults] = useState<null | {
    r: number; rStd: number; vLoadMin: number; vLoadTyp: number; vLoadMax: number;
    pzMaxActual: number; pass: boolean; worstPass: boolean; worstRMin: number; worstRMax: number;
    worstPzMax: number; worstVLoadMin: number; worstVLoadMax: number;
  }>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const run = useCallback(() => {
    const vinMin = parseFloat(settings.vinMin)
    const vinMax = parseFloat(settings.vinMax)
    const vz = parseFloat(settings.vz)
    const ilMin = parseFloat(settings.ilMin)
    const ilMax = parseFloat(settings.ilMax)
    const pzMax = parseFloat(settings.pzMax)
    const tol = parseFloat(settings.tolerance) / 100

    if ([vinMin, vinMax, vz, ilMin, ilMax, pzMax].some((n) => !isFinite(n) || n < 0)) {
      toast.error('Enter valid non-negative numbers for all fields.')
      return
    }
    if (vinMin >= vinMax) { toast.error('Minimum input must be less than maximum input.'); return }
    if (ilMin > ilMax) { toast.error('Minimum load current must be ≤ maximum load current.'); return }
    if (vz <= 0 || pzMax <= 0) { toast.error('Zener voltage and power must be positive.'); return }

    // Worst case for R: lowest input, highest load. Zener must stay in regulation.
    const r = (vinMin - vz) / (ilMax / 1000)
    if (r <= 0) { toast.error('Input voltage must exceed zener voltage.'); return }
    const rStd = nearestE12(r)
    if (rStd <= 0) { toast.error('Could not find a standard resistor value.'); return }

    // Zener current at max input and min load (worst for zener power).
    const izMax = (vinMax - vz) / rStd - ilMin / 1000
    const pzMaxActual = vz * Math.max(izMax, 0)

    // Load voltage range (ideal zener).
    const vLoadMin = vz
    const vLoadTyp = vz
    const vLoadMax = vz

    // Tolerance worst-case: R std ±tol%, input fixed.
    const rMin = rStd * (1 - tol)
    const rMax = rStd * (1 + tol)
    const izAtRMin = (vinMax - vz) / rMin - ilMin / 1000
    const pzWorst = vz * Math.max(izAtRMin, 0)
    const izAtRMax = (vinMin - vz) / rMax - ilMax / 1000

    const pass = pzMaxActual <= pzMax && izMax > 0 && izAtRMax > 0
    const worstPass = pzWorst <= pzMax && izAtRMax > 0

    setResults({ r, rStd, vLoadMin, vLoadTyp, vLoadMax, pzMaxActual, pass, worstPass, worstRMin: rMin, worstRMax: rMax, worstPzMax: pzWorst, worstVLoadMin: vz, worstVLoadMax: vz })

    // Draw curve
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width, h = canvas.height
    ctx.clearRect(0, 0, w, h)
    const pad = 40
    const iw = w - pad * 2
    const ih = h - pad * 2
    const maxI = Math.max(ilMax, 10)
    const maxP = Math.max(pzMaxActual, pzMax, 0.05) * 1.2

    // axes
    ctx.strokeStyle = '#888'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(pad, pad); ctx.lineTo(pad, h - pad); ctx.lineTo(w - pad, h - pad); ctx.stroke()
    ctx.fillStyle = '#666'
    ctx.font = '11px sans-serif'
    ctx.fillText('Load current (mA)', w / 2 - 50, h - 10)
    ctx.save(); ctx.translate(14, h / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('Zener power (W)', 0, 0); ctx.restore()

    // power curve
    ctx.strokeStyle = '#e11d48'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i <= 50; i++) {
      const il = ilMin + (ilMax - ilMin) * i / 50
      const iz = (vinMax - vz) / rStd - il / 1000
      const p = vz * Math.max(iz, 0)
      const x = pad + (il / maxI) * iw
      const y = h - pad - (p / maxP) * ih
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.stroke()

    // max power line
    ctx.strokeStyle = '#16a34a'
    ctx.setLineDash([5, 4])
    ctx.beginPath()
    const yMax = h - pad - (pzMax / maxP) * ih
    ctx.moveTo(pad, yMax); ctx.lineTo(w - pad, yMax); ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#16a34a'
    ctx.fillText('Max Pz', w - pad - 45, yMax - 5)
  }, [settings])

  const download = useCallback(() => {
    if (!results) return
    const text = `Zener Regulator Design\nSeries R: ${fmt(results.rStd)} Ω (std ${fmt(results.rStd)} Ω)\nLoad V: ${fmt(results.vLoadMin)} – ${fmt(results.vLoadMax)} V\nZener P max: ${fmt(results.pzMaxActual)} W\nPass: ${results.pass ? 'YES' : 'NO'}\nWorst-case 5% pass: ${results.worstPass ? 'YES' : 'NO'}`
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'zener-regulator-design.txt')
  }, [results])

  const summary = useMemo(() => {
    if (!results) return null
    return results.pass
      ? <Badge className="bg-green-600">Pass</Badge>
      : <Badge variant="destructive">Fail</Badge>
  }, [results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab with the Canvas API. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="vin-min">Min input voltage (V)</Label>
          <Input id="vin-min" type="number" inputMode="decimal" className="min-h-11" value={settings.vinMin} onChange={(e) => set({ vinMin: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vin-max">Max input voltage (V)</Label>
          <Input id="vin-max" type="number" inputMode="decimal" className="min-h-11" value={settings.vinMax} onChange={(e) => set({ vinMax: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vz">Zener voltage (V)</Label>
          <Input id="vz" type="number" inputMode="decimal" className="min-h-11" value={settings.vz} onChange={(e) => set({ vz: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="il-min">Min load current (mA)</Label>
          <Input id="il-min" type="number" inputMode="decimal" className="min-h-11" value={settings.ilMin} onChange={(e) => set({ ilMin: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="il-max">Max load current (mA)</Label>
          <Input id="il-max" type="number" inputMode="decimal" className="min-h-11" value={settings.ilMax} onChange={(e) => set({ ilMax: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pz-max">Max zener power (W)</Label>
          <Input id="pz-max" type="number" inputMode="decimal" className="min-h-11" value={settings.pzMax} onChange={(e) => set({ pzMax: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tol">Resistor tolerance (%)</Label>
          <Select value={settings.tolerance} onValueChange={(v) => set({ tolerance: v })}>
            <SelectTrigger id="tol" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1%</SelectItem>
              <SelectItem value="2">2%</SelectItem>
              <SelectItem value="5">5%</SelectItem>
              <SelectItem value="10">10%</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Design</Button>
        <TwoStepClear question="Clear all inputs and results?" onErase={() => { setResults(null); set(DEFAULTS) }} />
        {results && <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(`R=${fmt(results.rStd)}Ω, Vout=${fmt(results.vLoadTyp)}V, Pass=${results.pass}`)}>Copy summary</Button>}
        {results && <Button variant="outline" className="min-h-11" onClick={download}>Download</Button>}
      </div>
      {results && (
        <>
          <Separator />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border p-3">
              <div className="text-sm text-muted-foreground">Series R (calc)</div>
              <div className="text-lg font-semibold">{fmt(results.r)} Ω</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-sm text-muted-foreground">Series R (std E12)</div>
              <div className="text-lg font-semibold">{fmt(results.rStd)} Ω</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-sm text-muted-foreground">Load voltage</div>
              <div className="text-lg font-semibold">{fmt(results.vLoadMin)} – {fmt(results.vLoadMax)} V</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-sm text-muted-foreground">Zener power (max)</div>
              <div className="text-lg font-semibold">{fmt(results.pzMaxActual)} W</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Spec check:</span>
            {summary}
            {results.worstPass ? <Badge className="bg-green-600">Worst-case pass</Badge> : <Badge variant="destructive">Worst-case fail</Badge>}
          </div>
          <canvas ref={canvasRef} width={600} height={300} className="w-full rounded-md border" />
        </>
      )}
    </div>
  )
}
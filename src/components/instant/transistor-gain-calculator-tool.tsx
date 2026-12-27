'use client'

// Transistor Gain Lab — compute the DC operating point of a common-emitter
// NPN transistor (base current, collector current, VCE, saturation state) and
// visualize the load line and Q-point on a canvas. Everything runs on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  hfe: '100',
  rb: '10000',
  rc: '1000',
  vcc: '5',
}

export function TransistorGainCalculatorTool() {
  const [settings, set] = useToolSettings('transistor-gain-calculator', DEFAULTS)
  const [result, setResult] = useState<{
    ib: number
    ic: number
    vce: number
    saturated: boolean
    deepSaturated: boolean
    suggestedRb: number
  } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const run = useCallback(() => {
    const hfe = parseFloat(settings.hfe)
    const rb = parseFloat(settings.rb)
    const rc = parseFloat(settings.rc)
    const vcc = parseFloat(settings.vcc)

    if (isNaN(hfe) || isNaN(rb) || isNaN(rc) || isNaN(vcc)) {
      toast.error('Enter valid numbers for all fields.')
      return
    }
    if (hfe <= 0 || rb <= 0 || rc <= 0 || vcc <= 0) {
      toast.error('Values must be positive.')
      return
    }

    const ib = (vcc - 0.7) / rb
    const icMax = vcc / rc
    const ic = Math.min(hfe * ib, icMax)
    const vce = vcc - ic * rc
    const saturated = vce < 0.7
    const deepSaturated = vce < 0.2
    const suggestedRb = deepSaturated ? Math.round((vcc - 0.7) / (icMax / 10)) : 0

    if (ib < 0) {
      toast.error('Base voltage is below 0.7 V — check your supply voltage.')
      return
    }

    setResult({ ib, ic, vce, saturated, deepSaturated, suggestedRb })

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)

    // Load line from (0, Vcc) to (Vcc/Rc, 0)
    const pad = 40
    const plotW = w - pad * 2
    const plotH = h - pad * 2
    const maxIc = icMax * 1.2
    const maxVce = vcc * 1.1

    const x = (v: number) => pad + (v / maxVce) * plotW
    const y = (i: number) => pad + plotH - (i / maxIc) * plotH

    // Saturation region (VCE < 0.7V)
    ctx.fillStyle = 'rgba(255, 0, 0, 0.15)'
    ctx.fillRect(pad, y(maxIc), x(0.7) - pad, plotH)
    ctx.fillStyle = 'rgba(255, 0, 0, 0.25)'
    ctx.fillRect(pad, y(maxIc), x(0.2) - pad, plotH)

    // Triode region label
    ctx.fillStyle = 'rgba(255, 0, 0, 0.8)'
    ctx.font = '12px sans-serif'
    ctx.fillText('Saturation', pad + 4, y(maxIc) + 16)
    ctx.fillStyle = 'rgba(0, 100, 0, 0.8)'
    ctx.fillText('Active (triode)', x(0.7) + 4, y(maxIc) + 16)

    // Load line
    ctx.strokeStyle = '#666'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x(0), y(0))
    ctx.lineTo(x(maxVce), y(0))
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x(0), y(0))
    ctx.lineTo(x(0), y(maxIc))
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x(0), y(0))
    ctx.lineTo(x(vcc), y(0))
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x(0), y(0))
    ctx.lineTo(x(vcc), y(icMax))
    ctx.stroke()

    // Q-point
    const qx = x(vce)
    const qy = y(ic)
    ctx.fillStyle = '#00f'
    ctx.beginPath()
    ctx.arc(qx, qy, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#00f'
    ctx.fillText('Q', qx + 8, qy - 8)

    // Axes labels
    ctx.fillStyle = '#333'
    ctx.fillText('VCE (V)', w - pad - 50, h - 10)
    ctx.fillText('IC (mA)', 8, pad + 10)
  }, [settings])

  const download = useCallback(() => {
    if (!result) return
    const text = `Transistor Gain Lab Results\nBase Current (Ib): ${result.ib.toFixed(3)} mA\nCollector Current (Ic): ${result.ic.toFixed(3)} mA\nVCE: ${result.vce.toFixed(3)} V\nSaturation: ${result.saturated ? 'Yes' : 'No'}\nDeep Saturation: ${result.deepSaturated ? 'Yes' : 'No'}\nSuggested Base Resistor (switch): ${result.suggestedRb} Ω\n`
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'transistor-gain-results.txt')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab with plain JavaScript. Nothing leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hfe">hFE (β)</Label>
          <Input id="hfe" type="number" value={settings.hfe} onChange={(e) => set({ hfe: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rb">Base Resistor (Ω)</Label>
          <Input id="rb" type="number" value={settings.rb} onChange={(e) => set({ rb: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rc">Collector Resistor (Ω)</Label>
          <Input id="rc" type="number" value={settings.rc} onChange={(e) => set({ rc: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vcc">Supply Voltage VCC (V)</Label>
          <Input id="vcc" type="number" value={settings.vcc} onChange={(e) => set({ vcc: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      {result && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background p-4 space-y-1">
            <p className="text-sm">Base Current (Ib): <strong>{result.ib.toFixed(3)} mA</strong></p>
            <p className="text-sm">Collector Current (Ic): <strong>{result.ic.toFixed(3)} mA</strong></p>
            <p className="text-sm">VCE: <strong>{result.vce.toFixed(3)} V</strong></p>
            <p className="text-sm">Saturation: <strong>{result.saturated ? 'Yes' : 'No'}</strong></p>
            {result.deepSaturated && (
              <p className="text-sm text-red-600">⚠ Deep saturation (VCE &lt; 0.2 V). For switch use, try base resistor <strong>{result.suggestedRb} Ω</strong>.</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Ib=${result.ib.toFixed(3)} mA, Ic=${result.ic.toFixed(3)} mA, VCE=${result.vce.toFixed(3)} V`)}>Copy</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>Download</Button>
          </div>
          <canvas ref={canvasRef} width={600} height={300} className="w-full rounded-md border bg-background" />
        </div>
      )}
    </div>
  )
}

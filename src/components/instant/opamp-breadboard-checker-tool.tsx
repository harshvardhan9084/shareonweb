'use client'

// Op-Amp Breadboard Checker — computes gain, output swing, and clipping for
// inverting, non-inverting, and buffer configurations. Draws the schematic and
// shows a breadboard pin view. All math and drawing happen in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  config: 'inverting',
  r1: '10000',
  r2: '100000',
  supply: '12',
  bias: '100',
  breadboard: false,
}

export function OpampBreadboardCheckerTool() {
  const [settings, set] = useToolSettings('opamp-breadboard-checker', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const r1 = parseFloat(settings.r1)
  const r2 = parseFloat(settings.r2)
  const supply = parseFloat(settings.supply)
  const bias = parseFloat(settings.bias)

  const result = useMemo(() => {
    if (!r1 || !r2 || !supply) return null
    if (r1 <= 0 || r2 <= 0 || supply <= 0 || bias < 0) return null
    const gain = settings.config === 'inverting' ? -(r2 / r1) : settings.config === 'non-inverting' ? 1 + r2 / r1 : 1
    const swing = supply * 0.9
    const biasError = Math.abs(bias * 1e-9 * r2)
    const output = gain * 1
    const clip = Math.abs(output) > swing
    return { gain, swing, biasError, output, clip }
  }, [r1, r2, supply, bias, settings.config])

  const handleCopy = useCallback(async () => {
    if (!result) return
    const text = `Config: ${settings.config}\nR1: ${r1} Ω\nR2: ${r2} Ω\nSupply: ±${supply} V\nGain: ${result.gain.toFixed(2)}\nOutput (1V in): ${result.output.toFixed(2)} V\nSwing: ±${result.swing.toFixed(2)} V\nBias error: ${result.biasError.toFixed(3)} V\nClipping: ${result.clip ? 'YES' : 'No'}`
    const ok = await copyWithFeedback(text)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [result, settings.config, r1, r2, supply])

  const drawSchematic = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas || !result) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#888'
    ctx.lineWidth = 1.5
    ctx.fillStyle = '#333'

    ctx.beginPath()
    ctx.moveTo(60, 20)
    ctx.lineTo(60, 80)
    ctx.lineTo(120, 50)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()

    ctx.beginPath()
    ctx.moveTo(30, 35)
    ctx.lineTo(60, 35)
    ctx.moveTo(30, 65)
    ctx.lineTo(60, 65)
    ctx.stroke()
    ctx.fillText('-', 45, 39)
    ctx.fillText('+', 45, 69)

    ctx.beginPath()
    ctx.moveTo(120, 50)
    ctx.lineTo(160, 50)
    ctx.stroke()

    ctx.beginPath()
    ctx.moveTo(60, 35)
    ctx.lineTo(60, 15)
    ctx.lineTo(140, 15)
    ctx.lineTo(140, 50)
    ctx.stroke()
    ctx.fillText('R2', 100, 12)

    ctx.beginPath()
    ctx.moveTo(30, 35)
    ctx.lineTo(30, 90)
    ctx.lineTo(160, 90)
    ctx.stroke()
    ctx.fillText('R1', 60, 85)
  }, [result])

  const drawBreadboard = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#ddd'
    ctx.fillRect(20, 20, 200, 120)
    ctx.strokeStyle = '#666'
    ctx.strokeRect(20, 20, 200, 120)

    const pins = [1, 2, 3, 4, 5, 6, 7, 8]
    pins.forEach((pin, i) => {
      const x = 40 + (i % 4) * 45
      const y = i < 4 ? 35 : 90
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, Math.PI * 2)
      ctx.fillStyle = '#333'
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#000'
      ctx.fillText(String(pin), x - 3, y + 4)
    })

    ctx.fillStyle = '#333'
    ctx.font = '10px sans-serif'
    ctx.fillText('DIP-8 top view', 60, 130)
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations and drawings happen on this device. Nothing is sent anywhere." />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="config">Configuration</Label>
          <Select value={settings.config} onValueChange={(v) => set({ config: v })}>
            <SelectTrigger id="config" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="inverting">Inverting</SelectItem>
              <SelectItem value="non-inverting">Non-inverting</SelectItem>
              <SelectItem value="buffer">Buffer</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="supply">Supply voltage (±V)</Label>
          <Input id="supply" type="number" min="1" placeholder="12" value={settings.supply} onChange={(e) => set({ supply: e.target.value })} className="min-h-11" />
        </div>

        {settings.config !== 'buffer' && (
          <>
            <div className="space-y-2">
              <Label htmlFor="r1">R1 (Ω)</Label>
              <Input id="r1" type="number" min="1" placeholder="10000" value={settings.r1} onChange={(e) => set({ r1: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r2">R2 (Ω)</Label>
              <Input id="r2" type="number" min="1" placeholder="100000" value={settings.r2} onChange={(e) => set({ r2: e.target.value })} className="min-h-11" />
            </div>
          </>
        )}

        <div className="space-y-2">
          <Label htmlFor="bias">Bias current (nA)</Label>
          <Input id="bias" type="number" min="0" placeholder="100" value={settings.bias} onChange={(e) => set({ bias: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch id="breadboard" checked={settings.breadboard} onCheckedChange={(v) => set({ breadboard: v })} />
        <Label htmlFor="breadboard">Show breadboard view</Label>
      </div>

      {result ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Gain</p>
              <p className="text-lg font-semibold">{result.gain.toFixed(2)}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Output (1V in)</p>
              <p className="text-lg font-semibold">{result.output.toFixed(2)} V</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Swing</p>
              <p className="text-lg font-semibold">±{result.swing.toFixed(2)} V</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Bias error</p>
              <p className="text-lg font-semibold">{result.biasError.toFixed(3)} V</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant={result.clip ? 'destructive' : 'default'}>
              {result.clip ? 'Output will clip' : 'No clipping'}
            </Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? 'Copied!' : 'Copy results'}
            </Button>
          </div>

          <div className="rounded-lg border p-2">
            <canvas ref={drawSchematic} width={200} height={120} className="w-full max-w-[280px]" />
          </div>

          {settings.breadboard && (
            <div className="rounded-lg border p-2">
              <canvas ref={drawBreadboard} width={240} height={160} className="w-full max-w-[320px]" />
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter valid resistor and supply values to see results.</p>
      )}
    </div>
  )
}

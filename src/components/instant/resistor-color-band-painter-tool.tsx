'use client'

// Resistor Band Painter — draws a realistic through-hole resistor on a canvas,
// lets you paint its color bands, and instantly shows resistance, tolerance, and
// temperature coefficient. Reverse mode converts ohms to closest bands. All logic
// runs in this tab with the Canvas API — nothing is uploaded.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'
import { downloadBlob } from '@/lib/download'

const COLORS = [
  { name: 'Black', hex: '#000000', digit: 0, mult: 1, tol: null, tc: null },
  { name: 'Brown', hex: '#7a4a2b', digit: 1, mult: 10, tol: 1, tc: 100 },
  { name: 'Red', hex: '#d32f2f', digit: 2, mult: 100, tol: 2, tc: 50 },
  { name: 'Orange', hex: '#f57c00', digit: 3, mult: 1000, tol: null, tc: 15 },
  { name: 'Yellow', hex: '#fbc02d', digit: 4, mult: 10000, tol: null, tc: 25 },
  { name: 'Green', hex: '#388e3c', digit: 5, mult: 100000, tol: 0.5, tc: 20 },
  { name: 'Blue', hex: '#1976d2', digit: 6, mult: 1000000, tol: 0.25, tc: 10 },
  { name: 'Violet', hex: '#7b1fa2', digit: 7, mult: 10000000, tol: 0.1, tc: 5 },
  { name: 'Grey', hex: '#9e9e9e', digit: 8, mult: 100000000, tol: 0.05, tc: 1 },
  { name: 'White', hex: '#f5f5f5', digit: 9, mult: 1000000000, tol: null, tc: null },
  { name: 'Gold', hex: '#d4af37', digit: null, mult: 0.1, tol: 5, tc: null },
  { name: 'Silver', hex: '#c0c0c0', digit: null, mult: 0.01, tol: 10, tc: null },
]

const TOL_MAP: Record<number, string> = {
  0.05: '±0.05%', 0.1: '±0.1%', 0.25: '±0.25%', 0.5: '±0.5%',
  1: '±1%', 2: '±2%', 5: '±5%', 10: '±10%',
}

const TC_MAP: Record<number, string> = {
  1: '1 ppm/°C', 5: '5 ppm/°C', 10: '10 ppm/°C', 15: '15 ppm/°C',
  20: '20 ppm/°C', 25: '25 ppm/°C', 50: '50 ppm/°C', 100: '100 ppm/°C',
}

const DEFAULTS = { bandCount: 4, reverse: false, ohms: '4700' }

function getColor(name: string) {
  return COLORS.find((c) => c.name === name) || COLORS[0]
}

function nearestColorIndex(target: number, allowMultiplier = false) {
  let best = 0
  let bestDist = Infinity
  COLORS.forEach((c, i) => {
    const val = allowMultiplier && c.mult !== null ? c.mult : c.digit
    if (val === null) return
    const d = Math.abs(val - target)
    if (d < bestDist) { bestDist = d; best = i }
  })
  return best
}

export function ResistorColorBandPainterTool() {
  const [settings, set] = useToolSettings('resistor-color-band-painter', DEFAULTS)
  const [bands, setBands] = useState(['Brown', 'Black', 'Red', 'Gold'])
  const [activeBand, setActiveBand] = useState(3)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const bandCount = settings.bandCount
  const isReverse = settings.reverse

  const ohmsValue = useMemo(() => {
    const n = parseFloat(settings.ohms)
    return isNaN(n) || n < 0 ? null : n
  }, [settings.ohms])

  const computed = useMemo(() => {
    if (isReverse) {
      if (ohmsValue === null) return null
      const v = ohmsValue
      let multIdx = 0
      let mult = 1
      for (let i = 0; i < COLORS.length; i++) {
        const m = COLORS[i].mult
        if (m !== null && Math.abs(v / m) < 100) { mult = m; multIdx = i; break }
      }
      const mantissa = v / mult
      const d1 = Math.floor(mantissa / 10)
      const d2 = Math.floor(mantissa % 10)
      const d3 = bandCount >= 5 ? Math.floor((mantissa * 10) % 10) : null
      const d1i = nearestColorIndex(d1)
      const d2i = nearestColorIndex(d2)
      const d3i = d3 !== null ? nearestColorIndex(d3) : -1
      const newBands = [COLORS[d1i].name, COLORS[d2i].name]
      if (d3i >= 0) newBands.push(COLORS[d3i].name)
      newBands.push(COLORS[multIdx].name)
      if (bandCount >= 4) newBands.push('Gold')
      if (bandCount === 6) newBands.push('Brown')
      return { bands: newBands, digits: [d1, d2], mult, multName: COLORS[multIdx].name }
    }

    if (bands.length < bandCount) return null
    const sigBands = bands.slice(0, Math.max(2, bandCount - 2))
    const multBand = bands[bandCount - 2]
    const tolBand = bandCount >= 4 ? bands[bandCount - 1] : null
    const tcBand = bandCount === 6 ? bands[bandCount - 1] : null
    const tol = bandCount >= 4 ? getColor(tolBand!).tol : null
    const tc = bandCount === 6 ? getColor(tcBand!).tc : null
    let digits = 0
    for (const b of sigBands) {
      const d = getColor(b).digit
      if (d === null) return null
      digits = digits * 10 + d
    }
    const mult = getColor(multBand).mult
    if (mult === null) return null
    const value = digits * mult
    return { bands, value, tol, tc, display: value < 1 ? value.toFixed(3) : value.toLocaleString() }
  }, [bands, bandCount, isReverse, ohmsValue])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = 560, h = 180
    canvas.width = w; canvas.height = h
    ctx.clearRect(0, 0, w, h)

    const bodyW = 380, bodyH = 70, x0 = (w - bodyW) / 2, y0 = (h - bodyH) / 2
    const grad = ctx.createLinearGradient(x0, y0, x0, y0 + bodyH)
    grad.addColorStop(0, '#e8e0d0')
    grad.addColorStop(0.5, '#c9bfae')
    grad.addColorStop(1, '#a89e8c')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.roundRect(x0, y0, bodyW, bodyH, 14)
    ctx.fill()
    ctx.strokeStyle = '#8a8070'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.strokeStyle = '#b0b0b0'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(20, h / 2); ctx.lineTo(x0 + 6, h / 2)
    ctx.moveTo(x0 + bodyW - 6, h / 2); ctx.lineTo(w - 20, h / 2)
    ctx.stroke()

    const bandW = 18
    const gap = 6
    const totalW = bandCount * bandW + (bandCount - 1) * gap
    let bx = x0 + (bodyW - totalW) / 2
    const currentBands = computed && computed.bands ? computed.bands : bands
    for (let i = 0; i < bandCount; i++) {
      const color = getColor(currentBands[i] || 'Black')
      ctx.fillStyle = color.hex
      ctx.beginPath()
      ctx.roundRect(bx, y0 + 4, bandW, bodyH - 8, 3)
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'
      ctx.lineWidth = 1
      ctx.stroke()
      bx += bandW + gap
    }
  }, [bands, bandCount, computed])

  const downloadPng = useCallback(() => {
    draw()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'resistor.png')
    }, 'image/png')
  }, [draw])

  const setBandColor = useCallback((index: number, color: string) => {
    setBands((prev) => {
      const next = [...prev]
      while (next.length <= index) next.push('Black')
      next[index] = color
      return next.slice(0, 6)
    })
    setActiveBand(index)
  }, [])

  const handleReverseInput = useCallback((text: string) => {
    set({ ohms: text })
  }, [set])

  const applyReverse = useCallback(() => {
    if (ohmsValue === null) {
      toast.error('Enter a valid resistance value in ohms.')
      return
    }
    if (computed && computed.bands) setBands(computed.bands)
  }, [ohmsValue, computed])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab — nothing is uploaded." />

      <Tabs value={isReverse ? 'reverse' : 'forward'} onValueChange={(v) => set({ reverse: v === 'reverse' })}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="forward" className="min-h-11">Forward</TabsTrigger>
          <TabsTrigger value="reverse" className="min-h-11">Reverse</TabsTrigger>
        </TabsList>

        <TabsContent value="forward" className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="band-count">Bands</Label>
              <Select value={String(bandCount)} onValueChange={(v) => set({ bandCount: parseInt(v) })}>
                <SelectTrigger id="band-count" className="min-h-11 w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="4">4</SelectItem>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="6">6</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 flex-1 min-w-[200px]">
              <Label htmlFor="band-slider">Band {activeBand + 1} color</Label>
              <Slider
                id="band-slider"
                min={0}
                max={COLORS.length - 1}
                step={1}
                value={[COLORS.findIndex((c) => c.name === bands[activeBand])]}
                onValueChange={([v]) => setBandColor(activeBand, COLORS[v].name)}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {COLORS.map((c, i) => (
              <button
                key={c.name}
                type="button"
                aria-label={`Set band ${activeBand + 1} to ${c.name}`}
                onClick={() => setBandColor(activeBand, c.name)}
                className={cn(
                  'h-11 w-11 rounded-full border-2 transition-transform',
                  bands[activeBand] === c.name ? 'scale-110 border-primary' : 'border-border hover:scale-105'
                )}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {Array.from({ length: bandCount }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveBand(i)}
                className={cn(
                  'min-h-11 rounded-md border px-3 text-sm font-medium transition-colors',
                  activeBand === i ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted'
                )}
              >
                Band {i + 1}
              </button>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="reverse" className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ohms-input">Resistance (Ω)</Label>
            <Input
              id="ohms-input"
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 4700"
              value={settings.ohms}
              onChange={(e) => handleReverseInput(e.target.value)}
              className="min-h-11"
            />
          </div>
          <Button onClick={applyReverse} className="min-h-11 w-full sm:w-auto">Generate bands</Button>
          {computed && computed.bands && (
            <div className="flex flex-wrap gap-2">
              {computed.bands.map((b, i) => (
                <div key={i} className="flex items-center gap-2 rounded-md border px-3 py-2">
                  <span className="h-6 w-6 rounded-full border" style={{ backgroundColor: getColor(b).hex }} />
                  <span className="text-sm">{b}</span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="space-y-3">
        <canvas ref={canvasRef} className="w-full max-w-[560px] rounded-lg border bg-background" aria-label="Resistor preview" />
        {!isReverse && computed && computed.display && (
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="rounded-md bg-muted px-3 py-2 font-mono font-semibold">{computed.display} Ω</span>
            {computed.tol !== null && <span className="rounded-md bg-muted px-3 py-2">{TOL_MAP[computed.tol]}</span>}
            {computed.tc !== null && <span className="rounded-md bg-muted px-3 py-2">{TC_MAP[computed.tc]}</span>}
          </div>
        )}
        {isReverse && computed && computed.bands && (
          <div className="text-sm text-muted-foreground">
            Closest bands for {settings.ohms} Ω: {computed.bands.join(' • ')}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={draw} className="min-h-11">Redraw</Button>
        <Button onClick={downloadPng} variant="outline" className="min-h-11">Download PNG</Button>
      </div>
    </div>
  )
}

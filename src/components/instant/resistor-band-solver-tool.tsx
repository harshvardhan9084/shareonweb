'use client'

// Resistor Band Solver — decodes resistor color bands from dropdowns or a pasted photo.
// All color-to-digit mapping and image sampling happens on-device via the Canvas API.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { bands: '4' }

const COLORS = [
  { name: 'Black', digit: 0, mult: 1, tol: null, tc: null, hex: '#000000' },
  { name: 'Brown', digit: 1, mult: 10, tol: 1, tc: 100, hex: '#8B4513' },
  { name: 'Red', digit: 2, mult: 100, tol: 2, tc: 50, hex: '#FF0000' },
  { name: 'Orange', digit: 3, mult: 1000, tol: null, tc: 15, hex: '#FFA500' },
  { name: 'Yellow', digit: 4, mult: 10000, tol: null, tc: 25, hex: '#FFFF00' },
  { name: 'Green', digit: 5, mult: 100000, tol: 0.5, tc: 20, hex: '#00FF00' },
  { name: 'Blue', digit: 6, mult: 1000000, tol: 0.25, tc: 10, hex: '#0000FF' },
  { name: 'Violet', digit: 7, mult: 10000000, tol: 0.1, tc: 5, hex: '#8B00FF' },
  { name: 'Gray', digit: 8, mult: 100000000, tol: 0.05, tc: 1, hex: '#808080' },
  { name: 'White', digit: 9, mult: 1000000000, tol: null, tc: null, hex: '#FFFFFF' },
  { name: 'Gold', digit: null, mult: 0.1, tol: 5, tc: null, hex: '#FFD700' },
  { name: 'Silver', digit: null, mult: 0.01, tol: 10, tc: null, hex: '#C0C0C0' },
]

const TOL_MAP: Record<string, string> = { '0.05': '±0.05%', '0.1': '±0.1%', '0.25': '±0.25%', '0.5': '±0.5%', '1': '±1%', '2': '±2%', '5': '±5%', '10': '±10%' }
const TC_MAP: Record<string, string> = { '1': '1 ppm/°C', '5': '5 ppm/°C', '10': '10 ppm/°C', '15': '15 ppm/°C', '20': '20 ppm/°C', '25': '25 ppm/°C', '50': '50 ppm/°C', '100': '100 ppm/°C' }

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

const nearestColor = (r: number, g: number, b: number): string => {
  let best = 'Brown'
  let bestDist = Infinity
  for (const c of COLORS) {
    const rgb = hexToRgb(c.hex)
    const d = (r - rgb[0]) ** 2 + (g - rgb[1]) ** 2 + (b - rgb[2]) ** 2
    if (d < bestDist) { bestDist = d; best = c.name }
  }
  return best
}

export function ResistorBandSolverTool() {
  const [settings, set] = useToolSettings('resistor-band-solver', DEFAULTS)
  const [bandColors, setBandColors] = useState<string[]>(['Brown', 'Black', 'Red', 'Gold'])
  const [result, setResult] = useState<string>('')
  const [uncertain, setUncertain] = useState<number[]>([])
  const [photoData, setPhotoData] = useState<string>('')

  const bandCount = settings.bands === '6' ? 6 : settings.bands === '5' ? 5 : 4

  const decode = useCallback(() => {
    if (bandColors.length < bandCount) { toast.error('Select all bands.'); return }
    const digits = bandColors.slice(0, bandCount - 3).map((name) => {
      const c = COLORS.find((x) => x.name === name)
      return c?.digit ?? null
    })
    if (digits.some((d) => d === null)) { toast.error('First bands must be color digits.'); return }
    const multColor = COLORS.find((x) => x.name === bandColors[bandCount - 3])
    const tolColor = COLORS.find((x) => x.name === bandColors[bandCount - 2])
    const tcColor = bandCount === 6 ? COLORS.find((x) => x.name === bandColors[bandCount - 1]) : null
    const mult = multColor?.mult ?? 1
    const tol = TOL_MAP[String(tolColor?.tol ?? '')] ?? '±20%'
    const tc = tcColor ? TC_MAP[String(tcColor?.tc ?? '')] ?? '—' : '—'
    const value = (digits as number[]).reduce((acc, d) => acc * 10 + d, 0) * mult
    const formatted = value >= 1e6 ? `${(value / 1e6).toFixed(2)} MΩ` : value >= 1e3 ? `${(value / 1e3).toFixed(2)} kΩ` : `${value} Ω`
    setResult(`${formatted} ± ${tol} ${tc !== '—' ? `TC: ${tc}` : ''}`.trim())
  }, [bandColors, bandCount])

  const handlePaste = useCallback((text: string) => {
    try {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) { toast.error('Canvas not supported.'); return }
        ctx.drawImage(img, 0, 0)
        const w = img.width
        const h = img.height
        const samples: string[] = []
        const uncertainIdx: number[] = []
        const bandWidth = w / 6
        for (let i = 0; i < 6; i++) {
          const x = Math.floor(i * bandWidth + bandWidth / 2)
          const y = Math.floor(h / 2)
          const data = ctx.getImageData(x, y, 1, 1).data
          const color = nearestColor(data[0], data[1], data[2])
          samples.push(color)
          const r = data[0], g = data[1], b = data[2]
          const brightness = (r + g + b) / 3
          if (brightness < 40 || brightness > 215) uncertainIdx.push(i)
        }
        setBandColors(samples.slice(0, bandCount))
        setUncertain(uncertainIdx.filter((i) => i < bandCount))
        setPhotoData(canvas.toDataURL())
        toast.info('Photo sampled — confirm any uncertain bands.')
      }
      img.onerror = () => toast.error('Could not read image.')
      img.src = text
    } catch {
      toast.error('Could not read image.')
    }
  }, [bandCount])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All color decoding and image sampling happens in this tab." />
      <div className="flex flex-wrap gap-3">
        <Select value={settings.bands} onValueChange={(v) => set({ bands: v })}>
          <SelectTrigger id="band-count" className="min-h-11 w-40">
            <span>{settings.bands} bands</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="4">4 bands</SelectItem>
            <SelectItem value="5">5 bands</SelectItem>
            <SelectItem value="6">6 bands</SelectItem>
          </SelectContent>
        </Select>
        <PasteButton target="resistor photo" onPaste={handlePaste} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: bandCount }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Label htmlFor={`band-${i}`} className={uncertain.includes(i) ? 'text-amber-500' : ''}>
              Band {i + 1}{uncertain.includes(i) ? ' (uncertain)' : ''}
            </Label>
            <Select value={bandColors[i] ?? 'Brown'} onValueChange={(v) => {
              const next = [...bandColors]
              next[i] = v
              setBandColors(next)
              setUncertain((u) => u.filter((x) => x !== i))
            }}>
              <SelectTrigger id={`band-${i}`} className="min-h-11">
                <span>{bandColors[i] ?? 'Brown'}</span>
              </SelectTrigger>
              <SelectContent>
                {COLORS.map((c) => (
                  <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
      {photoData && (
        <div className="rounded-md border p-3">
          <img src={photoData} alt="Pasted resistor" className="max-h-32 w-auto" />
        </div>
      )}
      <Button onClick={decode} className="min-h-11 w-full sm:w-auto">Decode</Button>
      {result && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
        </div>
      )}
      {result && (
        <div className="rounded-md border p-4">
          <h3 className="mb-2 text-sm font-medium">Color band chart</h3>
          <div className="flex gap-1">
            {bandColors.slice(0, bandCount).map((name, i) => {
              const c = COLORS.find((x) => x.name === name)
              return (
                <div key={i} className="h-8 flex-1 rounded" style={{ backgroundColor: c?.hex }} title={name} />
              )
            })}
          </div>
          <div className="mt-1 flex gap-1 text-xs text-muted-foreground">
            {bandColors.slice(0, bandCount).map((name, i) => (
              <span key={i} className="flex-1 text-center">{name}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

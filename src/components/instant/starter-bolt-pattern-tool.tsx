'use client'

// Starter Bolt Pattern — identifies a starter motor's bolt pattern from three
// caliper measurements (distance between centers, diameter, angle) and shows a
// printable overlay. All math and rendering happen on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  distance: '4.25',
  diameter: '0.31',
  angle: '90',
  vehicle: 'none',
}

interface Pattern {
  name: string
  distance: number
  diameter: number
  angle: number
}

const PATTERNS: Pattern[] = [
  { name: 'SAE #1', distance: 4.25, diameter: 0.31, angle: 90 },
  { name: 'SAE #2', distance: 4.25, diameter: 0.28, angle: 90 },
  { name: 'SAE #3', distance: 3.5, diameter: 0.25, angle: 90 },
  { name: 'Metric A', distance: 4.0, diameter: 0.28, angle: 90 },
  { name: 'Metric B', distance: 3.75, diameter: 0.24, angle: 90 },
  { name: 'Metric C', distance: 3.25, diameter: 0.22, angle: 90 },
]

const VEHICLES: Record<string, Pattern> = {
  'ford-small-block': { name: 'Ford Small Block (SAE #1)', distance: 4.25, diameter: 0.31, angle: 90 },
  'chevy-small-block': { name: 'Chevy Small Block (SAE #1)', distance: 4.25, diameter: 0.31, angle: 90 },
  'mopar-small-block': { name: 'Mopar Small Block (SAE #2)', distance: 4.25, diameter: 0.28, angle: 90 },
  'honda-b-series': { name: 'Honda B-Series (Metric B)', distance: 3.75, diameter: 0.24, angle: 90 },
  'toyota-22r': { name: 'Toyota 22R (Metric A)', distance: 4.0, diameter: 0.28, angle: 90 },
  'vw-aircooled': { name: 'VW Aircooled (Metric C)', distance: 3.25, diameter: 0.22, angle: 90 },
}

interface MatchResult {
  best: Pattern
  difference: number
  isMatch: boolean
}

function findMatch(distance: number, diameter: number, angle: number): MatchResult {
  let best = PATTERNS[0]
  let bestDiff = Infinity
  for (const p of PATTERNS) {
    const diff = Math.abs(p.distance - distance) + Math.abs(p.diameter - diameter) * 2 + Math.abs(p.angle - angle) / 90
    if (diff < bestDiff) {
      bestDiff = diff
      best = p
    }
  }
  return { best, difference: bestDiff, isMatch: bestDiff < 0.35 }
}

function renderOverlay(pattern: Pattern, scale = 20): string {
  const cx = 150
  const cy = 150
  const r = (pattern.distance / 2) * scale
  const holeR = (pattern.diameter / 2) * scale
  const angleRad = (pattern.angle * Math.PI) / 180
  const holes = [
    { x: cx, y: cy - r },
    { x: cx + r * Math.sin(angleRad), y: cy - r * Math.cos(angleRad) },
    { x: cx + r * Math.sin(angleRad * 2), y: cy - r * Math.cos(angleRad * 2) },
    { x: cx, y: cy + r },
    { x: cx - r * Math.sin(angleRad), y: cy + r * Math.cos(angleRad) },
    { x: cx - r * Math.sin(angleRad * 2), y: cy + r * Math.cos(angleRad * 2) },
  ]
  const circle = holes.map((h) => `<circle cx="${h.x.toFixed(1)}" cy="${h.y.toFixed(1)}" r="${holeR.toFixed(1)}" fill="none" stroke="currentColor" stroke-width="2"/>`).join('')
  const crosshair = `<line x1="${cx}" y1="${cy - r - 10}" x2="${cx}" y2="${cy - r + 10}" stroke="currentColor" stroke-width="1"/><line x1="${cx - 10}" y1="${cy - r}" x2="${cx + 10}" y2="${cy - r}" stroke="currentColor" stroke-width="1"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300"><rect width="300" height="300" fill="white"/><g color="black">${circle}${crosshair}</g></svg>`
}

function svgToPng(svg: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 600
      canvas.height = 600
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('Canvas not supported'))
        return
      }
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, 600, 600)
      ctx.drawImage(img, 0, 0, 600, 600)
      URL.revokeObjectURL(url)
      canvas.toBlob((b) => {
        if (b) resolve(b)
        else reject(new Error('PNG encoding failed'))
      }, 'image/png')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('SVG load failed'))
    }
    img.src = url
  })
}

export function StarterBoltPatternTool() {
  const [settings, set] = useToolSettings('starter-bolt-pattern', DEFAULTS)
  const [result, setResult] = useState<MatchResult | null>(null)
  const [svg, setSvg] = useState('')
  const [files, setFiles] = useState<{ name: string; blob: Blob }[]>([])

  const run = useCallback(() => {
    const distance = parseFloat(settings.distance)
    const diameter = parseFloat(settings.diameter)
    const angle = parseFloat(settings.angle)
    if (isNaN(distance) || isNaN(diameter) || isNaN(angle)) {
      toast.error('Enter valid numbers for all three measurements.')
      return
    }
    if (distance <= 0 || diameter <= 0 || angle <= 0 || angle >= 180) {
      toast.error('Distance and diameter must be positive; angle must be between 0 and 180.')
      return
    }
    if (distance > 20 || diameter > 5) {
      toast.error('Measurements seem too large for a starter motor. Check your units.')
      return
    }
    const m = findMatch(distance, diameter, angle)
    setResult(m)
    const svgContent = renderOverlay(m.best)
    setSvg(svgContent)
    const svgBlob = new Blob([svgContent], { type: 'image/svg+xml' })
    setFiles([{ name: 'starter-bolt-pattern.svg', blob: svgBlob }])
  }, [settings])

  const applyVehicle = useCallback((vehicle: string) => {
    if (vehicle === 'none') return
    const p = VEHICLES[vehicle]
    if (!p) return
    set({ distance: p.distance.toString(), diameter: p.diameter.toString(), angle: p.angle.toString(), vehicle })
  }, [set])

  const downloadPng = useCallback(async () => {
    if (!svg) {
      toast.error('Generate the overlay first.')
      return
    }
    try {
      const png = await svgToPng(svg)
      downloadBlob(png, 'starter-bolt-pattern.png')
    } catch {
      toast.error('Could not create PNG.')
    }
  }, [svg])

  const overlaySvg = useMemo(() => svg, [svg])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements and pattern rendering happen in this tab. Nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="vehicle">Common vehicle (optional)</Label>
        <Select value={settings.vehicle} onValueChange={applyVehicle}>
          <SelectTrigger id="vehicle" className="min-h-11">
            <span>{settings.vehicle === 'none' ? 'Pick a vehicle…' : VEHICLES[settings.vehicle].name}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(VEHICLES).map(([key, p]) => (
              <SelectItem key={key} value={key}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="distance">Distance between centers (in)</Label>
          <Input id="distance" inputMode="decimal" value={settings.distance} onChange={(e) => set({ distance: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="diameter">Bolt hole diameter (in)</Label>
          <Input id="diameter" inputMode="decimal" value={settings.diameter} onChange={(e) => set({ diameter: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="angle">Angle between holes (deg)</Label>
          <Input id="angle" inputMode="decimal" value={settings.angle} onChange={(e) => set({ angle: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Find bolt pattern</Button>
      {result && (
        <div className="space-y-4 rounded-md border bg-background p-4">
          <div className="space-y-1">
            <p className="font-medium">Closest match: {result.best.name}</p>
            <p className="text-sm text-muted-foreground">
              {result.isMatch ? 'Within tolerance — this pattern should fit.' : 'No standard pattern is within tolerance. Check your measurements.'}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div dangerouslySetInnerHTML={{ __html: overlaySvg }} className="shrink-0 rounded-md border p-2" />
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(overlaySvg)}>Copy SVG</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
              <DownloadAllButton files={files} archiveName="starter-bolt-pattern.zip" />
              {files.length > 0 && <p className="text-xs text-muted-foreground">SVG size: {formatBytes(files[0].blob.size)}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

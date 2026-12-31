'use client'

// Blob Background Generator — creates organic blob shapes using CSS border-radius.
// Generates a smooth path with random control points, renders a live preview,
// and exports either CSS or SVG. All math runs in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Shuffle } from 'lucide-react'

const DEFAULTS = {
  color: '#6366f1',
  complexity: 6,
  smoothness: 60,
}

function generateRadiuses(complexity: number, smoothness: number): number[] {
  const n = complexity * 4
  const radii: number[] = []
  for (let i = 0; i < n; i++) {
    const base = 30 + Math.random() * 40
    const variance = (Math.random() - 0.5) * (100 - smoothness) * 0.8
    radii.push(Math.max(5, Math.min(95, base + variance)))
  }
  return radii
}

function radiiToCss(radii: number[]): string {
  const parts: string[] = []
  for (let i = 0; i < radii.length; i += 4) {
    parts.push(`${radii[i].toFixed(1)}% ${radii[(i + 1) % radii.length].toFixed(1)}% ${radii[(i + 2) % radii.length].toFixed(1)}% ${radii[(i + 3) % radii.length].toFixed(1)}%`)
  }
  return parts.join(' / ')
}

function radiiToSvg(radii: number[], color: string): string {
  const size = 400
  const cx = size / 2
  const cy = size / 2
  const r = size * 0.38
  const n = radii.length
  const angleStep = (2 * Math.PI) / n
  const points: string[] = []
  for (let i = 0; i < n; i++) {
    const angle = i * angleStep - Math.PI / 2
    const rad = r * (radii[i] / 50)
    const x = cx + rad * Math.cos(angle)
    const y = cy + rad * Math.sin(angle)
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="M ${points.join(' L ')} Z" fill="${color}" /></svg>`
}

export function BlobBgGenTool() {
  const [settings, set] = useToolSettings('blob-bg-gen', DEFAULTS)
  const [radii, setRadii] = useState<number[]>(() => generateRadiuses(DEFAULTS.complexity, DEFAULTS.smoothness))

  const css = useMemo(() => radiiToCss(radii), [radii])
  const svg = useMemo(() => radiiToSvg(radii, settings.color), [radii, settings.color])

  const randomize = useCallback(() => {
    setRadii(generateRadiuses(settings.complexity, settings.smoothness))
  }, [settings.complexity, settings.smoothness])

  const handleComplexity = useCallback((v: number[]) => {
    const value = v[0]
    set({ complexity: value })
    setRadii(generateRadiuses(value, settings.smoothness))
  }, [set, settings.smoothness])

  const handleSmoothness = useCallback((v: number[]) => {
    const value = v[0]
    set({ smoothness: value })
    setRadii(generateRadiuses(settings.complexity, value))
  }, [set, settings.complexity])

  const handleCopy = useCallback(() => {
    const block = `background-color: ${settings.color};\nborder-radius: ${css};`
    copyWithFeedback(block)
  }, [css, settings.color])

  const handleDownload = useCallback(() => {
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, safeFilename('blob-background', 'svg'))
    toast.success('SVG downloaded')
  }, [svg])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="blob-color">Fill color</Label>
            <Input
              id="blob-color"
              type="color"
              value={settings.color}
              onChange={(e) => set({ color: e.target.value })}
              className="h-11 w-full cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="blob-complexity">Complexity — {settings.complexity}</Label>
            <Slider
              id="blob-complexity"
              min={3}
              max={10}
              step={1}
              value={[settings.complexity]}
              onValueChange={handleComplexity}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="blob-smoothness">Smoothness — {settings.smoothness}%</Label>
            <Slider
              id="blob-smoothness"
              min={10}
              max={100}
              step={1}
              value={[settings.smoothness]}
              onValueChange={handleSmoothness}
              className="min-h-11"
            />
          </div>

          <Button onClick={randomize} className="min-h-11 w-full">
            <Shuffle className="mr-2 h-4 w-4" />
            Randomize shape
          </Button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-muted/30 p-6">
          <div
            aria-label="Blob preview"
            className="h-48 w-48 transition-all duration-200 md:h-64 md:w-64"
            style={{ backgroundColor: settings.color, borderRadius: css }}
          />
          <p className="mt-3 text-sm text-muted-foreground">Live preview</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="blob-css">CSS code</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            id="blob-css"
            readOnly
            value={`background-color: ${settings.color};\nborder-radius: ${css};`}
            className="min-h-24 flex-1 resize-none rounded-md border border-border bg-background p-3 font-mono text-xs"
          />
          <div className="flex gap-2 sm:flex-col">
            <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
              Copy CSS
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
              Download SVG
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

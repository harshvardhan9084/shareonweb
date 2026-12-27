'use client'

// Wave Background Generator — creates layered SVG wave hero backgrounds locally.
// All rendering happens in the browser using plain SVG string generation.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  width: 1440,
  height: 400,
  layers: 3,
  amplitude: 40,
  smoothness: 0.5,
  colors: ['#6366f1', '#8b5cf6', '#a78bfa'],
  phase: 0,
}

export function WaveBgGenTool() {
  const [settings, set] = useToolSettings('wave-bg-gen', DEFAULTS)

  const updateColor = useCallback(
    (index: number, value: string) => {
      const colors = [...settings.colors]
      colors[index] = value
      set({ colors })
    },
    [settings.colors, set]
  )

  const addLayer = useCallback(() => {
    if (settings.layers >= 5) {
      toast.error('Maximum 5 layers.')
      return
    }
    set({ layers: settings.layers + 1, colors: [...settings.colors, '#c4b5fd'] })
  }, [settings.layers, settings.colors, set])

  const removeLayer = useCallback(() => {
    if (settings.layers <= 1) {
      toast.error('Need at least 1 layer.')
      return
    }
    set({ layers: settings.layers - 1, colors: settings.colors.slice(0, -1) })
  }, [settings.layers, settings.colors, set])

  const svg = useMemo(() => {
    const w = Math.max(320, settings.width)
    const h = Math.max(100, settings.height)
    const amp = settings.amplitude
    const smooth = settings.smoothness
    const phase = settings.phase

    let paths = ''
    for (let i = 0; i < settings.layers; i++) {
      const color = settings.colors[i] || '#6366f1'
      const layerHeight = h / settings.layers
      const yBase = h - layerHeight * (i + 1)
      const a = amp * (i + 1) * 0.6
      const freq = 2 * Math.PI / w * (1 + smooth * 2)
      const ph = phase * (i + 1) * 0.5

      let d = `M0 ${h} L0 ${yBase}`
      const steps = 60
      for (let j = 0; j <= steps; j++) {
        const x = (j / steps) * w
        const y = yBase + Math.sin(x * freq + ph) * a
        d += ` L${x.toFixed(1)} ${y.toFixed(1)}`
      }
      d += ` L${w} ${h} Z`
      paths += `<path d="${d}" fill="${color}"/>`
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${paths}</svg>`
  }, [settings])

  const download = useCallback(() => {
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, 'wave-background.svg')
  }, [svg])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All wave generation happens on this device. No data leaves your browser." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="width">Width (px)</Label>
          <Input
            id="width"
            type="number"
            value={settings.width}
            onChange={(e) => set({ width: Math.max(320, Number(e.target.value) || 1440) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="height">Height (px)</Label>
          <Input
            id="height"
            type="number"
            value={settings.height}
            onChange={(e) => set({ height: Math.max(100, Number(e.target.value) || 400) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Wave Layers ({settings.layers})</Label>
        <div className="flex gap-2">
          <Button variant="outline" onClick={removeLayer} className="min-h-11">−</Button>
          <Button variant="outline" onClick={addLayer} className="min-h-11">+</Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Amplitude</Label>
        <Slider
          value={[settings.amplitude]}
          min={0}
          max={120}
          step={1}
          onValueChange={(v) => set({ amplitude: v[0] })}
        />
      </div>

      <div className="space-y-2">
        <Label>Smoothness</Label>
        <Slider
          value={[settings.smoothness]}
          min={0}
          max={1}
          step={0.05}
          onValueChange={(v) => set({ smoothness: v[0] })}
        />
      </div>

      <div className="space-y-2">
        <Label>Phase</Label>
        <Slider
          value={[settings.phase]}
          min={0}
          max={6.28}
          step={0.1}
          onValueChange={(v) => set({ phase: v[0] })}
        />
      </div>

      <div className="space-y-2">
        <Label>Layer Colors</Label>
        <div className="flex flex-wrap gap-3">
          {settings.colors.slice(0, settings.layers).map((color, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="color"
                value={color}
                onChange={(e) => updateColor(i, e.target.value)}
                className="h-11 w-14 cursor-pointer rounded-md border border-border bg-background p-1"
                aria-label={`Layer ${i + 1} color`}
              />
              <span className="text-sm text-muted-foreground">{i + 1}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium">Preview</span>
          <span className="text-xs text-muted-foreground">SVG</span>
        </div>
        <div className="overflow-hidden rounded-md border border-border bg-background">
          <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => copyWithFeedback(svg)} className="min-h-11">
          Copy SVG
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11">
          Download .svg
        </Button>
        <TwoStepClear question="Reset wave settings?" onErase={() => set(DEFAULTS)} />
      </div>
    </div>
  )
}
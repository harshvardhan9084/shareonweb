'use client'

// Wave Background Generator — creates layered wave hero backgrounds as SVG
// entirely in the browser. Uses a sine-wave path generator and renders the
// output as a self-contained SVG string. Nothing is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Waves } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULT_COLORS = ['#1e3a8a', '#3b82f6', '#93c5fd', '#dbeafe']
const WAVE_PRESETS = [
  { name: 'Gentle', freq: 2, amp: 0.06 },
  { name: 'Rolling', freq: 3, amp: 0.1 },
  { name: 'Bold', freq: 4, amp: 0.15 },
]

export function WaveBgGenTool() {
  const settings = useToolSettings('sow-wave-bg-gen-settings-v1', {
    layers: 3,
    opacity: 0.8,
    presetIndex: 0,
    colors: DEFAULT_COLORS,
  })

  const [layers, setLayers] = useState(settings.layers)
  const [opacity, setOpacity] = useState(settings.opacity)
  const [presetIndex, setPresetIndex] = useState(settings.presetIndex)
  const [colors, setColors] = useState<string[]>(settings.colors)
  const [copied, setCopied] = useState(false)

  const preset = WAVE_PRESETS[presetIndex]
  const width = 1200
  const height = 400

  const wavePath = useCallback((phase: number, amp: number, freq: number) => {
    const points: string[] = []
    const steps = 80
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * width
      const y = height / 2 + Math.sin((x / width) * Math.PI * 2 * freq + phase) * height * amp
      points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    }
    return points.join(' ')
  }, [])

  const svg = useMemo(() => {
    if (!colors.length || layers < 2 || layers > 5) return ''
    const layerPaths = Array.from({ length: layers }, (_, i) => {
      const c = colors[i % colors.length] || '#000'
      const phase = (i / layers) * Math.PI * 2
      const amp = preset.amp * (1 - i * 0.15)
      const freq = preset.freq + i * 0.5
      const d = `${wavePath(phase, amp, freq)} L${width},${height} L0,${height} Z`
      return `    <path d="${d}" fill="${c}" opacity="${opacity}" />`
    }).join('\n')
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">\n${layerPaths}\n</svg>`
  }, [colors, layers, opacity, preset, wavePath])

  const updateColor = (index: number, value: string) => {
    const next = [...colors]
    next[index] = value
    setColors(next)
  }

  const download = () => {
    if (!svg) {
      toast.error('No valid SVG to download. Check your settings.')
      return
    }
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), safeFilename('wave-background.svg'))
  }

  const copy = () => {
    if (!svg) {
      toast.error('No valid SVG to copy. Check your settings.')
      return
    }
    copyWithFeedback(svg)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="layers">Wave Layers ({layers})</Label>
            <Slider
              id="layers"
              min={2}
              max={5}
              step={1}
              value={[layers]}
              onValueChange={(v) => setLayers(v[0])}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="opacity">Opacity ({Math.round(opacity * 100)}%)</Label>
            <Slider
              id="opacity"
              min={0.1}
              max={1}
              step={0.05}
              value={[opacity]}
              onValueChange={(v) => setOpacity(v[0])}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="preset">Wave Shape</Label>
            <Select value={String(presetIndex)} onValueChange={(v) => setPresetIndex(Number(v))}>
              <SelectTrigger id="preset" className="min-h-11 w-full">
                <SelectValue placeholder="Choose shape" />
              </SelectTrigger>
              <SelectContent>
                {WAVE_PRESETS.map((p, i) => (
                  <SelectItem key={p.name} value={String(i)}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Layer Colors</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: layers }, (_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    type="color"
                    value={colors[i] || '#000000'}
                    onChange={(e) => updateColor(i, e.target.value)}
                    aria-label={`Layer ${i + 1} color`}
                    className="h-11 w-14 cursor-pointer p-1"
                  />
                  <span className="text-xs text-muted-foreground">Layer {i + 1}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={copy} className="min-h-11 flex-1" disabled={!svg}>
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy SVG'}
            </Button>
            <Button onClick={download} variant="outline" className="min-h-11 flex-1" disabled={!svg}>
              <Download className="mr-2 h-4 w-4" />
              Download SVG
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Live Preview</Label>
          <div className="overflow-hidden rounded-lg border border-border bg-background">
            {svg ? (
              <div dangerouslySetInnerHTML={{ __html: svg }} className="aspect-[3/1] w-full" />
            ) : (
              <div className="flex aspect-[3/1] w-full items-center justify-center text-sm text-muted-foreground">
                <Waves className="mr-2 h-5 w-5" />
                Adjust settings to generate
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

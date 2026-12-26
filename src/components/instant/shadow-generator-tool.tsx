'use client'

// Box Shadow Generator — builds layered CSS box shadows with sliders, color
// pickers, a live preview, copy, and download. All computation stays in the tab.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type ShadowLayer = {
  offsetX: number
  offsetY: number
  blur: number
  spread: number
  color: string
}

const defaultLayers = (): ShadowLayer[] => [
  { offsetX: 0, offsetY: 4, blur: 6, spread: -1, color: 'rgba(0, 0, 0, 0.1)' },
  { offsetX: 0, offsetY: 2, blur: 4, spread: -2, color: 'rgba(0, 0, 0, 0.06)' },
]

const layerToCss = (l: ShadowLayer) =>
  `${l.offsetX}px ${l.offsetY}px ${l.blur}px ${l.spread}px ${l.color}`

const buildCss = (layers: ShadowLayer[]) =>
  layers.length ? `box-shadow: ${layers.map(layerToCss).join(', ')};` : ''

export function ShadowGeneratorTool() {
  const [layers, setLayers] = useState<ShadowLayer[]>(defaultLayers)
  const settings = useToolSettings('sow-shadow-generator-settings-v1', { previewBg: '#ffffff' })

  const updateLayer = useCallback((index: number, patch: Partial<ShadowLayer>) => {
    setLayers(prev => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  }, [])

  const addLayer = useCallback(() => {
    setLayers(prev => [...prev, { offsetX: 0, offsetY: 0, blur: 8, spread: 0, color: 'rgba(0, 0, 0, 0.2)' }])
  }, [])

  const removeLayer = useCallback((index: number) => {
    setLayers(prev => {
      if (prev.length <= 1) {
        toast.error('Keep at least one layer.')
        return prev
      }
      return prev.filter((_, i) => i !== index)
    })
  }, [])

  const css = buildCss(layers)

  const handleCopy = useCallback(() => {
    if (!css) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(css)
  }, [css])

  const handleDownload = useCallback(() => {
    if (!css) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([css], { type: 'text/css' }), safeFilename('box-shadow.css'))
  }, [css])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      {/* Live preview */}
      <div className="rounded-lg border border-border p-6" style={{ background: settings.previewBg }}>
        <div
          className="mx-auto flex h-40 w-40 items-center justify-center rounded-lg bg-background text-sm text-muted-foreground"
          style={{ boxShadow: layers.length ? layers.map(layerToCss).join(', ') : 'none' }}
        >
          Preview
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Label htmlFor="preview-bg" className="shrink-0 text-sm">Preview background</Label>
          <Input
            id="preview-bg"
            type="color"
            value={settings.previewBg}
            onChange={(e) => settings.set('previewBg', e.target.value)}
            className="h-11 w-16 cursor-pointer p-1"
          />
        </div>
      </div>

      {/* Layer controls */}
      <div className="space-y-4">
        {layers.map((layer, index) => (
          <div key={index} className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Layer {index + 1}</span>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11 px-3 text-muted-foreground hover:text-destructive"
                onClick={() => removeLayer(index)}
                aria-label={`Remove layer ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            {(
              [
                { key: 'offsetX', label: 'X offset', min: -50, max: 50, step: 1 },
                { key: 'offsetY', label: 'Y offset', min: -50, max: 50, step: 1 },
                { key: 'blur', label: 'Blur', min: 0, max: 100, step: 1 },
                { key: 'spread', label: 'Spread', min: -50, max: 50, step: 1 },
              ] as const
            ).map(({ key, label, min, max, step }) => (
              <div key={key} className="grid grid-cols-[80px_1fr_3.5rem] items-center gap-3">
                <Label htmlFor={`${key}-${index}`} className="text-xs text-muted-foreground">{label}</Label>
                <Slider
                  id={`${key}-${index}`}
                  min={min}
                  max={max}
                  step={step}
                  value={[layer[key]]}
                  onValueChange={([v]) => updateLayer(index, { [key]: v })}
                  className="min-h-11"
                />
                <Input
                  type="number"
                  value={layer[key]}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    if (!Number.isFinite(v)) return
                    updateLayer(index, { [key]: Math.max(min, Math.min(max, v)) })
                  }}
                  className="h-11 text-xs"
                  aria-label={`${label} value for layer ${index + 1}`}
                />
              </div>
            ))}

            <div className="grid grid-cols-[80px_1fr_auto] items-center gap-3">
              <Label htmlFor={`color-${index}`} className="text-xs text-muted-foreground">Color</Label>
              <Input
                id={`color-${index}`}
                type="color"
                value={layer.color.startsWith('rgba') ? '#000000' : layer.color}
                onChange={(e) => {
                  const hex = e.target.value
                  const r = parseInt(hex.slice(1, 3), 16)
                  const g = parseInt(hex.slice(3, 5), 16)
                  const b = parseInt(hex.slice(5, 7), 16)
                  updateLayer(index, { color: `rgba(${r}, ${g}, ${b}, 0.5)` })
                }}
                className="h-11 w-full cursor-pointer p-1"
              />
              <Input
                type="text"
                value={layer.color}
                onChange={(e) => updateLayer(index, { color: e.target.value })}
                className="h-11 w-36 text-xs font-mono"
                aria-label={`Color value for layer ${index + 1}`}
              />
            </div>
          </div>
        ))}
      </div>

      <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={addLayer}>
        <Plus className="mr-2 h-4 w-4" /> Add layer
      </Button>

      {/* Output */}
      <div className="space-y-2">
        <Label htmlFor="css-output">Generated CSS</Label>
        <div className="flex items-start gap-2">
          <code
            id="css-output"
            className={cn(
              'flex-1 rounded-md border bg-background p-3 text-xs leading-relaxed break-all',
              !css && 'text-muted-foreground'
            )}
          >
            {css || 'Add a layer to start building your shadow.'}
          </code>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button onClick={handleCopy} disabled={!css} className="min-h-11 flex-1 sm:flex-none">
            <Copy className="mr-2 h-4 w-4" /> Copy CSS
          </Button>
          <Button variant="outline" onClick={handleDownload} disabled={!css} className="min-h-11 flex-1 sm:flex-none">
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
        </div>
      </div>
    </div>
  )
}

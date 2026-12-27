'use client'

// Text Shadow Generator — design layered text shadows with live preview
// and generated CSS. Everything stays in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const MAX_LAYERS = 5

const DEFAULTS = {
  text: 'Shadow',
  fontSize: 64,
}

interface ShadowLayer {
  x: number
  y: number
  blur: number
  color: string
}

function defaultLayer(): ShadowLayer {
  return { x: 2, y: 2, blur: 4, color: '#000000' }
}

export function TextShadowGenTool() {
  const [settings, set] = useToolSettings('text-shadow-gen', DEFAULTS)
  const [layers, setLayers] = useState<ShadowLayer[]>([defaultLayer()])

  const updateLayer = useCallback((index: number, patch: Partial<ShadowLayer>) => {
    setLayers(prev => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  }, [])

  const addLayer = useCallback(() => {
    setLayers(prev => {
      if (prev.length >= MAX_LAYERS) {
        toast.error(`Maximum ${MAX_LAYERS} layers.`)
        return prev
      }
      return [...prev, defaultLayer()]
    })
  }, [])

  const removeLayer = useCallback((index: number) => {
    setLayers(prev => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)))
  }, [])

  const clearAll = useCallback(() => {
    setLayers([defaultLayer()])
    set({ text: 'Shadow', fontSize: 64 })
    toast.success('Reset to defaults.')
  }, [set])

  const cssText = useMemo(() => {
    if (layers.length === 0) return 'none'
    return layers
      .map(l => `${l.x}px ${l.y}px ${l.blur}px ${l.color}`)
      .join(', ')
  }, [layers])

  const handleCopy = useCallback(() => {
    if (!settings.text.trim()) {
      toast.error('Type some text first.')
      return
    }
    const css = `text-shadow: ${cssText};`
    copyWithFeedback(css)
  }, [settings.text, cssText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All text and shadow math stays in this tab on your device." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="text-input">Text</Label>
            <Input
              id="text-input"
              value={settings.text}
              onChange={e => set({ text: e.target.value })}
              className="min-h-11"
              placeholder="Type your text…"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="font-size">Font size — {settings.fontSize}px</Label>
            <Slider
              id="font-size"
              min={24}
              max={160}
              step={2}
              value={[settings.fontSize]}
              onValueChange={v => set({ fontSize: v[0] })}
              className="py-2"
            />
          </div>

          <div className="flex items-center justify-between">
            <Badge variant="secondary">{layers.length} / {MAX_LAYERS} layers</Badge>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={addLayer} className="min-h-11">
                <Plus className="mr-1 h-4 w-4" /> Add layer
              </Button>
              <TwoStepClear
                question="Reset all layers to defaults?"
                onErase={clearAll}
                confirmLabel="Reset"
                keepLabel="Cancel"
              />
            </div>
          </div>

          <div className="space-y-4">
            {layers.map((layer, i) => (
              <div key={i} className="rounded-lg border border-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Layer {i + 1}</Label>
                  {layers.length > 1 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeLayer(i)}
                      className="min-h-11 min-w-11"
                      aria-label={`Remove layer ${i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">X</Label>
                    <Input
                      type="number"
                      value={layer.x}
                      onChange={e => updateLayer(i, { x: Number(e.target.value) })}
                      className="min-h-11"
                      aria-label={`Layer ${i + 1} horizontal offset`}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Y</Label>
                    <Input
                      type="number"
                      value={layer.y}
                      onChange={e => updateLayer(i, { y: Number(e.target.value) })}
                      className="min-h-11"
                      aria-label={`Layer ${i + 1} vertical offset`}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Blur</Label>
                    <Input
                      type="number"
                      min={0}
                      value={layer.blur}
                      onChange={e => updateLayer(i, { blur: Math.max(0, Number(e.target.value)) })}
                      className="min-h-11"
                      aria-label={`Layer ${i + 1} blur`}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Color</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={layer.color}
                      onChange={e => updateLayer(i, { color: e.target.value })}
                      className="min-h-11 h-11 w-14 flex-none"
                      aria-label={`Layer ${i + 1} color`}
                    />
                    <Input
                      value={layer.color}
                      onChange={e => updateLayer(i, { color: e.target.value })}
                      className="min-h-11 font-mono"
                      aria-label={`Layer ${i + 1} color hex`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border p-6 flex items-center justify-center min-h-48 bg-background">
            <div
              style={{
                fontSize: `${settings.fontSize}px`,
                fontWeight: 700,
                color: '#ffffff',
                textShadow: cssText,
                lineHeight: 1.2,
                textAlign: 'center',
                wordBreak: 'break-word',
              }}
            >
              {settings.text || 'Shadow'}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="css-output">CSS output</Label>
            <div className="relative">
              <textarea
                id="css-output"
                readOnly
                value={`text-shadow: ${cssText};`}
                className="min-h-24 w-full rounded-md border bg-background p-3 font-mono text-sm"
              />
              <Button
                variant="outline"
                size="sm"
                className="absolute right-2 top-2 min-h-11"
                onClick={handleCopy}
              >
                Copy CSS
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

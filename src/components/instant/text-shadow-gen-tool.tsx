'use client'

// Text Shadow Generator — layer up to three text shadows with live preview
// and CSS export. Everything runs on this device; nothing is uploaded.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ShadowLayer {
  offsetX: number
  offsetY: number
  blur: number
  color: string
}

const DEFAULT_LAYERS: ShadowLayer[] = [
  { offsetX: 2, offsetY: 2, blur: 0, color: '#000000' },
]

const defaultSettings = {
  text: 'Hello Shadow',
  fontSize: 48,
  textColor: '#111111',
  layers: DEFAULT_LAYERS,
}

export function TextShadowGenTool() {
  const [settings, setSettings] = useToolSettings('text-shadow-gen-settings-v1', defaultSettings)
  const [layers, setLayers] = useState<ShadowLayer[]>(settings.layers)

  const updateLayer = useCallback((index: number, patch: Partial<ShadowLayer>) => {
    setLayers(prev => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  }, [])

  const addLayer = useCallback(() => {
    if (layers.length >= 3) {
      toast.error('Maximum of three shadow layers.')
      return
    }
    setLayers(prev => [...prev, { offsetX: 1, offsetY: 1, blur: 0, color: '#000000' }])
  }, [layers.length])

  const removeLayer = useCallback((index: number) => {
    setLayers(prev => prev.filter((_, i) => i !== index))
  }, [])

  const cssShadow = useCallback(() => {
    return layers.map(l => `${l.offsetX}px ${l.offsetY}px ${l.blur}px ${l.color}`).join(', ')
  }, [layers])

  const css = `text-shadow: ${cssShadow()};`

  const download = useCallback(() => {
    const filename = safeFilename('text-shadow.css')
    downloadBlob(new Blob([css], { type: 'text/css' }), filename)
    toast.success('CSS downloaded.')
  }, [css])

  const copyCss = useCallback(() => {
    copyWithFeedback(css)
  }, [css])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      {/* Sample text preview */}
      <div className="rounded-lg border bg-background p-6">
        <p
          className="break-words text-center font-semibold"
          style={{ fontSize: `${settings.fontSize}px`, color: settings.textColor, textShadow: cssShadow() }}
        >
          {settings.text || 'Your text here'}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="text">Sample text</Label>
        <Input
          id="text"
          value={settings.text}
          onChange={e => setSettings(prev => ({ ...prev, text: e.target.value }))}
          className="min-h-11"
          placeholder="Type something…"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="fontsize">Font size — {settings.fontSize}px</Label>
        <Slider
          id="fontsize"
          min={16}
          max={96}
          step={2}
          value={[settings.fontSize]}
          onValueChange={([v]) => setSettings(prev => ({ ...prev, fontSize: v }))}
          className="py-2"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="textcolor">Text color</Label>
        <Input
          id="textcolor"
          type="color"
          value={settings.textColor}
          onChange={e => setSettings(prev => ({ ...prev, textColor: e.target.value }))}
          className="h-11 w-full"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Shadow layers</h3>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addLayer} disabled={layers.length >= 3}>
            <Plus className="mr-1 h-4 w-4" /> Add layer
          </Button>
        </div>

        {layers.map((layer, index) => (
          <div key={index} className="rounded-lg border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Layer {index + 1}</span>
              {layers.length > 1 && (
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeLayer(index)} aria-label={`Remove layer ${index + 1}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor={`offsetx-${index}`}>X offset — {layer.offsetX}px</Label>
                <Slider
                  id={`offsetx-${index}`}
                  min={-50}
                  max={50}
                  step={1}
                  value={[layer.offsetX]}
                  onValueChange={([v]) => updateLayer(index, { offsetX: v })}
                  className="py-2"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`offsety-${index}`}>Y offset — {layer.offsetY}px</Label>
                <Slider
                  id={`offsety-${index}`}
                  min={-50}
                  max={50}
                  step={1}
                  value={[layer.offsetY]}
                  onValueChange={([v]) => updateLayer(index, { offsetY: v })}
                  className="py-2"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`blur-${index}`}>Blur — {layer.blur}px</Label>
              <Slider
                id={`blur-${index}`}
                min={0}
                max={50}
                step={1}
                value={[layer.blur]}
                onValueChange={([v]) => updateLayer(index, { blur: v })}
                className="py-2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`color-${index}`}>Color</Label>
              <Input
                id={`color-${index}`}
                type="color"
                value={layer.color}
                onChange={e => updateLayer(index, { color: e.target.value })}
                className="h-11 w-full"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-background p-3">
        <code className="block break-all text-xs">{css}</code>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={copyCss} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy CSS
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}

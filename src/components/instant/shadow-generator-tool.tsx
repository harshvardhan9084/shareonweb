'use client'

// Box Shadow Generator — builds layered box shadows with live preview and
// CSS output. All math and rendering happen in this tab via plain browser APIs.

import { useCallback, useMemo } from 'react'
import { Plus, Trash2, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ShadowLayer {
  x: number
  y: number
  blur: number
  spread: number
  color: string
  inset: boolean
}

const LAYER_DEFAULTS: ShadowLayer = { x: 0, y: 4, blur: 12, spread: 0, color: '#00000033', inset: false }

const DEFAULTS = {
  layers: [
    { ...LAYER_DEFAULTS, y: 2, blur: 6, color: '#0000001a' },
    { ...LAYER_DEFAULTS, y: 8, blur: 24, color: '#0000001f' },
  ] as ShadowLayer[],
  bg: '#ffffff',
}

export function ShadowGeneratorTool() {
  const [settings, set] = useToolSettings('shadow-generator', DEFAULTS)

  const updateLayer = useCallback(
    (index: number, patch: Partial<ShadowLayer>) => {
      set({ layers: settings.layers.map((l, i) => (i === index ? { ...l, ...patch } : l)) })
    },
    [settings.layers, set]
  )

  const addLayer = useCallback(() => {
    if (settings.layers.length >= 5) {
      toast.error('Maximum of five layers reached.')
      return
    }
    set({ layers: [...settings.layers, { ...LAYER_DEFAULTS }] })
  }, [settings.layers.length, set])

  const removeLayer = useCallback(
    (index: number) => {
      if (settings.layers.length === 1) {
        toast.error('Keep at least one shadow layer.')
        return
      }
      set({ layers: settings.layers.filter((_, i) => i !== index) })
    },
    [settings.layers, set]
  )

  const cssShadow = useMemo(() => {
    return settings.layers
      .map((l) => {
        const inset = l.inset ? 'inset ' : ''
        return `${inset}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px ${l.color}`
      })
      .join(', ')
  }, [settings.layers])

  const cssOutput = useMemo(() => `box-shadow: ${cssShadow};`, [cssShadow])

  const copyCss = useCallback(async () => {
    const ok = await copyWithFeedback(cssOutput)
    if (!ok) toast.error('Could not copy CSS.')
  }, [cssOutput])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your shadows are never sent anywhere." />

      <div className="grid gap-4 md:grid-cols-2">
        {/* Preview */}
        <div className="space-y-2">
          <Label>Preview</Label>
          <div
            className="flex min-h-48 items-center justify-center rounded-xl border border-border p-6"
            style={{ backgroundColor: settings.bg }}
          >
            <div
              className="h-28 w-40 rounded-lg bg-background"
              style={{ boxShadow: cssShadow }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bg">Preview background</Label>
            <div className="flex items-center gap-2">
              <Input
                id="bg"
                type="color"
                value={settings.bg}
                onChange={(e) => set({ bg: e.target.value })}
                className="h-11 w-14 p-1"
              />
              <Input
                value={settings.bg}
                onChange={(e) => set({ bg: e.target.value })}
                className="min-h-11 flex-1 font-mono"
                aria-label="Background color hex"
              />
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Shadow layers ({settings.layers.length}/5)</Label>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={addLayer}
              disabled={settings.layers.length >= 5}
            >
              <Plus className="mr-1 h-4 w-4" /> Add layer
            </Button>
          </div>

          <div className="max-h-96 space-y-4 overflow-y-auto pr-1">
            {settings.layers.map((layer, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium">Layer {i + 1}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-9 h-9 w-9 p-0"
                    onClick={() => removeLayer(i)}
                    aria-label={`Remove layer ${i + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor={`x-${i}`} className="text-xs">X offset</Label>
                    <Slider
                      id={`x-${i}`}
                      min={-50}
                      max={50}
                      step={1}
                      value={[layer.x]}
                      onValueChange={([v]) => updateLayer(i, { x: v })}
                    />
                    <span className="text-xs text-muted-foreground">{layer.x}px</span>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`y-${i}`} className="text-xs">Y offset</Label>
                    <Slider
                      id={`y-${i}`}
                      min={-50}
                      max={50}
                      step={1}
                      value={[layer.y]}
                      onValueChange={([v]) => updateLayer(i, { y: v })}
                    />
                    <span className="text-xs text-muted-foreground">{layer.y}px</span>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`blur-${i}`} className="text-xs">Blur</Label>
                    <Slider
                      id={`blur-${i}`}
                      min={0}
                      max={100}
                      step={1}
                      value={[layer.blur]}
                      onValueChange={([v]) => updateLayer(i, { blur: v })}
                    />
                    <span className="text-xs text-muted-foreground">{layer.blur}px</span>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`spread-${i}`} className="text-xs">Spread</Label>
                    <Slider
                      id={`spread-${i}`}
                      min={-50}
                      max={50}
                      step={1}
                      value={[layer.spread]}
                      onValueChange={([v]) => updateLayer(i, { spread: v })}
                    />
                    <span className="text-xs text-muted-foreground">{layer.spread}px</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Label htmlFor={`color-${i}`} className="text-xs">Color</Label>
                    <Input
                      id={`color-${i}`}
                      type="color"
                      value={layer.color.startsWith('#') && layer.color.length === 9 ? layer.color.slice(0, 7) : layer.color.replace(/[^#0-9a-f]/gi, '')}
                      onChange={(e) => {
                        const hex = e.target.value
                        const alpha = layer.color.includes('/') ? layer.color.split('/')[1].trim() : '33'
                        updateLayer(i, { color: `${hex}${alpha}` })
                      }}
                      className="h-9 w-12 p-1"
                    />
                  </div>
                  <Input
                    value={layer.color}
                    onChange={(e) => updateLayer(i, { color: e.target.value })}
                    className="min-h-11 flex-1 font-mono text-xs"
                    aria-label={`Layer ${i + 1} color`}
                    placeholder="#00000033"
                  />
                  <Select
                    value={layer.inset ? 'inset' : 'outer'}
                    onValueChange={(v) => updateLayer(i, { inset: v === 'inset' })}
                  >
                    <SelectTrigger className="min-h-11 w-24" aria-label={`Layer ${i + 1} type`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="outer">Outer</SelectItem>
                      <SelectItem value="inset">Inset</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Output */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="css-output">CSS output</Label>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyCss}>
              <Copy className="mr-1 h-4 w-4" /> Copy CSS
            </Button>
            <TwoStepClear
              question="Reset all shadow layers?"
              onErase={() => set({ layers: [{ ...LAYER_DEFAULTS }] })}
              confirmLabel="Reset"
              keepLabel="Cancel"
            />
          </div>
        </div>
        <textarea
          id="css-output"
          readOnly
          value={cssOutput}
          className="min-h-20 w-full resize-y rounded-md border bg-background p-3 font-mono text-sm"
          aria-label="Generated CSS"
        />
      </div>
    </div>
  )
}
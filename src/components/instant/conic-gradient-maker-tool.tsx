'use client'

// Conic Gradient Maker — build conic gradient pie and sweep backgrounds with
// CSS output. All rendering happens locally with Canvas; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { Plus, Trash2 } from 'lucide-react'

const DEFAULTS = {
  angle: 0,
  shape: 'sweep',
  colors: ['#ff0000', '#00ff00', '#0000ff'],
}

interface ColorStop {
  id: number
  color: string
}

export function ConicGradientMakerTool() {
  const [settings, set] = useToolSettings('conic-gradient-maker', DEFAULTS)
  const [stops, setStops] = useState<ColorStop[]>(
    settings.colors.map((c, i) => ({ id: i, color: c }))
  )
  const [angle, setAngle] = useState(settings.angle)
  const [shape, setShape] = useState(settings.shape)

  const updateColor = useCallback((id: number, color: string) => {
    setStops((prev) => prev.map((s) => (s.id === id ? { ...s, color } : s)))
  }, [])

  const addStop = useCallback(() => {
    setStops((prev) => [
      ...prev,
      { id: Date.now(), color: '#888888' },
    ])
  }, [])

  const removeStop = useCallback((id: number) => {
    setStops((prev) => {
      if (prev.length <= 2) {
        toast.error('Keep at least 2 color stops.')
        return prev
      }
      return prev.filter((s) => s.id !== id)
    })
  }, [])

  const buildCss = useCallback(() => {
    const stopsCss = stops
      .map((s, i) => `${s.color} ${Math.round((i / (stops.length - 1)) * 100)}%`)
      .join(', ')
    const gradient = `conic-gradient(from ${angle}deg, ${stopsCss})`
    return `background: ${gradient};`
  }, [stops, angle])

  const css = buildCss()

  const downloadCss = useCallback(() => {
    const blob = new Blob([`.conic-gradient {\n  ${css}\n}`], { type: 'text/css' })
    downloadBlob(blob, 'conic-gradient.css')
  }, [css])

  const previewStyle: React.CSSProperties = {
    background: `conic-gradient(from ${angle}deg, ${stops
      .map((s, i) => `${s.color} ${Math.round((i / (stops.length - 1)) * 100)}%`)
      .join(', ')})`,
    borderRadius: shape === 'pie' ? '50%' : '0',
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your colors never leave your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shape">Shape</Label>
            <Select value={shape} onValueChange={(v) => setShape(v as string)}>
              <SelectTrigger id="shape" className="min-h-11 w-full">
                <span>{shape === 'pie' ? 'Pie' : 'Sweep'}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sweep">Sweep</SelectItem>
                <SelectItem value="pie">Pie</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="angle">Angle: {angle}°</Label>
            <Slider
              id="angle"
              min={0}
              max={360}
              step={1}
              value={[angle]}
              onValueChange={(v) => setAngle(v[0])}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label>Color stops</Label>
            <div className="space-y-2">
              {stops.map((s, i) => (
                <div key={s.id} className="flex items-center gap-2">
                  <Input
                    type="color"
                    value={s.color}
                    onChange={(e) => updateColor(s.id, e.target.value)}
                    className="h-11 w-16 shrink-0 cursor-pointer border-border p-1"
                    aria-label={`Color stop ${i + 1}`}
                  />
                  <Input
                    value={s.color}
                    onChange={(e) => updateColor(s.id, e.target.value)}
                    className="min-h-11 flex-1 font-mono"
                    aria-label={`Hex value for color stop ${i + 1}`}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeStop(s.id)}
                    className="min-h-11 min-w-11"
                    aria-label={`Remove color stop ${i + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="outline" onClick={addStop} className="min-h-11 w-full">
              <Plus className="mr-2 h-4 w-4" /> Add color stop
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Preview</Label>
            <div
              className="aspect-square w-full rounded-xl border border-border"
              style={previewStyle}
              role="img"
              aria-label="Conic gradient preview"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="css-output">CSS output</Label>
            <pre
              id="css-output"
              className="max-h-40 overflow-auto rounded-md border border-border bg-background p-3 text-xs font-mono"
            >
              {css}
            </pre>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => copyWithFeedback(css)} className="min-h-11 flex-1">
              Copy CSS
            </Button>
            <Button variant="outline" onClick={downloadCss} className="min-h-11 flex-1">
              Download CSS
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

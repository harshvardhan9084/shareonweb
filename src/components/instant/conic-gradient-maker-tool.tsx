'use client'

// Conic Gradient Maker — builds conic gradient pie and sweep backgrounds with CSS output.
// Everything runs in this tab: color stops, angles, and preview are all local.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Stop = { color: string; angle: number }

export function ConicGradientMakerTool() {
  const [settings, setSettings] = useToolSettings('conic-gradient-maker', {
    style: 'pie' as 'pie' | 'sweep',
    stops: [
      { color: '#ef4444', angle: 0 },
      { color: '#f59e0b', angle: 120 },
      { color: '#22c55e', angle: 240 },
    ] as Stop[],
  })

  const [stops, setStops] = useState<Stop[]>(settings.stops)
  const [style, setStyle] = useState<'pie' | 'sweep'>(settings.style)
  const [copied, setCopied] = useState(false)

  const css = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.angle - b.angle)
    const parts = sorted.map((s) => `${s.color} ${s.angle}deg`)
    const gradient = `conic-gradient(${parts.join(', ')})`
    return `background: ${gradient};`
  }, [stops])

  const updateStop = useCallback((index: number, field: keyof Stop, value: string | number) => {
    setStops((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)))
  }, [])

  const addStop = useCallback(() => {
    if (stops.length >= 6) {
      toast.error('Maximum of six color stops.')
      return
    }
    const lastAngle = stops[stops.length - 1]?.angle ?? 0
    setStops((prev) => [...prev, { color: '#3b82f6', angle: Math.min(359, lastAngle + 60) }])
  }, [stops])

  const removeStop = useCallback((index: number) => {
    if (stops.length <= 2) {
      toast.error('Need at least two stops.')
      return
    }
    setStops((prev) => prev.filter((_, i) => i !== index))
  }, [stops])

  const handleCopy = useCallback(() => {
    copyWithFeedback(css)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [css])

  const handleDownload = useCallback(() => {
    const blob = new Blob([css], { type: 'text/css' })
    downloadBlob(blob, safeFilename('conic-gradient.css'))
  }, [css])

  const previewStyle = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.angle - b.angle)
    const parts = sorted.map((s, i) => {
      const next = sorted[(i + 1) % sorted.length]
      if (style === 'pie') {
        const end = i === sorted.length - 1 ? 360 : next.angle
        return `${s.color} ${s.angle}deg ${end}deg`
      }
      return `${s.color} ${s.angle}deg`
    })
    return { background: `conic-gradient(${parts.join(', ')})` }
  }, [stops, style])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your colors and CSS never leave your device." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="style">Style</Label>
            <Select id="style" value={style} onChange={(e) => setStyle(e.target.value as 'pie' | 'sweep')} className="min-h-11">
              <option value="pie">Pie (hard edges)</option>
              <option value="sweep">Sweep (soft blend)</option>
            </Select>
          </div>

          <div className="space-y-3">
            <Label>Color stops</Label>
            {stops.map((stop, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  type="color"
                  value={stop.color}
                  onChange={(e) => updateStop(index, 'color', e.target.value)}
                  className="h-11 w-14 shrink-0 cursor-pointer p-1"
                  aria-label={`Color stop ${index + 1} color`}
                />
                <Input
                  type="number"
                  value={stop.angle}
                  min={0}
                  max={359}
                  onChange={(e) => updateStop(index, 'angle', Math.max(0, Math.min(359, Number(e.target.value))))}
                  className="min-h-11 w-24"
                  aria-label={`Color stop ${index + 1} angle`}
                />
                <span className="text-sm text-muted-foreground">deg</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 min-w-11"
                  onClick={() => removeStop(index)}
                  aria-label={`Remove color stop ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={addStop}>
              <Plus className="mr-2 h-4 w-4" /> Add stop
            </Button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="aspect-square w-full rounded-xl border border-border" style={previewStyle} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="css-output">CSS output</Label>
            <div className="flex items-start gap-2">
              <code id="css-output" className="min-h-11 flex-1 break-all rounded-md border bg-background p-3 text-sm">
                {css}
              </code>
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" className="min-h-11 min-w-11" onClick={handleCopy} aria-label="Copy CSS">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
                <Button variant="outline" size="sm" className="min-h-11 min-w-11" onClick={handleDownload} aria-label="Download CSS">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
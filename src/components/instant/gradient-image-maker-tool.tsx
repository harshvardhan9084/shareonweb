'use client'

// Gradient Image Maker — creates linear or radial gradient PNGs on-device.
// Uses the Canvas API to render and export; nothing leaves the tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Plus, X } from 'lucide-react'
import { downloadBlob, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  type: 'linear',
  width: 800,
  height: 600,
  angle: 45,
  cx: 50,
  cy: 50,
  stops: [
    { offset: 0, color: '#6366f1' },
    { offset: 100, color: '#ec4899' },
  ],
}

export function GradientImageMakerTool() {
  const [settings, set] = useToolSettings('gradient-image-maker', DEFAULTS)
  const [previewUrl, setPreviewUrl] = useState('')
  const [sizeLabel, setSizeLabel] = useState('')

  const renderGradient = useCallback(() => {
    const width = Math.min(4096, Math.max(64, Math.round(settings.width) || 800))
    const height = Math.min(4096, Math.max(64, Math.round(settings.height) || 600))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const sortedStops = [...settings.stops]
      .filter((s) => s.color && /^#[0-9a-fA-F]{6}$/.test(s.color))
      .sort((a, b) => a.offset - b.offset)
    if (sortedStops.length < 2) {
      toast.error('Add at least 2 valid color stops (hex colors).')
      return
    }

    let gradient
    if (settings.type === 'linear') {
      const rad = (((settings.angle % 360) + 360) % 360) * (Math.PI / 180)
      const cx = width / 2
      const cy = height / 2
      const len = Math.abs(width * Math.cos(rad)) + Math.abs(height * Math.sin(rad))
      const x1 = cx - (len / 2) * Math.cos(rad)
      const y1 = cy - (len / 2) * Math.sin(rad)
      const x2 = cx + (len / 2) * Math.cos(rad)
      const y2 = cy + (len / 2) * Math.sin(rad)
      gradient = ctx.createLinearGradient(x1, y1, x2, y2)
    } else {
      const cx = Math.min(100, Math.max(0, settings.cx)) / 100 * width
      const cy = Math.min(100, Math.max(0, settings.cy)) / 100 * height
      const radius = Math.max(width, height) * 0.75
      gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
    }

    for (const stop of sortedStops) {
      const offset = Math.min(100, Math.max(0, stop.offset))
      gradient.addColorStop(offset / 100, stop.color)
    }

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)

    canvas.toBlob((b) => {
      if (!b) {
        toast.error('Could not render the gradient.')
        return
      }
      const url = URL.createObjectURL(b)
      setPreviewUrl(url)
      setSizeLabel(formatBytes(b.size))
    }, 'image/png')
  }, [settings])

  const updateStop = useCallback((index: number, field: 'offset' | 'color', value: string) => {
    set({
      stops: settings.stops.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    })
  }, [settings.stops, set])

  const addStop = useCallback(() => {
    if (settings.stops.length >= 8) {
      toast.error('Maximum 8 color stops.')
      return
    }
    const lastOffset = settings.stops[settings.stops.length - 1]?.offset ?? 100
    const newOffset = Math.min(100, lastOffset + 10)
    set({ stops: [...settings.stops, { offset: newOffset, color: '#f59e0b' }] })
  }, [settings.stops, set])

  const removeStop = useCallback((index: number) => {
    if (settings.stops.length <= 2) {
      toast.error('Need at least 2 stops.')
      return
    }
    set({ stops: settings.stops.filter((_, i) => i !== index) })
  }, [settings.stops, set])

  const download = useCallback(() => {
    if (!previewUrl) {
      toast.error('Render the gradient first.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.min(4096, Math.max(64, Math.round(settings.width) || 800))
    canvas.height = Math.min(4096, Math.max(64, Math.round(settings.height) || 600))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((b) => {
        if (b) downloadBlob(b, `gradient-${canvas.width}x${canvas.height}.png`)
      }, 'image/png')
    }
    img.src = previewUrl
  }, [previewUrl, settings.width, settings.height])

  const clearAll = useCallback(() => {
    set(DEFAULTS)
    setPreviewUrl('')
    setSizeLabel('')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your gradient never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="grad-type">Style</Label>
          <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
            <SelectTrigger id="grad-type" className="min-h-11">
              <SelectValue placeholder="Style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="linear">Linear</SelectItem>
              <SelectItem value="radial">Radial</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="grad-angle">Angle°</Label>
          <Input
            id="grad-angle"
            type="number"
            min={0}
            max={360}
            value={settings.angle}
            onChange={(e) => set({ angle: Number(e.target.value) })}
            className="min-h-11"
            disabled={settings.type !== 'linear'}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="grad-width">Width px</Label>
          <Input
            id="grad-width"
            type="number"
            min={64}
            max={4096}
            value={settings.width}
            onChange={(e) => set({ width: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="grad-height">Height px</Label>
          <Input
            id="grad-height"
            type="number"
            min={64}
            max={4096}
            value={settings.height}
            onChange={(e) => set({ height: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
      </div>

      {settings.type === 'radial' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Center X {settings.cx}%</Label>
            <Slider value={[settings.cx]} onValueChange={([v]) => set({ cx: v })} min={0} max={100} />
          </div>
          <div className="space-y-2">
            <Label>Center Y {settings.cy}%</Label>
            <Slider value={[settings.cy]} onValueChange={([v]) => set({ cy: v })} min={0} max={100} />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Color Stops</Label>
          <Button variant="outline" size="sm" onClick={addStop} className="min-h-11">
            <Plus className="h-4 w-4" /> Add Stop
          </Button>
        </div>
        <div className="space-y-2">
          {settings.stops.map((stop, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                type="color"
                value={stop.color}
                onChange={(e) => updateStop(i, 'color', e.target.value)}
                className="h-11 w-16 shrink-0 p-1"
                aria-label={`Stop ${i + 1} color`}
              />
              <Input
                type="number"
                min={0}
                max={100}
                value={stop.offset}
                onChange={(e) => updateStop(i, 'offset', e.target.value)}
                className="min-h-11 w-24"
                aria-label={`Stop ${i + 1} offset percent`}
              />
              <span className="text-sm text-muted-foreground">%</span>
              <Button variant="ghost" size="icon" onClick={() => removeStop(i)} className="min-h-11 min-w-11" aria-label={`Remove stop ${i + 1}`}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={renderGradient} className="min-h-11">Render Gradient</Button>
        <Button variant="outline" onClick={download} disabled={!previewUrl} className="min-h-11">Download PNG</Button>
        <TwoStepClear question="Clear all gradient settings?" onErase={clearAll} />
      </div>

      {previewUrl && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Preview</Label>
            <span className="text-sm text-muted-foreground">{sizeLabel}</span>
          </div>
          <div className="rounded-md border border-border p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Gradient preview" className="h-auto w-full rounded-sm" />
          </div>
        </div>
      )}
    </div>
  )
}
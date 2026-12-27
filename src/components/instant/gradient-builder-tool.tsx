'use client'

// CSS Gradient Builder — compose linear and radial gradients with stops and
// copy the generated CSS. Everything runs on this device: colors are picked
// with native inputs and the preview is drawn on a canvas in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  gradientType: 'linear',
  angle: 90,
  shape: 'circle',
  position: 'center',
  stops: [
    { color: '#ff6b6b', pos: 0 },
    { color: '#4ecdc4', pos: 100 },
  ],
}

export function GradientBuilderTool() {
  const [settings, set] = useToolSettings('gradient-builder', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const css = useCallback(() => {
    const stops = settings.stops
      .map((s) => `${s.color} ${s.pos}%`)
      .join(', ')
    if (!stops) return ''
    if (settings.gradientType === 'linear') {
      return `background: linear-gradient(${settings.angle}deg, ${stops});`
    }
    return `background: radial-gradient(${settings.shape} at ${settings.position}, ${stops});`
  }, [settings])

  const updateStop = (i: number, patch: { color?: string; pos?: number }) => {
    const stops = settings.stops.map((s, idx) => (idx === i ? { ...s, ...patch } : s))
    set({ stops })
  }

  const addStop = () => {
    if (settings.stops.length >= 8) {
      toast.error('Maximum 8 stops allowed.')
      return
    }
    set({ stops: [...settings.stops, { color: '#f7b731', pos: 50 }] })
  }

  const removeStop = (i: number) => {
    if (settings.stops.length <= 2) {
      toast.error('Keep at least 2 stops.')
      return
    }
    set({ stops: settings.stops.filter((_, idx) => idx !== i) })
  }

  const handleCopy = async () => {
    const ok = await copyWithFeedback(css())
    if (ok) setCopied(true)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your colors and stops never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="gradient-type">Type</Label>
          <Select
            value={settings.gradientType}
            onValueChange={(v: string) => set({ gradientType: v })}
          >
            <SelectTrigger id="gradient-type" className="min-h-11 w-full">
              <span>{settings.gradientType === 'linear' ? 'Linear' : 'Radial'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="linear">Linear</SelectItem>
              <SelectItem value="radial">Radial</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.gradientType === 'linear' ? (
          <div className="space-y-2">
            <Label htmlFor="angle">Angle ({settings.angle}°)</Label>
            <Input
              id="angle"
              type="range"
              min="0"
              max="360"
              value={settings.angle}
              onChange={(e) => set({ angle: Number(e.target.value) })}
              className="min-h-11"
            />
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="shape">Shape</Label>
              <Select
                value={settings.shape}
                onValueChange={(v: string) => set({ shape: v })}
              >
                <SelectTrigger id="shape" className="min-h-11 w-full">
                  <span>{settings.shape}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="circle">Circle</SelectItem>
                  <SelectItem value="ellipse">Ellipse</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="position">Position</Label>
              <Select
                value={settings.position}
                onValueChange={(v: string) => set({ position: v })}
              >
                <SelectTrigger id="position" className="min-h-11 w-full">
                  <span>{settings.position}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="center">Center</SelectItem>
                  <SelectItem value="top left">Top Left</SelectItem>
                  <SelectItem value="top right">Top Right</SelectItem>
                  <SelectItem value="bottom left">Bottom Left</SelectItem>
                  <SelectItem value="bottom right">Bottom Right</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Color Stops</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addStop}>
            <Plus className="mr-2 h-4 w-4" /> Add Stop
          </Button>
        </div>
        {settings.stops.map((stop, i) => (
          <div key={i} className="flex items-center gap-3 rounded-lg border border-border p-3">
            <Input
              type="color"
              value={stop.color}
              onChange={(e) => updateStop(i, { color: e.target.value })}
              aria-label={`Stop ${i + 1} color`}
              className="h-11 w-14 shrink-0 cursor-pointer p-1"
            />
            <Input
              type="range"
              min="0"
              max="100"
              value={stop.pos}
              onChange={(e) => updateStop(i, { pos: Number(e.target.value) })}
              aria-label={`Stop ${i + 1} position`}
              className="min-h-11 flex-1"
            />
            <span className="w-10 text-right text-sm tabular-nums text-muted-foreground">
              {stop.pos}%
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 shrink-0"
              onClick={() => removeStop(i)}
              aria-label={`Remove stop ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div
        className="h-32 rounded-lg border border-border"
        style={{ background: css().replace('background: ', '').replace(';', '') || '#fff' }}
        role="img"
        aria-label="Gradient preview"
      />

      <div className="space-y-2">
        <Label htmlFor="css-output">CSS Output</Label>
        <div className="flex items-center gap-2">
          <code
            id="css-output"
            className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm"
          >
            {css() || 'Add at least two stops to see CSS.'}
          </code>
          <Button variant="outline" className="min-h-11 shrink-0" onClick={handleCopy}>
            {copied ? 'Copied!' : 'Copy'}
          </Button>
        </div>
      </div>
    </div>
  )
}

'use client'

// CSS Gradient Builder — compose linear or radial gradients with color stops
// and copy the generated CSS. All gradient math and rendering happen in this
// tab using plain browser APIs; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Stop {
  id: string
  color: string
  position: number
}

function newStop(color: string, position: number): Stop {
  return { id: crypto.randomUUID(), color, position }
}

export function GradientBuilderTool() {
  const settings = useToolSettings('gradient-builder-settings-v1', {
    type: 'linear' as 'linear' | 'radial',
    angle: 90,
    shape: 'circle' as 'circle' | 'ellipse',
    size: 'farthest-corner' as string,
    position: 'center' as string,
  })

  const [stops, setStops] = useState<Stop[]>([
    newStop('#6366f1', 0),
    newStop('#ec4899', 100),
  ])

  const updateStop = useCallback((id: string, patch: Partial<Stop>) => {
    setStops(prev => prev.map(s => s.id === id ? { ...s, ...patch } : s))
  }, [])

  const addStop = useCallback(() => {
    setStops(prev => {
      if (prev.length >= 8) {
        toast.error('Maximum of 8 color stops.')
        return prev
      }
      const last = prev[prev.length - 1]
      const pos = last ? Math.min(100, last.position + 10) : 50
      const color = last ? last.color : '#000000'
      return [...prev, newStop(color, pos)]
    })
  }, [])

  const removeStop = useCallback((id: string) => {
    setStops(prev => {
      if (prev.length <= 2) {
        toast.error('At least 2 stops are required.')
        return prev
      }
      return prev.filter(s => s.id !== id)
    })
  }, [])

  const moveStop = useCallback((index: number, dir: -1 | 1) => {
    setStops(prev => {
      const target = index + dir
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }, [])

  const css = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.position - b.position)
    const stopStr = sorted.map(s => `${s.color} ${s.position}%`).join(', ')
    if (settings.type === 'linear') {
      return `background: linear-gradient(${settings.angle}deg, ${stopStr});`
    }
    const shape = settings.shape === 'circle' ? 'circle' : 'ellipse'
    return `background: radial-gradient(${shape} ${settings.size} at ${settings.position}, ${stopStr});`
  }, [stops, settings])

  const cssWithPrefix = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.position - b.position)
    const stopStr = sorted.map(s => `${s.color} ${s.position}%`).join(', ')
    if (settings.type === 'linear') {
      return `background: -webkit-linear-gradient(${settings.angle}deg, ${stopStr});\nbackground: linear-gradient(${settings.angle}deg, ${stopStr});`
    }
    const shape = settings.shape === 'circle' ? 'circle' : 'ellipse'
    return `background: -webkit-radial-gradient(${settings.shape} ${settings.size} at ${settings.position}, ${stopStr});\nbackground: radial-gradient(${shape} ${settings.size} at ${settings.position}, ${stopStr});`
  }, [stops, settings])

  const downloadCss = useCallback(() => {
    const blob = new Blob([cssWithPrefix], { type: 'text/css' })
    downloadBlob(blob, safeFilename('gradient.css'))
  }, [cssWithPrefix])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No gradient data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Type</Label>
          <Select value={settings.type} onValueChange={(v: 'linear' | 'radial') => settings.set({ type: v })}>
            <SelectTrigger className="min-h-11" aria-label="Gradient type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="linear">Linear</SelectItem>
              <SelectItem value="radial">Radial</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {settings.type === 'linear' ? (
          <div className="space-y-2">
            <Label htmlFor="angle">Angle: {settings.angle}°</Label>
            <Slider
              id="angle"
              min={0}
              max={360}
              step={1}
              value={[settings.angle]}
              onValueChange={([v]) => settings.set({ angle: v })}
              className="min-h-11"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="shape">Shape</Label>
            <Select value={settings.shape} onValueChange={(v: 'circle' | 'ellipse') => settings.set({ shape: v })}>
              <SelectTrigger id="shape" className="min-h-11" aria-label="Gradient shape"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="circle">Circle</SelectItem>
                <SelectItem value="ellipse">Ellipse</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {settings.type === 'radial' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="size">Size</Label>
            <Select value={settings.size} onValueChange={(v: string) => settings.set({ size: v })}>
              <SelectTrigger id="size" className="min-h-11" aria-label="Gradient size"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="closest-side">Closest side</SelectItem>
                <SelectItem value="closest-corner">Closest corner</SelectItem>
                <SelectItem value="farthest-side">Farthest side</SelectItem>
                <SelectItem value="farthest-corner">Farthest corner</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="position">Position</Label>
            <Select value={settings.position} onValueChange={(v: string) => settings.set({ position: v })}>
              <SelectTrigger id="position" className="min-h-11" aria-label="Gradient position"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="top left">Top left</SelectItem>
                <SelectItem value="top right">Top right</SelectItem>
                <SelectItem value="bottom left">Bottom left</SelectItem>
                <SelectItem value="bottom right">Bottom right</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Color stops</Label>
          <Button variant="outline" size="sm" onClick={addStop} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add stop
          </Button>
        </div>
        <div className="space-y-2">
          {stops.map((stop, i) => (
            <div key={stop.id} className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" className="min-h-11 min-w-11 px-2" onClick={() => moveStop(i, -1)} aria-label="Move stop up">↑</Button>
                <Button variant="ghost" size="sm" className="min-h-11 min-w-11 px-2" onClick={() => moveStop(i, 1)} aria-label="Move stop down">↓</Button>
              </div>
              <Input
                type="color"
                value={stop.color}
                onChange={(e) => updateStop(stop.id, { color: e.target.value })}
                className="min-h-11 w-16"
                aria-label={`Color for stop ${i + 1}`}
              />
              <Input
                type="number"
                value={stop.position}
                min={0}
                max={100}
                onChange={(e) => {
                  const val = Number(e.target.value)
                  if (Number.isNaN(val)) return
                  updateStop(stop.id, { position: Math.max(0, Math.min(100, val)) })
                }}
                className="min-h-11 w-20"
                aria-label={`Position for stop ${i + 1}`}
              />
              <span className="text-sm text-muted-foreground">%</span>
              <Button variant="ghost" size="sm" className="min-h-11 min-w-11 px-2" onClick={() => removeStop(stop.id)} aria-label="Remove stop">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div
        className="h-40 rounded-lg border border-border"
        style={{ background: css.replace('background: ', '').replace(';', '') }}
        aria-label="Gradient preview"
      />

      <div className="space-y-2">
        <Label htmlFor="css-output">CSS</Label>
        <textarea
          id="css-output"
          readOnly
          value={cssWithPrefix}
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => copyWithFeedback(cssWithPrefix)} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy CSS
        </Button>
        <Button variant="outline" onClick={downloadCss} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
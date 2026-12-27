'use client'

// Border Radius Generator — sculpt per-corner radii with visual handles.
// Renders a live canvas preview with draggable corner handles, sliders for
// fine control, and CSS output that can be copied or downloaded.
// Everything runs on-device via the Canvas API — no uploads, no servers.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  tl: 24,
  tr: 24,
  br: 24,
  bl: 24,
  preset: 'custom'
}

const PRESETS = {
  custom: { tl: 24, tr: 24, br: 24, bl: 24, label: 'Custom' },
  round: { tl: 999, tr: 999, br: 999, bl: 999, label: 'Fully Round' },
  soft: { tl: 12, tr: 12, br: 12, bl: 12, label: 'Soft' },
  sharp: { tl: 0, tr: 0, br: 0, bl: 0, label: 'Sharp' },
  asymmetric: { tl: 60, tr: 8, br: 48, bl: 16, label: 'Asymmetric' }
}

const MAX_RADIUS = 200

function cssFor(s: { tl: number; tr: number; br: number; bl: number }) {
  return `border-radius: ${s.tl}px ${s.tr}px ${s.br}px ${s.bl}px;`
}

export function RadiusGeneratorTool() {
  const [settings, set] = useToolSettings('radius-generator', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [dragging, setDragging] = useState<string | null>(null)
  const [hoverKey, setHoverKey] = useState<string | null>(null)

  const draw = useCallback((s: typeof DEFAULTS) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    const pad = 32
    const bw = w - pad * 2
    const bh = h - pad * 2

    ctx.clearRect(0, 0, w, h)

    // Background grid
    ctx.strokeStyle = 'hsl(var(--border))'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    for (let i = pad; i <= w - pad; i += 24) {
      ctx.beginPath()
      ctx.moveTo(i, pad)
      ctx.lineTo(i, h - pad)
      ctx.stroke()
    }
    for (let i = pad; i <= h - pad; i += 24) {
      ctx.beginPath()
      ctx.moveTo(pad, i)
      ctx.lineTo(w - pad, i)
      ctx.stroke()
    }
    ctx.setLineDash([])

    // Box with radii
    ctx.beginPath()
    const r = {
      tl: Math.min(s.tl, bw / 2, bh / 2),
      tr: Math.min(s.tr, bw / 2, bh / 2),
      br: Math.min(s.br, bw / 2, bh / 2),
      bl: Math.min(s.bl, bw / 2, bh / 2)
    }
    ctx.moveTo(pad + r.tl, pad)
    ctx.lineTo(w - pad - r.tr, pad)
    ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + r.tr)
    ctx.lineTo(w - pad, h - pad - r.br)
    ctx.quadraticCurveTo(w - pad, h - pad, w - pad - r.br, h - pad)
    ctx.lineTo(pad + r.bl, h - pad)
    ctx.quadraticCurveTo(pad, h - pad, pad, h - pad - r.bl)
    ctx.lineTo(pad, pad + r.tl)
    ctx.quadraticCurveTo(pad, pad, pad + r.tl, pad)
    ctx.closePath()
    ctx.fillStyle = 'hsl(var(--primary) / 0.12)'
    ctx.fill()
    ctx.strokeStyle = 'hsl(var(--primary))'
    ctx.lineWidth = 2.5
    ctx.stroke()

    // Handles
    const corners = {
      tl: [pad, pad],
      tr: [w - pad, pad],
      br: [w - pad, h - pad],
      bl: [pad, h - pad]
    } as const
    const handleR = 9
    ;(Object.keys(corners) as (keyof typeof corners)[]).forEach((key) => {
      const [cx, cy] = corners[key]
      const active = dragging === key || hoverKey === key
      ctx.beginPath()
      ctx.arc(cx, cy, handleR, 0, Math.PI * 2)
      ctx.fillStyle = active ? 'hsl(var(--primary))' : 'hsl(var(--background))'
      ctx.fill()
      ctx.strokeStyle = 'hsl(var(--primary))'
      ctx.lineWidth = 2
      ctx.stroke()
    })
  }, [dragging, hoverKey])

  const updateFromPoint = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const pad = 32
    const w = canvas.width
    const h = canvas.height
    const bw = w - pad * 2
    const bh = h - pad * 2

    const corner = {
      tl: [pad, pad],
      tr: [w - pad, pad],
      br: [w - pad, h - pad],
      bl: [pad, h - pad]
    } as const
    const [cx, cy] = corner[dragging as keyof typeof corner]
    const dist = Math.round(Math.sqrt((x - cx) ** 2 + (y - cy) ** 2))
    const clamped = Math.min(Math.max(dist, 0), Math.min(MAX_RADIUS, bw / 2, bh / 2))
    set({ [dragging]: clamped, preset: 'custom' })
  }, [dragging, set])

  const applyPreset = useCallback((key: string) => {
    const p = PRESETS[key as keyof typeof PRESETS]
    if (!p) return
    set({ tl: p.tl, tr: p.tr, br: p.br, bl: p.bl, preset: key })
  }, [set])

  const handleCopy = useCallback(() => {
    copyWithFeedback(cssFor(settings))
  }, [settings])

  const handleDownload = useCallback(() => {
    const css = `/* Generated by Border Radius Generator */\n${cssFor(settings)}\n`
    const blob = new Blob([css], { type: 'text/css' })
    downloadBlob(blob, 'border-radius.css')
  }, [settings])

  const handleReset = useCallback(() => {
    set({ ...PRESETS.custom, preset: 'custom' })
    toast.success('Radii reset to defaults.')
  }, [set])

  const cornerMeta = [
    { key: 'tl', label: 'Top Left' },
    { key: 'tr', label: 'Top Right' },
    { key: 'br', label: 'Bottom Right' },
    { key: 'bl', label: 'Bottom Left' }
  ] as const

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your radii never leave this device." />

      <Tabs defaultValue="preview" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="code">CSS</TabsTrigger>
        </TabsList>

        <TabsContent value="preview" className="space-y-6">
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={360}
              height={240}
              className="w-full rounded-lg border bg-background touch-none"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                const rect = e.currentTarget.getBoundingClientRect()
                const x = e.clientX - rect.left
                const y = e.clientY - rect.top
                const pad = 32
                const w = e.currentTarget.width
                const h = e.currentTarget.height
                const corners = {
                  tl: [pad, pad],
                  tr: [w - pad, pad],
                  br: [w - pad, h - pad],
                  bl: [pad, h - pad]
                } as const
                let nearest: string | null = null
                let minDist = 20
                ;(Object.keys(corners) as (keyof typeof corners)[]).forEach((key) => {
                  const [cx, cy] = corners[key]
                  const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
                  if (d < minDist) {
                    minDist = d
                    nearest = key
                  }
                })
                if (nearest) {
                  setDragging(nearest)
                  set({ [nearest]: 0 })
                }
              }}
              onPointerMove={(e) => {
                updateFromPoint(e)
                if (!dragging) {
                  const rect = e.currentTarget.getBoundingClientRect()
                  const x = e.clientX - rect.left
                  const y = e.clientY - rect.top
                  const pad = 32
                  const w = e.currentTarget.width
                  const h = e.currentTarget.height
                  const corners = {
                    tl: [pad, pad],
                    tr: [w - pad, pad],
                    br: [w - pad, h - pad],
                    bl: [pad, h - pad]
                  } as const
                  let over: string | null = null
                  ;(Object.keys(corners) as (keyof typeof corners)[]).forEach((key) => {
                    const [cx, cy] = corners[key]
                    if (Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) < 20) over = key
                  })
                  setHoverKey(over)
                }
              }}
              onPointerUp={() => setDragging(null)}
              onPointerLeave={() => setHoverKey(null)}
              aria-label="Border radius preview with draggable corner handles"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {cornerMeta.map(({ key, label }) => (
              <div key={key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`radius-${key}`} className="text-sm">{label}</Label>
                  <span className="text-sm text-muted-foreground tabular-nums">{settings[key]}px</span>
                </div>
                <Slider
                  id={`radius-${key}`}
                  value={[settings[key]]}
                  min={0}
                  max={MAX_RADIUS}
                  step={1}
                  onValueChange={([v]) => set({ [key]: v, preset: 'custom' })}
                  className="min-h-11"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label className="text-sm">Presets</Label>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(PRESETS) as [string, { label: string }][]).map(([key, p]) => (
                <Button
                  key={key}
                  variant={settings.preset === key ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-11"
                  onClick={() => applyPreset(key)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          <TwoStepClear
            question="Reset all corner radii to default values?"
            onErase={handleReset}
          />
        </TabsContent>

        <TabsContent value="code" className="space-y-4">
          <div className="rounded-md border bg-background p-4">
            <pre className="overflow-x-auto text-sm">
              <code>{cssFor(settings)}</code>
            </pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleCopy} className="min-h-11">Copy CSS</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">Download .css</Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
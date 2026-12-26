'use client'

// Safe Area Preview — renders iOS/Android safe area insets over a design-sized
// canvas. All geometry is computed locally with plain browser APIs; nothing is
// uploaded. The overlay helps you check that your UI respects the notch, status
// bar, home indicator, and system bars on common devices.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type DevicePreset = {
  name: string
  width: number
  height: number
  top: number
  bottom: number
  left: number
  right: number
  notch: boolean
}

const PRESETS: DevicePreset[] = [
  { name: 'iPhone 15 Pro', width: 393, height: 852, top: 62, bottom: 34, left: 0, right: 0, notch: true },
  { name: 'iPhone 14', width: 390, height: 844, top: 59, bottom: 34, left: 0, right: 0, notch: true },
  { name: 'iPhone SE (3rd gen)', width: 375, height: 667, top: 20, bottom: 0, left: 0, right: 0, notch: false },
  { name: 'iPad Pro 11"', width: 834, height: 1194, top: 24, bottom: 20, left: 0, right: 0, notch: false },
  { name: 'Pixel 8', width: 412, height: 915, top: 48, bottom: 24, left: 0, right: 0, notch: true },
  { name: 'Galaxy S23', width: 360, height: 780, top: 44, bottom: 24, left: 0, right: 0, notch: true },
]

export function SafeAreaPreviewTool() {
  const [preset, setPreset] = useState<string>(PRESETS[0].name)
  const [customWidth, setCustomWidth] = useState('393')
  const [customHeight, setCustomHeight] = useState('852')
  const [top, setTop] = useState('62')
  const [bottom, setBottom] = useState('34')
  const [left, setLeft] = useState('0')
  const [right, setRight] = useState('0')
  const [showNotch, setShowNotch] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [showHomeIndicator, setShowHomeIndicator] = useState(true)
  const [scale, setScale] = useState(1)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const settings = useToolSettings('sow-safe-area-preview-settings-v1', {
    preset: PRESETS[0].name,
    showNotch: true,
    showStatusBar: true,
    showHomeIndicator: true,
    scale: 1,
  })

  useEffect(() => {
    setPreset(settings.preset)
    setShowNotch(settings.showNotch)
    setShowStatusBar(settings.showStatusBar)
    setShowHomeIndicator(settings.showHomeIndicator)
    setScale(settings.scale)
  }, [settings])

  const applyPreset = useCallback((name: string) => {
    const p = PRESETS.find((x) => x.name === name)
    if (!p) return
    setPreset(p.name)
    setCustomWidth(String(p.width))
    setCustomHeight(String(p.height))
    setTop(String(p.top))
    setBottom(String(p.bottom))
    setLeft(String(p.left))
    setRight(String(p.right))
    setShowNotch(p.notch)
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = Number(customWidth) || 0
    const h = Number(customHeight) || 0
    if (w <= 0 || h <= 0) {
      toast.error('Enter a valid viewport width and height.')
      return
    }
    const cappedW = Math.min(w, 5000)
    const cappedH = Math.min(h, 5000)
    const s = Math.max(0.1, Math.min(Number(scale) || 1, 10))
    canvas.width = Math.max(1, Math.floor(cappedW * s))
    canvas.height = Math.max(1, Math.floor(cappedH * s))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    const t = Math.max(0, Number(top) || 0)
    const b = Math.max(0, Number(bottom) || 0)
    const l = Math.max(0, Number(left) || 0)
    const r = Math.max(0, Number(right) || 0)
    const tPx = Math.min(t * s, canvas.height)
    const bPx = Math.min(b * s, canvas.height - tPx)
    const lPx = Math.min(l * s, canvas.width)
    const rPx = Math.min(r * s, canvas.width - lPx)
    ctx.fillStyle = 'rgba(239, 68, 68, 0.18)'
    ctx.fillRect(0, 0, canvas.width, tPx)
    ctx.fillRect(0, canvas.height - bPx, canvas.width, bPx)
    ctx.fillRect(0, 0, lPx, canvas.height)
    ctx.fillRect(canvas.width - rPx, 0, rPx, canvas.height)
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = Math.max(1, 2 * s)
    ctx.strokeRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#22c55e'
    ctx.setLineDash([6 * s, 4 * s])
    ctx.strokeRect(lPx, tPx, canvas.width - lPx - rPx, canvas.height - tPx - bPx)
    ctx.setLineDash([])
    if (showStatusBar) {
      ctx.fillStyle = 'rgba(59, 130, 246, 0.25)'
      ctx.fillRect(0, 0, canvas.width, Math.min(tPx, 44 * s))
    }
    if (showHomeIndicator && bPx > 0) {
      ctx.fillStyle = 'rgba(139, 92, 246, 0.25)'
      ctx.fillRect(canvas.width / 2 - 60 * s, canvas.height - bPx + 4 * s, Math.min(120 * s, canvas.width - 120 * s), 4 * s)
    }
    if (showNotch) {
      ctx.fillStyle = '#111827'
      ctx.beginPath()
      const notchW = Math.min(120 * s, canvas.width * 0.6)
      ctx.roundRect(canvas.width / 2 - notchW / 2, 0, notchW, Math.min(28 * s, tPx), 14 * s)
      ctx.fill()
    }
  }, [customWidth, customHeight, top, bottom, left, right, scale, showNotch, showStatusBar, showHomeIndicator])

  useEffect(() => {
    draw()
  }, [draw])

  const handlePresetChange = useCallback((value: string) => {
    applyPreset(value)
  }, [applyPreset])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const name = safeFilename('safe-area-preview.png')
      downloadBlob(blob, name)
      toast.success('PNG downloaded.')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything renders in this tab via the Canvas API. No design data leaves your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="device-preset">Device preset</Label>
          <Select value={preset} onValueChange={handlePresetChange}>
            <SelectTrigger id="device-preset" className="min-h-11">
              <SelectValue placeholder="Pick a device" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="vp-width">Viewport width (px)</Label>
            <Input id="vp-width" type="number" min="1" value={customWidth} onChange={(e) => setCustomWidth(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vp-height">Viewport height (px)</Label>
            <Input id="vp-height" type="number" min="1" value={customHeight} onChange={(e) => setCustomHeight(e.target.value)} className="min-h-11" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([['Top inset', top, setTop], ['Bottom inset', bottom, setBottom], ['Left inset', left, setLeft], ['Right inset', right, setRight]] as const).map(([label, val, setter]) => (
          <div key={label} className="space-y-2">
            <Label htmlFor={`inset-${label.toLowerCase().replace(' ', '-')}`}>{label} (px)</Label>
            <Input id={`inset-${label.toLowerCase().replace(' ', '-')}`} type="number" min="0" value={val} onChange={(e) => setter(e.target.value)} className="min-h-11" />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Switch id="show-notch" checked={showNotch} onCheckedChange={setShowNotch} />
          <Label htmlFor="show-notch">Notch</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="show-status" checked={showStatusBar} onCheckedChange={setShowStatusBar} />
          <Label htmlFor="show-status">Status bar</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="show-home" checked={showHomeIndicator} onCheckedChange={setShowHomeIndicator} />
          <Label htmlFor="show-home">Home indicator</Label>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="scale">Scale</Label>
          <Input id="scale" type="range" min="0.1" max="3" step="0.1" value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-40" />
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button onClick={draw} className="min-h-11">Render preview</Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleDownload} className="min-h-11">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
          <Button variant="outline" onClick={() => copyWithFeedback(`${customWidth}×${customHeight} · top ${top} · bottom ${bottom} · left ${left} · right ${right}`)} className="min-h-11">
            <Copy className="mr-2 h-4 w-4" />
            Copy values
          </Button>
        </div>
      </div>
      <div className="overflow-auto rounded-lg border bg-background p-4">
        <canvas ref={canvasRef} className="mx-auto max-w-full" aria-label="Safe area preview canvas" />
      </div>
    </div>
  )
}

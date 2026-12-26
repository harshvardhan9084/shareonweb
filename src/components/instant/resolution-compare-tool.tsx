'use client'

// Resolution Compare — visually compare resolutions, pixel counts, and aspect
// ratios. Renders proportional rectangles and computes metrics entirely in the
// browser, so nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = [
  { label: '480p', w: 854, h: 480 },
  { label: '720p', w: 1280, h: 720 },
  { label: '1080p', w: 1920, h: 1080 },
  { label: '1440p', w: 2560, h: 1440 },
  { label: '4K UHD', w: 3840, h: 2160 },
  { label: '8K UHD', w: 7680, h: 4320 },
  { label: 'Instagram Story', w: 1080, h: 1920 },
  { label: 'Square 1:1', w: 1080, h: 1080 },
]

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function aspectRatio(w: number, h: number): string {
  const g = gcd(w, h)
  return `${w / g}:${h / g}`
}

function formatPixels(w: number, h: number): string {
  const total = w * h
  if (total >= 1_000_000) return `${(total / 1_000_000).toFixed(2)} MP`
  if (total >= 1_000) return `${(total / 1_000).toFixed(1)} KP`
  return `${total} px`
}

function parseDimension(value: string): number {
  const n = parseInt(value, 10)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function ResolutionCompareTool() {
  const settings = useToolSettings('sow-resolution-compare-settings-v1', {
    presetA: '1080p',
    presetB: '4K UHD',
    customA: false,
    customB: false,
    widthA: 1920,
    heightA: 1080,
    widthB: 3840,
    heightB: 2160,
  })

  const [presetA, setPresetA] = useState(settings.presetA)
  const [presetB, setPresetB] = useState(settings.presetB)
  const [customA, setCustomA] = useState(settings.customA)
  const [customB, setCustomB] = useState(settings.customB)
  const [widthA, setWidthA] = useState(String(settings.widthA))
  const [heightA, setHeightA] = useState(String(settings.heightA))
  const [widthB, setWidthB] = useState(String(settings.widthB))
  const [heightB, setHeightB] = useState(String(settings.heightB))

  const validateInputs = useCallback((): boolean => {
    if (customA) {
      const w = parseDimension(widthA)
      const h = parseDimension(heightA)
      if (w === 0 || h === 0) {
        toast.error('Resolution A needs positive width and height.')
        return false
      }
      if (w > 20000 || h > 20000) {
        toast.error('Dimensions are too large (max 20000 px).')
        return false
      }
    }
    if (customB) {
      const w = parseDimension(widthB)
      const h = parseDimension(heightB)
      if (w === 0 || h === 0) {
        toast.error('Resolution B needs positive width and height.')
        return false
      }
      if (w > 20000 || h > 20000) {
        toast.error('Dimensions are too large (max 20000 px).')
        return false
      }
    }
    return true
  }, [customA, customB, widthA, heightA, widthB, heightB])

  const dimsA = useMemo(() => {
    if (customA) {
      const w = parseDimension(widthA)
      const h = parseDimension(heightA)
      if (w > 0 && h > 0) return { w, h }
    }
    const p = PRESETS.find((x) => x.label === presetA)
    return p ? { w: p.w, h: p.h } : { w: 1920, h: 1080 }
  }, [customA, widthA, heightA, presetA])

  const dimsB = useMemo(() => {
    if (customB) {
      const w = parseDimension(widthB)
      const h = parseDimension(heightB)
      if (w > 0 && h > 0) return { w, h }
    }
    const p = PRESETS.find((x) => x.label === presetB)
    return p ? { w: p.w, h: p.h } : { w: 3840, h: 2160 }
  }, [customB, widthB, heightB, presetB])

  const maxW = Math.max(dimsA.w, dimsB.w)
  const maxH = Math.max(dimsA.h, dimsB.h)
  const scale = Math.min(280 / maxW, 140 / maxH)

  const rectA = { w: Math.max(dimsA.w * scale, 8), h: Math.max(dimsA.h * scale, 8) }
  const rectB = { w: Math.max(dimsB.w * scale, 8), h: Math.max(dimsB.h * scale, 8) }

  const summary = useMemo(() => {
    return `A: ${dimsA.w}×${dimsA.h} (${formatPixels(dimsA.w, dimsA.h)}, ${aspectRatio(dimsA.w, dimsA.h)})\nB: ${dimsB.w}×${dimsB.h} (${formatPixels(dimsB.w, dimsB.h)}, ${aspectRatio(dimsB.w, dimsB.h)})`
  }, [dimsA, dimsB])

  const handlePresetA = useCallback((value: string) => {
    setPresetA(value)
    setCustomA(false)
    const p = PRESETS.find((x) => x.label === value)
    if (p) {
      setWidthA(String(p.w))
      setHeightA(String(p.h))
    }
  }, [])

  const handlePresetB = useCallback((value: string) => {
    setPresetB(value)
    setCustomB(false)
    const p = PRESETS.find((x) => x.label === value)
    if (p) {
      setWidthB(String(p.w))
      setHeightB(String(p.h))
    }
  }, [])

  const handleCustomA = useCallback(() => {
    const w = parseDimension(widthA)
    const h = parseDimension(heightA)
    if (w === 0 || h === 0) {
      toast.error('Enter valid positive dimensions for A.')
      return
    }
    if (w > 20000 || h > 20000) {
      toast.error('Dimensions too large (max 20000 px).')
      return
    }
    setCustomA(true)
  }, [widthA, heightA])

  const handleCustomB = useCallback(() => {
    const w = parseDimension(widthB)
    const h = parseDimension(heightB)
    if (w === 0 || h === 0) {
      toast.error('Enter valid positive dimensions for B.')
      return
    }
    if (w > 20000 || h > 20000) {
      toast.error('Dimensions too large (max 20000 px).')
      return
    }
    setCustomB(true)
  }, [widthB, heightB])

  const reset = useCallback(() => {
    setPresetA('1080p')
    setPresetB('4K UHD')
    setCustomA(false)
    setCustomB(false)
    setWidthA('1920')
    setHeightA('1080')
    setWidthB('3840')
    setHeightB('2160')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="preset-a">Resolution A</Label>
          <Select value={presetA} onValueChange={handlePresetA}>
            <SelectTrigger id="preset-a" className="min-h-11">
              <SelectValue placeholder="Choose a preset" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.label} value={p.label}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="width-a">Width</Label>
              <Input id="width-a" type="number" min="1" value={widthA} onChange={(e) => setWidthA(e.target.value)} className="min-h-11" />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="height-a">Height</Label>
              <Input id="height-a" type="number" min="1" value={heightA} onChange={(e) => setHeightA(e.target.value)} className="min-h-11" />
            </div>
            <Button variant="outline" className="self-end min-h-11" onClick={handleCustomA}>Use</Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="preset-b">Resolution B</Label>
          <Select value={presetB} onValueChange={handlePresetB}>
            <SelectTrigger id="preset-b" className="min-h-11">
              <SelectValue placeholder="Choose a preset" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.label} value={p.label}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor="width-b">Width</Label>
              <Input id="width-b" type="number" min="1" value={widthB} onChange={(e) => setWidthB(e.target.value)} className="min-h-11" />
            </div>
            <div className="flex-1 space-y-1">
              <Label htmlFor="height-b">Height</Label>
              <Input id="height-b" type="number" min="1" value={heightB} onChange={(e) => setHeightB(e.target.value)} className="min-h-11" />
            </div>
            <Button variant="outline" className="self-end min-h-11" onClick={handleCustomB}>Use</Button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 rounded-lg border bg-background p-4">
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-end justify-center rounded border border-border bg-primary/10" style={{ width: rectA.w, height: rectA.h }}>
            <span className="px-1 text-[10px] font-medium text-primary">A</span>
          </div>
          <p className="text-xs text-muted-foreground">{dimsA.w}×{dimsA.h}</p>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-end justify-center rounded border border-border bg-secondary/30" style={{ width: rectB.w, height: rectB.h }}>
            <span className="px-1 text-[10px] font-medium text-muted-foreground">B</span>
          </div>
          <p className="text-xs text-muted-foreground">{dimsB.w}×{dimsB.h}</p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-md border bg-background p-3 text-sm">
          <p className="font-medium">A: {dimsA.w}×{dimsA.h}</p>
          <p className="text-muted-foreground">{formatPixels(dimsA.w, dimsA.h)} · {aspectRatio(dimsA.w, dimsA.h)}</p>
        </div>
        <div className="rounded-md border bg-background p-3 text-sm">
          <p className="font-medium">B: {dimsB.w}×{dimsB.h}</p>
          <p className="text-muted-foreground">{formatPixels(dimsB.w, dimsB.h)} · {aspectRatio(dimsB.w, dimsB.h)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" onClick={() => copyWithFeedback(summary)}>
          <Copy className="mr-2 h-4 w-4" /> Copy Summary
        </Button>
        <Button variant="outline" className="min-h-11" onClick={reset}>
          <RotateCcw className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>
    </div>
  )
}

'use client'

// Gradient Image Maker — builds linear or radial gradient PNGs for backgrounds.
// All rendering happens locally with the Canvas API; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, RefreshCw, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function GradientImageMakerTool() {
  const [style, setStyle] = useState<'linear' | 'radial'>('linear')
  const [colorA, setColorA] = useState('#6366f1')
  const [colorB, setColorB] = useState('#ec4899')
  const [angle, setAngle] = useState(90)
  const [cx, setCx] = useState(50)
  const [cy, setCy] = useState(50)
  const [width, setWidth] = useState(800)
  const [height, setHeight] = useState(600)
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('gradient-image-maker', {
    style: 'linear' as 'linear' | 'radial',
    colorA: '#6366f1',
    colorB: '#ec4899',
    angle: 90,
    cx: 50,
    cy: 50,
    width: 800,
    height: 600,
  })

  const applySettings = useCallback(() => {
    setStyle(settings.style)
    setColorA(settings.colorA)
    setColorB(settings.colorB)
    setAngle(settings.angle)
    setCx(settings.cx)
    setCy(settings.cy)
    setWidth(settings.width)
    setHeight(settings.height)
  }, [settings])

  const hexToRgb = useCallback((hex: string): [number, number, number] | null => {
    const clean = hex.replace('#', '').trim()
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
    const num = parseInt(clean, 16)
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
  }, [])

  const renderGradient = useCallback((): string | null => {
    const w = Number(width)
    const h = Number(height)
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) {
      toast.error('Width and height must be at least 1px.')
      return null
    }
    if (w > 4096 || h > 4096) {
      toast.error('Maximum size is 4096px per side.')
      return null
    }
    if (!hexToRgb(colorA) || !hexToRgb(colorB)) {
      toast.error('Please enter valid 6-digit hex colors.')
      return null
    }
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas is not supported in this browser.')
      return null
    }
    const rad = (angle * Math.PI) / 180
    const midX = w / 2
    const midY = h / 2
    const len = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))
    const x1 = midX - (len / 2) * Math.cos(rad)
    const y1 = midY - (len / 2) * Math.sin(rad)
    const x2 = midX + (len / 2) * Math.cos(rad)
    const y2 = midY + (len / 2) * Math.sin(rad)
    const grad = style === 'linear'
      ? ctx.createLinearGradient(x1, y1, x2, y2)
      : ctx.createRadialGradient(
          (w * cx) / 100,
          (h * cy) / 100,
          0,
          (w * cx) / 100,
          (h * cy) / 100,
          Math.max(w, h) * 0.7
        )
    grad.addColorStop(0, colorA)
    grad.addColorStop(1, colorB)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
    return canvas.toDataURL('image/png')
  }, [style, colorA, colorB, angle, cx, cy, width, height, hexToRgb])

  const preview = useMemo(() => renderGradient(), [renderGradient])

  const dataUrlToBlob = useCallback((dataUrl: string): Blob => {
    const parts = dataUrl.split(',')
    const mime = parts[0].match(/:(.*?);/)?.[1] ?? 'image/png'
    const bin = atob(parts[1])
    const arr = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
    return new Blob([arr], { type: mime })
  }, [])

  const download = useCallback(() => {
    const dataUrl = renderGradient()
    if (!dataUrl) return
    const blob = dataUrlToBlob(dataUrl)
    downloadBlob(blob, safeFilename(`gradient-${style}-${Number(width)}x${Number(height)}.png`))
  }, [renderGradient, dataUrlToBlob, style, width, height])

  const copy = useCallback(() => {
    const dataUrl = renderGradient()
    if (!dataUrl) return
    const blob = dataUrlToBlob(dataUrl)
    navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => {
      setCopied(true)
      toast.success('Gradient copied to clipboard.')
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      copyWithFeedback(dataUrl)
    })
  }, [renderGradient, dataUrlToBlob])

  useRunShortcut(() => download())

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No image data is sent anywhere." />
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="gradient-style">Style</Label>
            <Select value={style} onValueChange={(v) => { setStyle(v as 'linear' | 'radial'); settings.style = v as 'linear' | 'radial' }}>
              <SelectTrigger id="gradient-style" className="min-h-11">
                <SelectValue placeholder="Select style" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="linear">Linear</SelectItem>
                <SelectItem value="radial">Radial</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="color-a">Color A</Label>
              <div className="flex items-center gap-2">
                <input
                  id="color-a"
                  type="color"
                  value={colorA}
                  onChange={(e) => { setColorA(e.target.value); settings.colorA = e.target.value }}
                  className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-border bg-background"
                />
                <Input
                  value={colorA}
                  onChange={(e) => { setColorA(e.target.value); settings.colorA = e.target.value }}
                  className="min-h-11 font-mono"
                  aria-label="Color A hex value"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="color-b">Color B</Label>
              <div className="flex items-center gap-2">
                <input
                  id="color-b"
                  type="color"
                  value={colorB}
                  onChange={(e) => { setColorB(e.target.value); settings.colorB = e.target.value }}
                  className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-border bg-background"
                />
                <Input
                  value={colorB}
                  onChange={(e) => { setColorB(e.target.value); settings.colorB = e.target.value }}
                  className="min-h-11 font-mono"
                  aria-label="Color B hex value"
                />
              </div>
            </div>
          </div>
          {style === 'linear' ? (
            <div className="space-y-2">
              <Label htmlFor="angle">Angle: {angle}°</Label>
              <Slider
                id="angle"
                min={0}
                max={360}
                step={1}
                value={[angle]}
                onValueChange={(v) => { setAngle(v[0]); settings.angle = v[0] }}
                className="min-h-11"
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cx">Center X: {cx}%</Label>
                <Slider
                  id="cx"
                  min={0}
                  max={100}
                  step={1}
                  value={[cx]}
                  onValueChange={(v) => { setCx(v[0]); settings.cx = v[0] }}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cy">Center Y: {cy}%</Label>
                <Slider
                  id="cy"
                  min={0}
                  max={100}
                  step={1}
                  value={[cy]}
                  onValueChange={(v) => { setCy(v[0]); settings.cy = v[0] }}
                  className="min-h-11"
                />
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="width">Width (px)</Label>
              <Input
                id="width"
                type="number"
                min={1}
                max={4096}
                value={width}
                onChange={(e) => { setWidth(Number(e.target.value)); settings.width = Number(e.target.value) }}
                className="min-h-11 font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Height (px)</Label>
              <Input
                id="height"
                type="number"
                min={1}
                max={4096}
                value={height}
                onChange={(e) => { setHeight(Number(e.target.value)); settings.height = Number(e.target.value) }}
                className="min-h-11 font-mono"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={download} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" />
              Download PNG
            </Button>
            <Button variant="outline" onClick={copy} className="min-h-11 flex-1">
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy PNG'}
            </Button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="ghost" onClick={applySettings} className="min-h-11 flex-1">
              <RefreshCw className="mr-2 h-4 w-4" />
              Restore saved settings
            </Button>
            <Button variant="ghost" onClick={() => { setStyle('linear'); setColorA('#6366f1'); setColorB('#ec4899'); setAngle(90); setCx(50); setCy(50); setWidth(800); setHeight(600); }} className="min-h-11 flex-1">
              <X className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="flex items-center justify-center rounded-lg border border-border bg-muted p-4 min-h-[300px]">
            {preview ? (
              <img
                src={preview}
                alt={`${style} gradient preview`}
                className="max-w-full h-auto rounded-md shadow-sm"
              />
            ) : (
              <p className="text-sm text-muted-foreground">Adjust settings to generate a preview.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

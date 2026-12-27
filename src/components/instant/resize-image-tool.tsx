'use client'

// Resize Image — resizes images to exact pixel dimensions or by percentage
// with a lockable aspect ratio and quality control. All pixel work happens
// via the Canvas API in this tab; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  mode: 'exact' as 'exact' | 'percent',
  width: 800,
  height: 600,
  percent: 50,
  lockAspect: true,
  format: 'image/jpeg' as 'image/jpeg' | 'image/webp' | 'image/png',
  quality: 0.9,
}

export function ResizeImageTool() {
  const [settings, set] = useToolSettings('resize-image', DEFAULTS)
  const [original, setOriginal] = useState<HTMLImageElement | null>(null)
  const [originalName, setOriginalName] = useState('')
  const [originalSize, setOriginalSize] = useState(0)
  const [resultUrl, setResultUrl] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [resultName, setResultName] = useState('')
  const aspectRef = useRef(1)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      aspectRef.current = img.naturalWidth / img.naturalHeight
      setOriginal(img)
      setOriginalName(file.name)
      setOriginalSize(file.size)
      const defaults = { ...DEFAULTS }
      if (settings.mode === 'exact') {
        set({ width: img.naturalWidth, height: img.naturalHeight })
      }
      URL.revokeObjectURL(url)
    }
    img.onerror = () => toast.error('Could not read that image.')
    img.src = url
  }, [settings.mode, set])

  const computeDimensions = useCallback(() => {
    if (!original) return { width: 0, height: 0 }
    if (settings.mode === 'percent') {
      const w = Math.max(1, Math.round(original.naturalWidth * settings.percent / 100))
      const h = Math.max(1, Math.round(original.naturalHeight * settings.percent / 100))
      return { width: w, height: h }
    }
    let { width, height } = settings
    if (settings.lockAspect && width > 0 && height > 0) {
      const ratio = aspectRef.current
      const userRatio = width / height
      if (Math.abs(userRatio - ratio) > 0.001) {
        if (width / ratio > height) {
          height = Math.max(1, Math.round(width / ratio))
        } else {
          width = Math.max(1, Math.round(height * ratio))
        }
      }
    }
    return { width: Math.max(1, width), height: Math.max(1, height) }
  }, [original, settings])

  const run = useCallback(() => {
    if (!original) {
      toast.error('Drop an image first.')
      return
    }
    const { width, height } = computeDimensions()
    if (width < 1 || height < 1) {
      toast.error('Dimensions must be at least 1px.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas not supported here.')
      return
    }
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(original, 0, 0, width, height)
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Failed to encode the resized image.')
        return
      }
      if (resultUrl) URL.revokeObjectURL(resultUrl)
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultBlob(blob)
      const base = safeFilename(originalName.replace(/\.[^.]+$/, ''), 'image')
      const ext = settings.format === 'image/png' ? 'png' : settings.format === 'image/webp' ? 'webp' : 'jpg'
      setResultName(`${base}-${width}x${height}.${ext}`)
      toast.success(`Resized to ${width} × ${height}`)
    }, settings.format, settings.quality)
  }, [original, computeDimensions, settings.format, settings.quality, resultUrl, originalName])

  const onWidth = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Math.max(1, Number(e.target.value) || 1)
    set({ width: v })
    if (settings.lockAspect) {
      set({ height: Math.max(1, Math.round(v / aspectRef.current)) })
    }
  }, [settings.lockAspect, set])

  const onHeight = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Math.max(1, Number(e.target.value) || 1)
    set({ height: v })
    if (settings.lockAspect) {
      set({ width: Math.max(1, Math.round(v * aspectRef.current)) })
    }
  }, [settings.lockAspect, set])

  const download = useCallback(() => {
    if (!resultBlob) return
    downloadBlob(resultBlob, resultName)
  }, [resultBlob, resultName])

  const dims = computeDimensions()

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <DropZone onFiles={handleFiles} title="Drop an image here" hint="PNG, JPG or WebP" accept="image/*" multiple={false} />
      {original && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">{originalName}</Badge>
          <span>{original.naturalWidth} × {original.naturalHeight}px</span>
          <span>{formatBytes(originalSize)}</span>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="mode-select">Resize by</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'exact' | 'percent' })}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full">
            <SelectValue placeholder="Mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="exact">Exact pixels</SelectItem>
            <SelectItem value="percent">Percentage</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {settings.mode === 'exact' ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="width-input">Width (px)</Label>
              <Input id="width-input" type="number" min={1} value={settings.width} onChange={onWidth} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="height-input">Height (px)</Label>
              <Input id="height-input" type="number" min={1} value={settings.height} onChange={onHeight} className="min-h-11" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-md border p-3">
            <Label htmlFor="aspect-switch" className="cursor-pointer">Lock aspect ratio</Label>
            <Switch id="aspect-switch" checked={settings.lockAspect} onCheckedChange={(v) => set({ lockAspect: v })} />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="percent-slider">Scale</Label>
            <span className="text-sm font-medium">{settings.percent}%</span>
          </div>
          <Slider id="percent-slider" min={1} max={200} step={1} value={[settings.percent]} onValueChange={(v) => set({ percent: v[0] })} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="format-select">Format</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v as 'image/jpeg' | 'image/webp' | 'image/png' })}>
            <SelectTrigger id="format-select" className="min-h-11 w-full">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="image/jpeg">JPEG</SelectItem>
              <SelectItem value="image/webp">WebP</SelectItem>
              <SelectItem value="image/png">PNG</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.format !== 'image/png' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="quality-slider">Quality</Label>
              <span className="text-sm font-medium">{Math.round(settings.quality * 100)}%</span>
            </div>
            <Slider id="quality-slider" min={0.1} max={1} step={0.05} value={[settings.quality]} onValueChange={(v) => set({ quality: v[0] })} className="mt-3" />
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>Output:</span>
        <span className="font-medium text-foreground">{dims.width} × {dims.height}px</span>
        {resultBlob && <span>({formatBytes(resultBlob.size)})</span>}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Resize</Button>
        <Button variant="outline" onClick={download} disabled={!resultBlob} className="min-h-11 flex-1">Download</Button>
        <Button variant="ghost" onClick={() => copyWithFeedback(resultName)} disabled={!resultName} className="min-h-11 flex-1">Copy name</Button>
      </div>
      {resultUrl && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <img src={resultUrl} alt="Resized result" className="max-h-80 w-auto rounded-md border object-contain" />
        </div>
      )}
    </div>
  )
}

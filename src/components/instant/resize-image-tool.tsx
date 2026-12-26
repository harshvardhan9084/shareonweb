'use client'

// Resize Image — resizes an image to exact dimensions or a percentage with
// lockable aspect ratio and quality control. Everything happens in this tab
// using the Canvas API; no image data is ever sent anywhere.

import { useCallback, useEffect, useState } from 'react'
import { Download, Image as ImageIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, downloadBlob, safeFilename, formatBytes, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ResizeImageTool() {
  const [srcImage, setSrcImage] = useState<HTMLImageElement | null>(null)
  const [originalName, setOriginalName] = useState('')
  const [originalSize, setOriginalSize] = useState(0)
  const [originalDims, setOriginalDims] = useState({ w: 0, h: 0 })
  const [mode, setMode] = useState<'pixels' | 'percent'>('pixels')
  const [width, setWidth] = useState(800)
  const [height, setHeight] = useState(600)
  const [percent, setPercent] = useState(50)
  const [quality, setQuality] = useState(85)
  const [resultUrl, setResultUrl] = useState('')
  const [resultSize, setResultSize] = useState(0)
  const [resultDims, setResultDims] = useState({ w: 0, h: 0 })

  const [settings, setSettings] = useToolSettings('resize-image', {
    lockRatio: true,
    format: 'image/jpeg' as 'image/jpeg' | 'image/png',
  })

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setSrcImage(img)
        setOriginalName(file.name)
        setOriginalSize(file.size)
        setOriginalDims({ w: img.naturalWidth, h: img.naturalHeight })
        setWidth(img.naturalWidth)
        setHeight(img.naturalHeight)
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [])

  const handleWidthChange = useCallback((v: number) => {
    if (!Number.isFinite(v) || v < 1) {
      setWidth(1)
      return
    }
    setWidth(Math.round(v))
    if (settings.lockRatio && srcImage) {
      setHeight(Math.max(1, Math.round(v * (srcImage.naturalHeight / srcImage.naturalWidth))))
    }
  }, [settings.lockRatio, srcImage])

  const handleHeightChange = useCallback((v: number) => {
    if (!Number.isFinite(v) || v < 1) {
      setHeight(1)
      return
    }
    setHeight(Math.round(v))
    if (settings.lockRatio && srcImage) {
      setWidth(Math.max(1, Math.round(v * (srcImage.naturalWidth / srcImage.naturalHeight))))
    }
  }, [settings.lockRatio, srcImage])

  const run = useCallback(() => {
    if (!srcImage) {
      toast.error('Pick an image first.')
      return
    }
    let w = width
    let h = height
    if (mode === 'percent') {
      w = Math.max(1, Math.round((srcImage.naturalWidth * percent) / 100))
      h = Math.max(1, Math.round((srcImage.naturalHeight * percent) / 100))
    }
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) {
      toast.error('Dimensions must be positive numbers.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas is not supported here.')
      return
    }
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(srcImage, 0, 0, w, h)
    const mime = settings.format === 'image/png' ? 'image/png' : 'image/jpeg'
    const url = canvas.toDataURL(mime, settings.format === 'image/jpeg' ? quality / 100 : 1)
    setResultUrl(url)
    setResultDims({ w, h })
    const blob = dataURLToBlob(url)
    if (blob) setResultSize(blob.size)
  }, [srcImage, width, height, mode, percent, quality, settings.format])

  const dataURLToBlob = useCallback((dataUrl: string): Blob | null => {
    try {
      const arr = dataUrl.split(',')
      const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png'
      const bstr = atob(arr[1])
      const u8arr = new Uint8Array(bstr.length)
      for (let i = 0; i < bstr.length; i++) u8arr[i] = bstr.charCodeAt(i)
      return new Blob([u8arr], { type: mime })
    } catch {
      return null
    }
  }, [])

  const download = useCallback(() => {
    if (!resultUrl) return
    const ext = settings.format === 'image/png' ? 'png' : 'jpg'
    const base = safeFilename(originalName.replace(/\.[^.]+$/, '') || 'image')
    const blob = dataURLToBlob(resultUrl)
    if (blob) downloadBlob(blob, `${base}-${resultDims.w}x${resultDims.h}.${ext}`)
    else toast.error('Could not prepare the file for download.')
  }, [resultUrl, originalName, settings.format, resultDims, dataURLToBlob])

  useEffect(() => {
    if (srcImage && mode === 'pixels' && settings.lockRatio) {
      setHeight(Math.max(1, Math.round(width * (srcImage.naturalHeight / srcImage.naturalWidth))))
    }
  }, [mode, settings.lockRatio]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <DropZone onFile={handleFile} accept="image/*" />
      {srcImage && (
        <Card>
          <CardContent className="space-y-4 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium break-all">{originalName}</span>
              <Badge variant="secondary">{formatBytes(originalSize)}</Badge>
              <Badge variant="outline">{originalDims.w} × {originalDims.h}</Badge>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mode">Resize by</Label>
              <Select value={mode} onValueChange={(v) => setMode(v as 'pixels' | 'percent')}>
                <SelectTrigger id="mode" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pixels">Exact pixels</SelectItem>
                  <SelectItem value="percent">Percentage</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {mode === 'pixels' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="width">Width (px)</Label>
                  <Input
                    id="width"
                    type="number"
                    min="1"
                    value={width}
                    onChange={(e) => handleWidthChange(Number(e.target.value))}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="height">Height (px)</Label>
                  <Input
                    id="height"
                    type="number"
                    min="1"
                    value={height}
                    onChange={(e) => handleHeightChange(Number(e.target.value))}
                    className="min-h-11"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="percent">Scale: {percent}%</Label>
                <Slider
                  id="percent"
                  min={1}
                  max={200}
                  value={[percent]}
                  onValueChange={(v) => setPercent(v[0])}
                  className="min-h-11"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1%</span>
                  <span>200%</span>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="space-y-1">
                <Label htmlFor="lock" className="text-sm">Lock aspect ratio</Label>
                <p className="text-xs text-muted-foreground">Keep proportions when changing one dimension.</p>
              </div>
              <Switch
                id="lock"
                checked={settings.lockRatio}
                onCheckedChange={(v) => setSettings({ lockRatio: v })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="format">Output format</Label>
              <Select value={settings.format} onValueChange={(v) => setSettings({ format: v as 'image/jpeg' | 'image/png' })}>
                <SelectTrigger id="format" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="image/jpeg">JPEG</SelectItem>
                  <SelectItem value="image/png">PNG</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {settings.format === 'image/jpeg' && (
              <div className="space-y-2">
                <Label htmlFor="quality">Quality: {quality}%</Label>
                <Slider
                  id="quality"
                  min={10}
                  max={100}
                  value={[quality]}
                  onValueChange={(v) => setQuality(v[0])}
                  className="min-h-11"
                />
              </div>
            )}
            <Button onClick={run} className="min-h-11 w-full">
              Resize image
            </Button>
          </CardContent>
        </Card>
      )}
      {resultUrl && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{resultDims.w} × {resultDims.h}</Badge>
              <Badge variant="outline">{formatBytes(resultSize)}</Badge>
            </div>
            <div className="rounded-md border bg-muted/40 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resultUrl} alt="Resized preview" className="mx-auto max-h-64 rounded" />
            </div>
            <Button onClick={download} className="min-h-11 w-full">
              <Download className="mr-2 h-4 w-4" />
              Download resized image
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

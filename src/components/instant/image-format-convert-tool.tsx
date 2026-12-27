'use client'

// Image Format Converter — converts PNG, JPEG and WebP images between formats
// using the Canvas API. Everything stays on this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { useFilePick, PrivacyStrip, formatBytes, DropZone, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  format: 'image/jpeg',
  quality: 0.85,
  whiteBackground: true
}

export function ImageFormatConvertTool() {
  const [settings, set] = useToolSettings('image-format-convert', DEFAULTS)
  const [source, setSource] = useState<{ name: string; size: number; url: string } | null>(null)
  const [result, setResult] = useState<{ name: string; blob: Blob; url: string } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const loadFile = useCallback((file: File) => {
    const url = URL.createObjectURL(file)
    setSource({ name: file.name, size: file.size, url })
    setResult(null)
    const img = new Image()
    img.onload = () => {
      imageRef.current = img
    }
    img.onerror = () => {
      toast.error('Could not read that image file.')
      URL.revokeObjectURL(url)
      setSource(null)
    }
    img.src = url
  }, [])

  const { pick, input } = useFilePick('image/png,image/jpeg,image/webp', false, false, (files) => {
    if (files[0]) loadFile(files[0])
  })

  const convert = useCallback(() => {
    if (!imageRef.current || !source) {
      toast.error('Pick an image first.')
      return
    }
    const img = imageRef.current
    const canvas = canvasRef.current
    if (!canvas) return
    if (settings.format === 'image/jpeg' && !settings.whiteBackground) {
      const hasAlpha = img.src.includes('.png') || img.src.includes('.webp')
      if (hasAlpha) {
        toast.error('JPEG does not support transparency — enable a background or use a different format.')
        return
      }
    }
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (settings.format === 'image/jpeg' && settings.whiteBackground) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(img, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error('Failed to convert image.')
          return
        }
        const ext = settings.format.split('/')[1]
        const base = source.name.replace(/\.[^.]*$/, '') || 'image'
        const name = `${base}.${ext}`
        setResult({ name, blob, url: URL.createObjectURL(blob) })
        toast.success('Conversion complete.')
      },
      settings.format,
      settings.quality
    )
  }, [settings, source])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {input}
      {!source && (
        <DropZone
          onFiles={(files) => {
            if (files[0]) loadFile(files[0])
          }}
          title="Drop an image here"
          hint="PNG, JPEG or WebP — or click to browse"
          accept="image/png,image/jpeg,image/webp"
          multiple={false}
        />
      )}
      {source && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{source.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(source.size)}</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => {
              setSource(null)
              setResult(null)
              imageRef.current = null
            }}>
              Change
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="format-select">Output format</Label>
              <Select
                value={settings.format}
                onValueChange={(v) => set({ format: v })}
              >
                <SelectTrigger id="format-select" className="min-h-11 w-full">
                  <SelectValue placeholder="Choose format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="image/jpeg">JPEG</SelectItem>
                  <SelectItem value="image/png">PNG</SelectItem>
                  <SelectItem value="image/webp">WebP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="quality-slider">Quality: {Math.round(settings.quality * 100)}%</Label>
              <Slider
                id="quality-slider"
                min={0.1}
                max={1}
                step={0.01}
                value={[settings.quality]}
                onValueChange={([v]) => set({ quality: v })}
                className="min-h-11"
              />
              <p className="text-xs text-muted-foreground">
                {settings.format === 'image/png' ? 'PNG is lossless — quality is ignored.' : 'Higher quality means larger file size.'}
              </p>
            </div>
          </div>
          {settings.format === 'image/jpeg' && (
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
              <div className="space-y-1">
                <Label htmlFor="white-bg">White background</Label>
                <p className="text-xs text-muted-foreground">Fill transparency with white for JPEG output</p>
              </div>
              <Switch
                id="white-bg"
                checked={settings.whiteBackground}
                onCheckedChange={(v) => set({ whiteBackground: v })}
              />
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button onClick={convert} className="min-h-11 flex-1 sm:flex-none">
              Convert
            </Button>
            {result && (
              <DownloadAllButton
                files={[{ name: result.name, blob: result.blob }]}
                archiveName={result.name}
              />
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
          {result && (
            <div className="space-y-3 rounded-lg border p-4">
              <p className="text-sm font-medium">Converted — {result.name}</p>
              <div className="flex items-center justify-center rounded-md bg-muted p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={result.url} alt="Converted preview" className="max-h-64 max-w-full rounded object-contain" />
              </div>
              <p className="text-xs text-muted-foreground">
                {formatBytes(result.blob.size)} · {Math.round(result.blob.size / (source?.size || 1) * 100)}% of original
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

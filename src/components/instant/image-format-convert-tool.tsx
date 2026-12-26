'use client'

// Image Format Converter — converts images between PNG, JPEG and WebP formats
// using the Canvas API entirely in the browser. No uploads, no servers.

import { useCallback, useEffect, useState } from 'react'
import { Download, ImageDown, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const FORMATS = ['image/png', 'image/jpeg', 'image/webp'] as const
type Format = (typeof FORMATS)[number]

const FORMAT_LABELS: Record<Format, string> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/webp': 'WebP',
}

const MAX_DIMENSION = 8192

export function ImageFormatConvertTool() {
  const settings = useToolSettings('sow-image-format-convert-settings-v1', {
    format: 'image/webp' as Format,
    quality: 0.85,
    whiteBackground: false,
  })

  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [resultName, setResultName] = useState('')
  const { pickFile } = useFilePick('image/*')

  const convert = useCallback(
    (img: HTMLImageElement) => {
      const maxDim = Math.max(img.naturalWidth, img.naturalHeight)
      if (maxDim === 0) {
        toast.error('That image appears to be empty.')
        return
      }
      const scale = maxDim > MAX_DIMENSION ? MAX_DIMENSION / maxDim : 1
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const ctx = canvas.getContext('2d', { alpha: settings.format !== 'image/jpeg' })
      if (!ctx) {
        toast.error('Canvas not supported in this browser.')
        return
      }

      if (settings.format === 'image/jpeg' && settings.whiteBackground) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

      const mime = settings.format
      const isLossy = mime !== 'image/png'
      const quality = isLossy ? settings.quality : undefined
      const dataUrl = canvas.toDataURL(mime, quality)
      if (!dataUrl || dataUrl === 'data:,') {
        toast.error('Conversion failed. Try a different input image.')
        return
      }

      setResultUrl(dataUrl)
      const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp'
      setResultName(safeFilename(sourceName.replace(/\.[^.]+$/, '') || 'image') + '.' + ext)
    },
    [settings.format, settings.quality, settings.whiteBackground, sourceName]
  )

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast.error('Please choose an image file.')
        return
      }
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        setSource(img)
        setSourceName(file.name)
        convert(img)
        URL.revokeObjectURL(url)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('Could not read that image file.')
      }
      img.src = url
    },
    [convert]
  )

  const handlePaste = useCallback(
    (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'))
      if (!item) return
      const file = item.getAsFile()
      if (file) handleFile(file)
    },
    [handleFile]
  )

  useEffect(() => {
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [handlePaste])

  const handlePick = useCallback(async () => {
    const file = await pickFile()
    if (file) handleFile(file)
  }, [pickFile, handleFile])

  const clearAll = useCallback(() => {
    setSource(null)
    setSourceName('')
    setResultUrl('')
    setResultName('')
  }, [])

  const handleDownload = useCallback(() => {
    if (!resultUrl) return
    fetch(resultUrl)
      .then((r) => r.blob())
      .then((blob) => downloadBlob(blob, resultName))
      .catch(() => toast.error('Download failed.'))
  }, [resultUrl, resultName])

  const handleFormatChange = useCallback(
    (value: string) => {
      settings.set('format', value as Format)
      if (source) convert(source)
    },
    [settings, source, convert]
  )

  const handleQualityChange = useCallback(
    (value: number[]) => {
      settings.set('quality', value[0])
      if (source && settings.format !== 'image/png') convert(source)
    },
    [settings, source, convert]
  )

  const handleWhiteToggle = useCallback(
    (checked: boolean) => {
      settings.set('whiteBackground', checked)
      if (source && settings.format === 'image/jpeg') convert(source)
    },
    [settings, source, convert]
  )

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves this device." />

      <DropZone
        onFile={handleFile}
        accept="image/*"
        title="Drop an image here"
        description="PNG, JPEG, WebP, GIF, BMP, and more"
      />

      <div className="flex flex-wrap gap-2">
        <Button onClick={handlePick} className="min-h-11">
          <ImageDown className="mr-2 h-4 w-4" /> Choose image
        </Button>
        {source && (
          <Button variant="outline" onClick={clearAll} className="min-h-11">
            <Trash2 className="mr-2 h-4 w-4" /> Clear
          </Button>
        )}
      </div>

      {source && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="secondary">{source.naturalWidth}×{source.naturalHeight}</Badge>
            <Badge variant="secondary" className="max-w-40 truncate">{sourceName}</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="format">Output format</Label>
              <Select value={settings.format} onValueChange={handleFormatChange}>
                <SelectTrigger id="format" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMATS.map((f) => (
                    <SelectItem key={f} value={f}>{FORMAT_LABELS[f]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {settings.format !== 'image/png' && (
              <div className="space-y-2">
                <Label htmlFor="quality">Quality: {Math.round(settings.quality * 100)}%</Label>
                <div className="flex items-center gap-3">
                  <Slider
                    id="quality"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={[settings.quality]}
                    onValueChange={handleQualityChange}
                    className="flex-1"
                  />
                  <span className="w-10 text-right text-sm tabular-nums">{Math.round(settings.quality * 100)}%</span>
                </div>
              </div>
            )}
          </div>

          {settings.format === 'image/jpeg' && (
            <div className="flex items-center justify-between gap-4 rounded-md border p-3">
              <div className="space-y-1">
                <Label htmlFor="white-bg" className="text-sm font-medium">White background</Label>
                <p className="text-xs text-muted-foreground">Fill transparency with white for JPEG output.</p>
              </div>
              <Switch id="white-bg" checked={settings.whiteBackground} onCheckedChange={handleWhiteToggle} />
            </div>
          )}
        </div>
      )}

      {resultUrl && (
        <div className="space-y-3 rounded-md border p-4">
          <p className="text-sm font-medium">Preview</p>
          <div className="flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={resultUrl} alt="Converted result" className="max-h-64 rounded-md border object-contain" />
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" /> Download {resultName}
          </Button>
        </div>
      )}
    </div>
  )
}

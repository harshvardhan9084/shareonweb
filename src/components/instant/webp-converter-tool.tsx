'use client'

// WebP Converter — convert images to/from WebP with quality control.
// All processing happens on-device via the Canvas API; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  format: 'image/webp',
  quality: 80,
}

const FORMAT_OPTIONS = [
  { value: 'image/webp', label: 'WebP' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/jpeg', label: 'JPEG' },
]

function getExtension(format: string) {
  if (format === 'image/png') return 'png'
  if (format === 'image/jpeg') return 'jpg'
  return 'webp'
}

export function WebpConverterTool() {
  const [settings, set] = useToolSettings('webp-converter', DEFAULTS)
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourceUrl, setSourceUrl] = useState<string>('')
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const [outputSize, setOutputSize] = useState(0)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    setSourceFile(file)
    const url = URL.createObjectURL(file)
    setSourceUrl(url)
    setPreviewUrl(url)
    setOutputBlob(null)
    setOutputSize(0)
  }, [])

  const convert = useCallback(async () => {
    if (!sourceFile || !sourceUrl) {
      toast.error('Pick an image first.')
      return
    }
    try {
      const img = new Image()
      await new Promise((resolve, reject) => {
        img.onload = resolve
        img.onerror = reject
        img.src = sourceUrl
      })
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        toast.error('Canvas is not supported in this browser.')
        return
      }
      ctx.drawImage(img, 0, 0)
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, settings.format, settings.quality / 100)
      })
      if (!blob) {
        toast.error('Conversion failed. Try a different format.')
        return
      }
      setOutputBlob(blob)
      setOutputSize(blob.size)
      if (previewUrl && previewUrl !== sourceUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(URL.createObjectURL(blob))
    } catch {
      toast.error('Could not read that image.')
    }
  }, [sourceFile, sourceUrl, previewUrl, settings.format, settings.quality])

  const download = useCallback(() => {
    if (!outputBlob || !sourceFile) return
    const base = sourceFile.name.replace(/\.[^.]+$/, '') || 'image'
    downloadBlob(outputBlob, `${base}.${getExtension(settings.format)}`)
  }, [outputBlob, sourceFile, settings.format])

  const clear = useCallback(() => {
    setSourceFile(null)
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    if (previewUrl && previewUrl !== sourceUrl) URL.revokeObjectURL(previewUrl)
    setSourceUrl('')
    setPreviewUrl('')
    setOutputBlob(null)
    setOutputSize(0)
  }, [sourceUrl, previewUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs on this device. Your images never leave your browser." />

      {!sourceFile ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here"
          hint="PNG, JPEG, or WebP — up to 20 MB"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-sm text-muted-foreground">
              {sourceFile.name} · {formatBytes(sourceFile.size)}
            </p>
            <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={clear}>
              Change
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Original</Label>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sourceUrl}
                alt="Original image"
                className="max-h-56 w-full rounded-md border border-border object-contain"
              />
            </div>
            <div className="space-y-2">
              <Label>Converted</Label>
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Converted image"
                  className="max-h-56 w-full rounded-md border border-border object-contain"
                />
              ) : (
                <div className="flex h-56 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
                  Preview appears here
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="format-select">Output format</Label>
              <Select
                value={settings.format}
                onValueChange={(v) => set({ format: v })}
              >
                <SelectTrigger id="format-select" className="min-h-11 w-full">
                  <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent>
                  {FORMAT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="quality-slider">
                Quality: {settings.quality}%
              </Label>
              <Slider
                id="quality-slider"
                min={10}
                max={100}
                step={1}
                value={[settings.quality]}
                onValueChange={(v) => set({ quality: v[0] })}
                className="py-3"
              />
            </div>
          </div>

          <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
            Convert
          </Button>

          {outputBlob && (
            <div className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {formatBytes(outputSize)} — ready to download
              </p>
              <Button onClick={download} className="min-h-11 sm:w-auto">
                Download
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

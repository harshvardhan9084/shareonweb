'use client'

// Image Compressor — Compresses images client-side using Canvas API.
// Supports quality slider and target-size mode for automatic quality selection.
// All processing stays on device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, ImageDown, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface CompressedImage {
  blob: Blob
  url: string
  width: number
  height: number
  size: number
  originalSize: number
  quality: number
}

export function ImageCompressTool() {
  const [settings, setSettings] = useToolSettings('image-compress', {
    quality: 80,
    targetSize: 200,
    useTarget: false,
  })

  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [originalSize, setOriginalSize] = useState(0)
  const [result, setResult] = useState<CompressedImage | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    setFile(f)
    setOriginalSize(f.size)
    setResult(null)
    setPreviewUrl(URL.createObjectURL(f))
  }, [])

  const compress = useCallback(async () => {
    if (!file) {
      toast.error('Select an image first.')
      return
    }
    setIsProcessing(true)
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')
      ctx.drawImage(bitmap, 0, 0)

      let quality = settings.quality / 100
      if (settings.useTarget) {
        const targetBytes = settings.targetSize * 1024
        let low = 0.1
        let high = 1
        for (let i = 0; i < 8; i++) {
          const mid = (low + high) / 2
          const blob = await new Promise<Blob>((resolve) => {
            canvas.toBlob((b) => resolve(b!), 'image/jpeg', mid)
          })
          if (blob.size > targetBytes) {
            high = mid
          } else {
            low = mid
          }
        }
        quality = (low + high) / 2
      }

      const blob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b!), 'image/jpeg', quality)
      })

      if (blob.size >= file.size) {
        toast.info('Compressed image is not smaller than original.')
      }

      setResult({
        blob,
        url: URL.createObjectURL(blob),
        width: bitmap.width,
        height: bitmap.height,
        size: blob.size,
        originalSize: file.size,
        quality: Math.round(quality * 100),
      })
    } catch {
      toast.error('Could not compress this image.')
    } finally {
      setIsProcessing(false)
    }
  }, [file, settings.quality, settings.targetSize, settings.useTarget])

  const download = useCallback(() => {
    if (!result || !file) return
    const base = file.name.replace(/\.[^.]+$/, '')
    const name = safeFilename(`${base}-compressed.jpg`)
    downloadBlob(result.blob, name)
  }, [result, file])

  const clear = useCallback(() => {
    setFile(null)
    setPreviewUrl('')
    setOriginalSize(0)
    setResult(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      if (result?.url) URL.revokeObjectURL(result.url)
    }
  }, [previewUrl, result])

  const savings = result ? Math.max(0, Math.round((1 - result.size / result.originalSize) * 100)) : 0

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This tool compresses entirely in your browser. Nothing is uploaded." />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />

      {!file ? (
        <DropZone onFile={handleFile} className="min-h-44" />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <img src={previewUrl} alt="Original preview" className="h-24 w-24 rounded-lg border object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-sm text-muted-foreground">{formatBytes(originalSize)}</p>
            </div>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={clear} aria-label="Remove image">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="target-mode" className="text-sm font-medium">Target size mode</Label>
            <Switch
              id="target-mode"
              checked={settings.useTarget}
              onCheckedChange={(v) => setSettings({ useTarget: v })}
            />
          </div>

          {settings.useTarget ? (
            <div className="space-y-2">
              <Label htmlFor="target-size">Target file size (KB)</Label>
              <Input
                id="target-size"
                type="number"
                min={10}
                max={10000}
                value={settings.targetSize}
                onChange={(e) => setSettings({ targetSize: Number(e.target.value) || 200 })}
                className="min-h-11"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="quality">Quality</Label>
                <span className="text-sm text-muted-foreground">{settings.quality}%</span>
              </div>
              <Slider
                id="quality"
                min={10}
                max={100}
                step={1}
                value={[settings.quality]}
                onValueChange={(v) => setSettings({ quality: v[0] })}
              />
            </div>
          )}

          <Button onClick={compress} disabled={isProcessing} className="min-h-11 w-full sm:w-auto">
            <ImageDown className="mr-2 h-4 w-4" />
            {isProcessing ? 'Compressing…' : 'Compress'}
          </Button>

          {result && (
            <div className="space-y-3 rounded-lg border bg-background p-4">
              <div className="flex items-center gap-4">
                <img src={result.url} alt="Compressed preview" className="h-20 w-20 rounded-lg border object-cover" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    {formatBytes(result.size)} <span className="text-muted-foreground">({result.width}×{result.height})</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Quality {result.quality}% · Saved {savings}%
                  </p>
                </div>
              </div>
              <Button onClick={download} className="min-h-11 w-full sm:w-auto">
                <Download className="mr-2 h-4 w-4" />
                Download JPEG
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

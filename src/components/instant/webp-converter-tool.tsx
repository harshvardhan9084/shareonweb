'use client'

// WebP Converter — converts images to/from WebP using the browser's native
// encoding APIs. Everything runs on-device; nothing is uploaded.

import { useCallback, useState } from 'react'
import { Download, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function WebpConverterTool() {
  const [settings, setSettings] = useToolSettings('webp-converter', {
    format: 'webp',
    quality: 80,
  })

  const [source, setSource] = useState<{ name: string; data: ArrayBuffer; type: string } | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [result, setResult] = useState<{ blob: Blob; size: number } | null>(null)
  const [busy, setBusy] = useState(false)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const data = reader.result as ArrayBuffer
      setSource({ name: file.name, data, type: file.type })
      setPreview(URL.createObjectURL(file))
      setResult(null)
    }
    reader.onerror = () => {
      toast.error('Could not read that file.')
    }
    reader.readAsArrayBuffer(file)
  }, [])

  const convert = useCallback(async () => {
    if (!source) {
      toast.error('Drop an image first.')
      return
    }
    setBusy(true)
    try {
      const blob = new Blob([source.data], { type: source.type })
      const bitmap = await createImageBitmap(blob)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas unavailable')
      ctx.drawImage(bitmap, 0, 0)

      let outBlob: Blob
      if (settings.format === 'webp') {
        outBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b) => b ? resolve(b) : reject(new Error('Encoding failed')), 'image/webp', settings.quality / 100)
        })
      } else if (settings.format === 'png') {
        outBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b) => b ? resolve(b) : reject(new Error('Encoding failed')), 'image/png')
        })
      } else {
        outBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((b) => b ? resolve(b) : reject(new Error('Encoding failed')), 'image/jpeg', 0.9)
        })
      }

      bitmap.close()
      setResult({ blob: outBlob, size: outBlob.size })
      toast.success('Converted successfully.')
    } catch {
      toast.error('Could not convert this image.')
    } finally {
      setBusy(false)
    }
  }, [source, settings.format, settings.quality])

  const download = useCallback(() => {
    if (!result || !source) return
    const ext = settings.format === 'jpeg' ? 'jpg' : settings.format
    const base = safeFilename(source.name.replace(/\.[^.]+$/, ''))
    downloadBlob(result.blob, `${base}.${ext}`)
  }, [result, source, settings.format])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your images never leave your device." />

      {!source ? (
        <DropZone
          onFile={handleFile}
          accept="image/*"
          label="Drop an image here or tap to browse"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-lg border p-3">
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Preview" className="h-16 w-16 rounded object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{source.name}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(source.data.byteLength)}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => {
                setSource(null)
                setPreview(null)
                setResult(null)
              }}
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="target-format">Output format</Label>
            <Select
              value={settings.format}
              onValueChange={(v) => setSettings('format', v)}
            >
              <SelectTrigger id="target-format" className="min-h-11 w-full">
                <SelectValue placeholder="Choose format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="webp">WebP</SelectItem>
                <SelectItem value="png">PNG</SelectItem>
                <SelectItem value="jpeg">JPEG</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.format === 'webp' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="quality">Quality</Label>
                <span className="text-sm text-muted-foreground">{settings.quality}%</span>
              </div>
              <Slider
                id="quality"
                min={1}
                max={100}
                step={1}
                value={[settings.quality]}
                onValueChange={(v) => setSettings('quality', v[0])}
                className="py-2"
              />
            </div>
          )}

          <Button onClick={convert} disabled={busy} className="min-h-11 w-full sm:w-auto">
            {busy ? 'Converting…' : 'Convert'}
          </Button>

          {result && (
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="flex-1">
                <p className="text-sm font-medium">Ready</p>
                <p className="text-xs text-muted-foreground">{formatBytes(result.size)}</p>
              </div>
              <Button onClick={download} className="min-h-11">
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

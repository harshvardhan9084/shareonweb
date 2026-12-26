'use client'

// JPEG Quality Tuner — re-encodes a JPEG on-device via canvas at a chosen
// quality level and shows the live file-size tradeoff, so you can pick the
// sweet spot before downloading. No network, no uploads.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  formatBytes,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JpegQualityTuneTool() {
  const [original, setOriginal] = useState<{ url: string; size: number; name: string; width: number; height: number } | null>(null)
  const [compressed, setCompressed] = useState<{ url: string; size: number; width: number; height: number; quality: number } | null>(null)
  const [quality, setQuality] = useState(82)
  const [comparing, setComparing] = useState(false)
  const [copied, setCopied] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const settings = useToolSettings('sow-jpeg-quality-tune-settings-v1', { quality: 82 })

  useEffect(() => {
    setQuality(settings.quality)
  }, [settings.quality])

  const process = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = () => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          if (!ctx) { toast.error('Canvas not supported.'); return }
          ctx.drawImage(img, 0, 0)
          const url = canvas.toDataURL('image/jpeg', quality / 100)
          const bytes = atob(url.split(',')[1])
          const size = bytes.length
          setOriginal({ url, size, name: file.name, width: img.width, height: img.height })
          setCompressed({ url, size, width: img.width, height: img.height, quality })
          setComparing(false)
        }
        img.onerror = () => toast.error('Could not read that image.')
        img.src = String(reader.result)
      }
      reader.readAsDataURL(file)
    },
    [quality]
  )

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.match(/^image\/(jpeg|webp)$/)) {
        toast.error('Please choose a JPEG or WebP image.')
        return
      }
      process(file)
    },
    [process]
  )

  const pickFile = useFilePick(handleFile)

  const handleQualityChange = useCallback(
    (value: number[]) => {
      const q = value[0]
      setQuality(q)
      settings.setQuality(q)
      if (original) {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          if (!ctx) return
          ctx.drawImage(img, 0, 0)
          const url = canvas.toDataURL('image/jpeg', q / 100)
          const bytes = atob(url.split(',')[1])
          setCompressed({ url, size: bytes.length, width: img.width, height: img.height, quality: q })
        }
        img.src = original.url
      }
    },
    [original, settings]
  )

  const download = useCallback(() => {
    if (!compressed) return
    const base = safeFilename(original?.name || 'image')
    const name = base.replace(/\.(jpe?g|webp)$/i, '') + `-q${compressed.quality}.jpg`
    const blob = fetch(compressed.url).then(r => r.blob())
    blob.then(b => downloadBlob(b, name))
  }, [compressed, original])

  const copySize = useCallback(() => {
    if (!compressed) return
    copyWithFeedback(formatBytes(compressed.size))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [compressed])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All processing happens in this tab. Your image never leaves your device." />

      {!original && (
        <DropZone
          onFile={handleFile}
          accept="image/jpeg,image/webp"
          label="Drop a JPEG or WebP here, or click to browse"
        />
      )}

      {original && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-xs">
                {original.width}×{original.height}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                Original {formatBytes(original.size)}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={pickFile}>
                New image
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setOriginal(null); setCompressed(null) }}>
                Clear
              </Button>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="quality-slider" className="text-sm font-medium">Quality</Label>
              <Badge className="text-sm min-w-14 justify-center">{quality}%</Badge>
            </div>
            <Slider
              id="quality-slider"
              min={1}
              max={100}
              step={1}
              value={[quality]}
              onValueChange={handleQualityChange}
              className="py-2"
            />
          </div>

          {compressed && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Original</Label>
                  <div className="relative aspect-video overflow-hidden rounded-lg border bg-muted">
                    <img src={original.url} alt="Original" className="h-full w-full object-contain" />
                  </div>
                  <p className="text-sm font-medium">{formatBytes(original.size)}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Compressed</Label>
                  <button
                    type="button"
                    className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted"
                    onMouseEnter={() => setComparing(true)}
                    onMouseLeave={() => setComparing(false)}
                    aria-label="Hold to compare with original"
                  >
                    <img src={compressed.url} alt="Compressed" className="h-full w-full object-contain" />
                    {comparing && (
                      <img src={original.url} alt="Original overlay" className="absolute inset-0 h-full w-full object-contain" />
                    )}
                    <span className="absolute bottom-2 left-2 rounded bg-background/90 px-2 py-1 text-[10px] font-medium">
                      {comparing ? 'Original' : 'Hold to see original'}
                    </span>
                  </button>
                  <p className="text-sm font-medium">{formatBytes(compressed.size)}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 p-3">
                <div className="flex-1 min-w-40">
                  <p className="text-xs text-muted-foreground">Savings</p>
                  <p className="text-lg font-semibold">
                    {Math.max(0, Math.round((1 - compressed.size / original.size) * 100))}%
                  </p>
                </div>
                <div className="flex-1 min-w-40">
                  <p className="text-xs text-muted-foreground">Ratio</p>
                  <p className="text-lg font-semibold">
                    {(original.size / compressed.size).toFixed(1)}×
                  </p>
                </div>
                <Button variant="outline" size="sm" className="min-h-11" onClick={copySize}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span className="ml-2">{copied ? 'Copied' : 'Copy size'}</span>
                </Button>
                <Button size="sm" className="min-h-11" onClick={download}>
                  <Download className="h-4 w-4" />
                  <span className="ml-2">Download JPEG</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}

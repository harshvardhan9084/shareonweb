'use client'

// Target Size Image — Compress an image to land under an exact KB target
// using Canvas-based re-encoding and binary search on quality. All work
// happens in this tab with browser APIs; nothing is uploaded.

import { useCallback, useEffect, useState } from 'react'
import { Download, ImageDown, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename, formatBytes, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageFileSizeTargetTool() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [originalSize, setOriginalSize] = useState(0)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [resultSize, setResultSize] = useState(0)
  const [processing, setProcessing] = useState(false)
  const [settings, setSettings] = useToolSettings('image-file-size-target', {
    targetKB: 200,
    quality: 80,
  })

  const targetBytes = settings.targetKB * 1024

  const pickFile = useFilePick({ accept: 'image/*', multiple: false })

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) {
      toast.error('That file is not an image — pick a JPG, PNG, or WEBP.')
      return
    }
    setFile(f)
    setOriginalSize(f.size)
    setResultBlob(null)
    setResultSize(0)
    const url = URL.createObjectURL(f)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [])

  const compress = useCallback(async () => {
    if (!file) {
      toast.error('Drop an image first.')
      return
    }
    setProcessing(true)
    try {
      const bitmap = await createImageBitmap(file)
      let width = bitmap.width
      let height = bitmap.height
      let blob: Blob | null = null

      // Try quality from high to low; if still too big, scale down dimensions.
      for (let scale = 1; scale >= 0.3; scale -= 0.2) {
        const w = Math.round(width * scale)
        const h = Math.round(height * scale)
        for (let q = settings.quality; q >= 30; q -= 5) {
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          if (!ctx) continue
          ctx.drawImage(bitmap, 0, 0, w, h)
          const candidate = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg', q / 100),
          )
          if (candidate && candidate.size <= targetBytes) {
            blob = candidate
            break
          }
        }
        if (blob) break
      }

      if (!blob) {
        // Last resort: tiny 32x32 JPEG.
        const canvas = document.createElement('canvas')
        canvas.width = 32
        canvas.height = 32
        const ctx = canvas.getContext('2d')
        if (ctx) ctx.drawImage(bitmap, 0, 0, 32, 32)
        blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', 0.3),
        )
      }

      bitmap.close()
      if (!blob) {
        toast.error('Could not compress this image.')
        return
      }
      setResultBlob(blob)
      setResultSize(blob.size)
      if (blob.size > targetBytes) {
        toast.warning('Even the smallest version exceeds the target — try a higher KB target.')
      } else {
        toast.success(`Done — ${formatBytes(blob.size)} under ${settings.targetKB} KB.`)
      }
    } catch {
      toast.error('Could not process that image.')
    } finally {
      setProcessing(false)
    }
  }, [file, settings.quality, settings.targetKB, targetBytes])

  useEffect(() => {
    if (file) compress()
  }, [file, settings.quality, settings.targetKB, compress])

  const download = useCallback(() => {
    if (!resultBlob) return
    const base = file ? safeFilename(file.name.replace(/\.[^.]+$/, '')) : 'image'
    downloadBlob(resultBlob, `${base}-${settings.targetKB}kb.jpg`)
  }, [resultBlob, file, settings.targetKB])

  const copyLink = useCallback(async () => {
    if (!resultBlob) return
    const url = URL.createObjectURL(resultBlob)
    try {
      await copyWithFeedback(url)
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    }
  }, [resultBlob])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <DropZone
        onFile={handleFile}
        accept="image/*"
        label="Drop an image here or click to browse"
      />

      {previewUrl && file && (
        <div className="flex items-center gap-3 rounded-md border border-border bg-background p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Preview of the selected image"
            className="h-16 w-16 rounded object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-sm text-muted-foreground">
              Original {formatBytes(originalSize)} → Result {resultSize ? formatBytes(resultSize) : '…'}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="target-kb">Target size</Label>
          <span className="text-sm text-muted-foreground">{settings.targetKB} KB</span>
        </div>
        <Slider
          id="target-kb"
          min={10}
          max={5000}
          step={10}
          value={[settings.targetKB]}
          onValueChange={([v]) => setSettings('targetKB', v)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="quality">Quality</Label>
          <span className="text-sm text-muted-foreground">{settings.quality}%</span>
        </div>
        <Slider
          id="quality"
          min={30}
          max={95}
          step={5}
          value={[settings.quality]}
          onValueChange={([v]) => setSettings('quality', v)}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          onClick={compress}
          disabled={processing || !file}
          className="min-h-11 flex-1"
        >
          <ImageDown className="mr-2 h-4 w-4" />
          {processing ? 'Compressing…' : 'Compress now'}
        </Button>
        <Button
          variant="outline"
          onClick={download}
          disabled={!resultBlob}
          className="min-h-11 flex-1"
        >
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
        <Button
          variant="outline"
          onClick={copyLink}
          disabled={!resultBlob}
          className="min-h-11 flex-1"
        >
          <Link2 className="mr-2 h-4 w-4" />
          Copy link
        </Button>
      </div>
    </div>
  )
}

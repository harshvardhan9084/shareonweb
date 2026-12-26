'use client'

// Batch Image Resize — resizes a user-selected folder of images to a single
// size and bundles them into a ZIP download. All processing happens locally
// using the Canvas API and JSZip; no images are ever uploaded.

import { useCallback, useRef, useState } from 'react'
import { Download, FolderOpen, ImageDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import JSZip from 'jszip'

export function ImageResizeBatchTool() {
  const settings = useToolSettings('sow-image-resize-batch-settings-v1', {
    width: 1920,
    height: 1080,
    format: 'image/jpeg',
  })

  const [files, setFiles] = useState<File[]>([])
  const [width, setWidth] = useState(settings.width)
  const [height, setHeight] = useState(settings.height)
  const [format, setFormat] = useState(settings.format)
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState(false)
  const [doneCount, setDoneCount] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback((list: FileList | null) => {
    if (!list) return
    const images = Array.from(list).filter((f) => f.type.startsWith('image/'))
    if (images.length === 0) {
      toast.error('No images found in that folder.')
      return
    }
    setFiles(images)
    setDoneCount(0)
    setProgress(0)
    toast.success(`Found ${images.length} image${images.length === 1 ? '' : 's'}.`)
  }, [])

  const resizeImage = useCallback((file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          reject(new Error('Canvas not supported'))
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        URL.revokeObjectURL(url)
        canvas.toBlob((blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Encoding failed'))
        }, format, 0.92)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Could not load image'))
      }
      img.src = url
    })
  }, [width, height, format])

  const run = useCallback(async () => {
    if (files.length === 0) {
      toast.error('Pick a folder of images first.')
      return
    }
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1 || width > 10000 || height > 10000) {
      toast.error('Width and height must be between 1 and 10,000 pixels.')
      return
    }

    setBusy(true)
    setProgress(0)
    setDoneCount(0)
    const zip = new JSZip()
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg'

    for (let i = 0; i < files.length; i++) {
      try {
        const blob = await resizeImage(files[i])
        const base = safeFilename(files[i].name.replace(/\.[^.]+$/, ''))
        zip.file(`${base}.${ext}`, blob)
      } catch {
        toast.error(`Skipped ${files[i].name}: could not process it.`)
      }
      setProgress(Math.round(((i + 1) / files.length) * 100))
      setDoneCount(i + 1)
    }

    const content = await zip.generateAsync({ type: 'blob' })
    const stamp = new Date().toISOString().slice(0, 10)
    downloadBlob(content, `resized-${stamp}.zip`)
    setBusy(false)
    toast.success(`Resized ${doneCount} image${doneCount === 1 ? '' : 's'} and downloaded the ZIP.`)
  }, [files, width, height, format, resizeImage, doneCount])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your images never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="folder-pick">Image folder</Label>
        <input
          id="folder-pick"
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full sm:w-auto"
          onClick={() => inputRef.current?.click()}
        >
          <FolderOpen className="mr-2 size-4" />
          {files.length > 0 ? `${files.length} image${files.length === 1 ? '' : 's'} selected` : 'Choose a folder'}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="target-width">Width (px)</Label>
          <Input
            id="target-width"
            type="number"
            min={1}
            max={10000}
            value={width}
            onChange={(e) => setWidth(parseInt(e.target.value) || 0)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-height">Height (px)</Label>
          <Input
            id="target-height"
            type="number"
            min={1}
            max={10000}
            value={height}
            onChange={(e) => setHeight(parseInt(e.target.value) || 0)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="output-format">Output format</Label>
        <Select value={format} onValueChange={(v) => setFormat(v)}>
          <SelectTrigger id="output-format" className="min-h-11 w-full">
            <SelectValue placeholder="Choose format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="image/jpeg">JPEG</SelectItem>
            <SelectItem value="image/png">PNG</SelectItem>
            <SelectItem value="image/webp">WebP</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button
        onClick={run}
        disabled={busy || files.length === 0}
        className="min-h-11 w-full sm:w-auto"
      >
        <ImageDown className="mr-2 size-4" />
        {busy ? 'Resizing…' : 'Resize & Download ZIP'}
      </Button>

      {busy && (
        <div className="space-y-2">
          <Progress value={progress} className="w-full" />
          <p className="text-sm text-muted-foreground">
            {doneCount} of {files.length} processed
          </p>
        </div>
      )}

      {files.length > 0 && !busy && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Download className="size-4" />
          <span>Ready to resize {files.length} image{files.length === 1 ? '' : 's'} to {width}×{height}px.</span>
        </div>
      )}
    </div>
  )
}

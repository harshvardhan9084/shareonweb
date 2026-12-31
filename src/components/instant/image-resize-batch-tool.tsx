'use client'

// Batch Image Resize — resize every image in a folder to one width and
// download them all as a ZIP. All processing happens in this tab via the
// Canvas API and JSZip; no image ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { DropZone, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import JSZip from 'jszip'

const DEFAULTS = { width: '1280' }

const PRESETS: Record<string, number> = {
  '640': 640,
  '1024': 1024,
  '1280': 1280,
  '1920': 1920,
}

export function ImageResizeBatchTool() {
  const [files, setFiles] = useState<File[]>([])
  const [processed, setProcessed] = useState<{ name: string; blob: Blob }[]>([])
  const [busy, setBusy] = useState(false)
  const [customWidth, setCustomWidth] = useState('')
  const [settings, set] = useToolSettings('image-resize-batch', DEFAULTS)

  const resizeOne = useCallback((file: File, targetWidth: number): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        const ratio = targetWidth / img.width
        const targetHeight = Math.max(1, Math.round(img.height * ratio))
        const canvas = document.createElement('canvas')
        canvas.width = targetWidth
        canvas.height = targetHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          URL.revokeObjectURL(url)
          reject(new Error('Canvas not supported'))
          return
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
        URL.revokeObjectURL(url)
        canvas.toBlob((blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Encoding failed'))
        }, 'image/jpeg', 0.92)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Could not load image'))
      }
      img.src = url
    })
  }, [])

  const run = useCallback(async () => {
    if (files.length === 0) {
      toast.error('Pick a folder of images first.')
      return
    }
    setBusy(true)
    let targetWidth: number
    if (settings.width === 'custom') {
      targetWidth = parseInt(customWidth, 10)
      if (!targetWidth || targetWidth < 16 || targetWidth > 8000) {
        setBusy(false)
        toast.error('Width must be between 16 and 8000 pixels.')
        return
      }
    } else {
      targetWidth = PRESETS[settings.width] ?? 1280
    }
    const results: { name: string; blob: Blob }[] = []
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (!['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(ext ?? '')) continue
      try {
        const blob = await resizeOne(file, targetWidth)
        const base = file.name.replace(/\.[^.]+$/, '')
        results.push({ name: `${base}.jpg`, blob })
      } catch {
        // skip unreadable images
      }
    }
    setProcessed(results)
    setBusy(false)
    if (results.length === 0) {
      toast.error('No supported images found in that folder.')
    } else {
      toast.success(`Resized ${results.length} image${results.length > 1 ? 's' : ''}.`)
    }
  }, [files, settings.width, customWidth, resizeOne])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your images never leave this device." />
      <DropZone
        onFiles={(list) => {
          setFiles(list)
          setProcessed([])
        }}
        title="Drop an image folder here"
        hint="or click to choose a folder — every image inside will be resized"
        accept="image/*"
        multiple={true}
        directory={true}
      />
      <div className="space-y-2">
        <Label htmlFor="width-select">Target width</Label>
        <Select value={settings.width} onValueChange={(v) => set({ width: v })}>
          <SelectTrigger id="width-select" className="min-h-11 w-full sm:w-64">
            <span>{settings.width === 'custom' ? 'Custom width' : `${settings.width} px`}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="640">640 px — small</SelectItem>
            <SelectItem value="1024">1024 px — medium</SelectItem>
            <SelectItem value="1280">1280 px — large</SelectItem>
            <SelectItem value="1920">1920 px — full HD</SelectItem>
            <SelectItem value="custom">Custom width…</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {settings.width === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="custom-width">Width in pixels</Label>
          <Input
            id="custom-width"
            type="number"
            min={16}
            max={8000}
            value={customWidth}
            onChange={(e) => setCustomWidth(e.target.value)}
            placeholder="e.g. 800"
            className="min-h-11 w-full sm:w-64"
          />
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} disabled={busy} className="min-h-11 flex-1">
          {busy ? 'Resizing…' : 'Resize folder'}
        </Button>
        <DownloadAllButton files={processed} archiveName="resized-images.zip" />
      </div>
      {processed.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {processed.length} image{processed.length > 1 ? 's' : ''} ready.
        </p>
      )}
    </div>
  )
}

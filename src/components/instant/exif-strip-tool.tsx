'use client'

// EXIF Stripper — removes all metadata (EXIF, GPS, etc.) from images
// using the browser's built-in canvas API. No server involvement.

import { useCallback, useState } from 'react'
import { Download, ImageIcon, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ExifStripTool() {
  const [file, setFile] = useState<File | null>(null)
  const [originalSize, setOriginalSize] = useState<number | null>(null)
  const [cleanedSize, setCleanedSize] = useState<number | null>(null)
  const [processing, setProcessing] = useState(false)
  const [settings, setSettings] = useToolSettings('exif-strip', { quality: 0.92 })

  const stripMetadata = useCallback(async (input: File) => {
    setProcessing(true)
    setCleanedSize(null)
    setOriginalSize(input.size)
    try {
      const bitmap = await createImageBitmap(input)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas not supported')
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close()

      const isPng = input.type === 'image/png'
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Encoding failed'))),
          isPng ? 'image/png' : 'image/jpeg',
          isPng ? undefined : settings.quality
        )
      })

      const cleaned = new File([blob], safeFilename(input.name), {
        type: isPng ? 'image/png' : 'image/jpeg',
      })
      setFile(cleaned)
      setCleanedSize(cleaned.size)
      toast.success('Metadata removed')
    } catch {
      toast.error('Could not process that image.')
    } finally {
      setProcessing(false)
    }
  }, [settings.quality])

  const handleFiles = useCallback(
    (files: File[]) => {
      const f = files[0]
      if (!f) {
        toast.error('No file selected.')
        return
      }
      if (!f.type.startsWith('image/')) {
        toast.error('Please choose an image file.')
        return
      }
      void stripMetadata(f)
    },
    [stripMetadata]
  )

  const handleDownload = useCallback(() => {
    if (!file) return
    void downloadBlob(file, safeFilename(`cleaned-${file.name}`))
  }, [file])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="exif-drop">Image</Label>
        <DropZone
          id="exif-drop"
          onFiles={handleFiles}
          accept="image/*"
          multiple={false}
          className="min-h-11"
        />
      </div>

      {processing && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Stripping metadata…
        </div>
      )}

      {file && !processing && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 rounded-md border bg-background p-3">
            <ImageIcon className="h-5 w-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">
                {originalSize !== null && cleanedSize !== null
                  ? `Original: ${formatBytes(originalSize)} · Cleaned: ${formatBytes(cleanedSize)}`
                  : cleanedSize !== null
                    ? `Cleaned: ${formatBytes(cleanedSize)}`
                    : ''}
              </p>
            </div>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={handleDownload}
            >
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
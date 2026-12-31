'use client'

// EXIF Stripper — removes all metadata from images using the Canvas API.
// The image is drawn to a canvas and re-exported, which strips EXIF data.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { downloadBlob, safeFilename } from '@/lib/download'
import { DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'

interface CleanImage {
  name: string
  blob: Blob
  size: number
}

export function ExifStripTool() {
  const [cleanImage, setCleanImage] = useState<CleanImage | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const stripMetadata = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }

    setIsProcessing(true)
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        toast.error('Could not process this image.')
        return
      }
      ctx.drawImage(bitmap, 0, 0)
      bitmap.close()

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.95)
      )
      if (!blob) {
        toast.error('Could not generate the cleaned image.')
        return
      }

      const baseName = safeFilename(file.name.replace(/\.[^.]+$/, ''), 'image')
      const ext = file.type === 'image/png' ? 'png' : 'jpg'
      const name = `${baseName}-stripped.${ext}`
      setCleanImage({ name, blob, size: blob.size })
      toast.success('Metadata stripped successfully.')
    } catch {
      toast.error('Could not read that image file.')
    } finally {
      setIsProcessing(false)
    }
  }, [])

  const handleDownload = useCallback(() => {
    if (!cleanImage) return
    downloadBlob(cleanImage.blob, cleanImage.name)
  }, [cleanImage])

  const handleReset = useCallback(() => {
    setCleanImage(null)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The image is processed on your device using the Canvas API — nothing is uploaded." />

      {!cleanImage ? (
        <DropZone
          onFiles={(files) => {
            const file = files[0]
            if (file) stripMetadata(file)
          }}
          title="Drop an image to strip its metadata"
          hint="JPEG, PNG, or WebP — processed entirely in your browser"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{cleanImage.name}</p>
                <p className="text-xs text-muted-foreground">{formatBytes(cleanImage.size)}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={handleReset}
                >
                  New image
                </Button>
                <Button
                  className="min-h-11"
                  onClick={handleDownload}
                  disabled={isProcessing}
                >
                  {isProcessing ? 'Processing…' : 'Download cleaned image'}
                </Button>
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            All EXIF, GPS, and other metadata has been removed from this image.
          </p>
        </div>
      )}
    </div>
  )
}

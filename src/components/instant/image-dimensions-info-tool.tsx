'use client'

// Image Info — Reads an image file locally and shows dimensions, aspect ratio,
// megapixels, file size, and estimated print sizes. All decoding happens in
// this tab using the browser's native Image API; nothing is ever uploaded.

import { useCallback, useState } from 'react'
import { Copy, Download, ImageIcon, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type ImageInfo = {
  width: number
  height: number
  aspect: string
  megapixels: number
  fileSize: number
  fileName: string
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function formatAspect(width: number, height: number): string {
  const g = gcd(width, height)
  return `${width / g}:${height / g}`
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function printSizeInches(pixels: number, dpi: number): string {
  return (pixels / dpi).toFixed(2)
}

export function ImageDimensionsInfoTool() {
  const [info, setInfo] = useState<ImageInfo | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [settings, setSettings] = useToolSettings('image-dimensions-info', {})

  const processImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }

    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const width = img.naturalWidth
      const height = img.naturalHeight
      if (width === 0 || height === 0) {
        URL.revokeObjectURL(url)
        toast.error('Could not read that image.')
        return
      }
      const mp = (width * height) / 1_000_000
      const aspect = formatAspect(width, height)
      const result: ImageInfo = {
        width,
        height,
        aspect,
        megapixels: Number(mp.toFixed(1)),
        fileSize: file.size,
        fileName: file.name,
      }
      setInfo(result)
      setPreviewUrl(url)
      toast.success('Image analyzed.')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image.')
    }
    img.src = url
  }, [])

  const clear = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setInfo(null)
    setPreviewUrl(null)
  }, [previewUrl])

  const copySummary = useCallback(() => {
    if (!info) return
    const summary = [
      `File: ${info.fileName}`,
      `Dimensions: ${info.width} × ${info.height} px`,
      `Aspect ratio: ${info.aspect}`,
      `Megapixels: ${info.megapixels} MP`,
      `File size: ${formatFileSize(info.fileSize)}`,
      `Print at 150 DPI: ${printSizeInches(info.width, 150)} × ${printSizeInches(info.height, 150)} in`,
      `Print at 300 DPI: ${printSizeInches(info.width, 300)} × ${printSizeInches(info.height, 300)} in`,
      `Print at 600 DPI: ${printSizeInches(info.width, 600)} × ${printSizeInches(info.height, 600)} in`,
    ].join('\n')
    copyWithFeedback(summary)
  }, [info])

  const downloadSummary = useCallback(() => {
    if (!info) return
    const summary = [
      `File: ${info.fileName}`,
      `Dimensions: ${info.width} × ${info.height} px`,
      `Aspect ratio: ${info.aspect}`,
      `Megapixels: ${info.megapixels} MP`,
      `File size: ${formatFileSize(info.fileSize)}`,
      `Print at 150 DPI: ${printSizeInches(info.width, 150)} × ${printSizeInches(info.height, 150)} in`,
      `Print at 300 DPI: ${printSizeInches(info.width, 300)} × ${printSizeInches(info.height, 300)} in`,
      `Print at 600 DPI: ${printSizeInches(info.width, 600)} × ${printSizeInches(info.height, 600)} in`,
    ].join('\n')
    downloadBlob(new Blob([summary], { type: 'text/plain' }), safeFilename(`${info.fileName}-info.txt`))
  }, [info])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <DropZone onFile={processImage} accept="image/*" />
      {info && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ImageIcon className="h-4 w-4" />
              <span className="truncate">{info.fileName}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {previewUrl && (
              <div className="flex justify-center rounded-md border bg-muted/30 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Preview" className="max-h-40 rounded object-contain" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border p-3">
                <Label className="text-xs text-muted-foreground">Dimensions</Label>
                <p className="mt-1 font-mono text-sm">{info.width} × {info.height} px</p>
              </div>
              <div className="rounded-md border p-3">
                <Label className="text-xs text-muted-foreground">Aspect ratio</Label>
                <p className="mt-1 font-mono text-sm">{info.aspect}</p>
              </div>
              <div className="rounded-md border p-3">
                <Label className="text-xs text-muted-foreground">Megapixels</Label>
                <p className="mt-1 font-mono text-sm">{info.megapixels} MP</p>
              </div>
              <div className="rounded-md border p-3">
                <Label className="text-xs text-muted-foreground">File size</Label>
                <p className="mt-1 font-mono text-sm">{formatFileSize(info.fileSize)}</p>
              </div>
            </div>
            <Separator />
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Estimated print sizes</Label>
              <div className="space-y-2">
                {[150, 300, 600].map((dpi) => (
                  <div key={dpi} className="flex items-center justify-between rounded-md border px-3 py-2">
                    <Badge variant="secondary" className="font-mono">{dpi} DPI</Badge>
                    <span className="font-mono text-sm">
                      {printSizeInches(info.width, dpi)} × {printSizeInches(info.height, dpi)} in
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary}>
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSummary}>
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={clear}>
                <Trash2 className="mr-2 h-4 w-4" /> Clear
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

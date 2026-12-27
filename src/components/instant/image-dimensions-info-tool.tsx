'use client'

// Image Info — reads an image file's header in this tab to show dimensions,
// aspect ratio, megapixels, file size and print size estimates.
// All computation happens locally; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, formatBytes, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download } from 'lucide-react'

const DEFAULTS = { dpi: '300' }

export function ImageDimensionsInfoTool() {
  const [file, setFile] = useState<File | null>(null)
  const [width, setWidth] = useState(0)
  const [height, setHeight] = useState(0)
  const [settings, set] = useToolSettings('image-dimensions-info', DEFAULTS)

  const analyzeFile = useCallback((f: File) => {
    const url = URL.createObjectURL(f)
    const img = new Image()
    img.onload = () => {
      setWidth(img.naturalWidth)
      setHeight(img.naturalHeight)
      setFile(f)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image file.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    if (files[0]) analyzeFile(files[0])
  })

  const aspectRatio = width && height ? (width / height).toFixed(2) : '—'
  const megapixels = width && height ? ((width * height) / 1_000_000).toFixed(2) : '—'
  const fileSize = file ? formatBytes(file.size) : '—'
  const dpi = Number(settings.dpi)
  const printW = width ? (width / dpi).toFixed(2) : '—'
  const printH = height ? (height / dpi).toFixed(2) : '—'

  const summary = `Image: ${file ? file.name : '—'}\nDimensions: ${width} × ${height} px\nAspect ratio: ${aspectRatio}\nMegapixels: ${megapixels} MP\nFile size: ${fileSize}\nPrint at ${dpi} DPI: ${printW} × ${printH} inches`

  const downloadSummary = useCallback(() => {
    if (!file) return
    const blob = new Blob([summary], { type: 'text/plain' })
    const base = file.name.replace(/\.[^.]+$/, '')
    downloadBlob(blob, `${base}-info.txt`)
  }, [summary, file])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The image is read in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="dpi-select">Print DPI</Label>
        <Select value={settings.dpi} onValueChange={(v) => set({ dpi: v })}>
          <SelectTrigger id="dpi-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select DPI" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="150">150 DPI (large poster)</SelectItem>
            <SelectItem value="200">200 DPI (good quality)</SelectItem>
            <SelectItem value="300">300 DPI (print standard)</SelectItem>
            <SelectItem value="600">600 DPI (high detail)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">Choose an image</Button>
        {input}
      </div>
      {file && (
        <div className="space-y-3">
          <div className="rounded-md border border-border bg-background p-4 space-y-1 text-sm">
            <p className="font-medium">{file.name}</p>
            <p>Dimensions: {width} × {height} px</p>
            <p>Aspect ratio: {aspectRatio}</p>
            <p>Megapixels: {megapixels} MP</p>
            <p>File size: {fileSize}</p>
            <p>Print at {dpi} DPI: {printW} × {printH} inches</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(summary)}>Copy summary</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadSummary}>
              <Download className="mr-2 h-4 w-4" />
              Download .txt
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

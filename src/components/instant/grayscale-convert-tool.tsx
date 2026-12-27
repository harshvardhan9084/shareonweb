'use client'

// Grayscale Converter — converts images to true grayscale using three luminance
// presets (Rec. 601, Rec. 709, Average). Everything runs on-device with the
// Canvas API; no image data ever leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { DownloadAllButton, DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { preset: 'rec709' }

const PRESETS = {
  rec601: { label: 'Rec. 601', weights: [0.299, 0.587, 0.114] },
  rec709: { label: 'Rec. 709', weights: [0.2126, 0.7152, 0.0722] },
  average: { label: 'Average', weights: [1 / 3, 1 / 3, 1 / 3] },
}

export function GrayscaleConvertTool() {
  const [settings, set] = useToolSettings('grayscale-convert', DEFAULTS)
  const [originalUrl, setOriginalUrl] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [originalSize, setOriginalSize] = useState<number>(0)
  const [fileName, setFileName] = useState('grayscale.png')

  const convert = useCallback(
    (file: File) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          toast.error('Could not create canvas context.')
          URL.revokeObjectURL(url)
          return
        }
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data
        const [wr, wg, wb] = PRESETS[settings.preset].weights
        for (let i = 0; i < data.length; i += 4) {
          const gray = data[i] * wr + data[i + 1] * wg + data[i + 2] * wb
          data[i] = gray
          data[i + 1] = gray
          data[i + 2] = gray
        }
        ctx.putImageData(imageData, 0, 0)
        canvas.toBlob((blob) => {
          if (blob) {
            setResultBlob(blob)
            setResultUrl(URL.createObjectURL(blob))
          }
        }, 'image/png')
        setOriginalUrl(url)
        setOriginalSize(file.size)
        setFileName(file.name.replace(/\.[^.]+$/, '') + '-grayscale.png')
        toast.success('Converted to grayscale.')
      }
      img.onerror = () => {
        toast.error('Could not read that image file.')
        URL.revokeObjectURL(url)
      }
      img.src = url
    },
    [settings.preset]
  )

  const clear = useCallback(() => {
    if (originalUrl) URL.revokeObjectURL(originalUrl)
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    setOriginalUrl(null)
    setResultUrl(null)
    setResultBlob(null)
    setOriginalSize(0)
  }, [originalUrl, resultUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed with the Canvas API in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="preset-select">Luminance preset</Label>
        <Select value={settings.preset} onValueChange={(v) => set({ preset: v })}>
          <SelectTrigger id="preset-select" className="min-h-11 w-full sm:w-56">
            <SelectValue placeholder="Choose a preset" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(PRESETS).map(([key, preset]) => (
              <SelectItem key={key} value={key}>{preset.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {!originalUrl ? (
        <DropZone
          onFiles={(files) => {
            if (files?.[0]) convert(files[0])
          }}
          title="Drop an image here"
          hint="JPG, PNG, WebP — processed locally"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="p-4">
            <p className="mb-2 text-sm font-medium">Original</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={originalUrl} alt="Original upload" className="h-auto w-full rounded-md border" />
            <p className="mt-2 text-xs text-muted-foreground">{formatBytes(originalSize)}</p>
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-sm font-medium">Grayscale</p>
            {resultUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resultUrl} alt="Grayscale result" className="h-auto w-full rounded-md border" />
            ) : (
              <div className="flex h-full min-h-32 items-center justify-center rounded-md border border-dashed">
                <p className="text-sm text-muted-foreground">Processing…</p>
              </div>
            )}
          </Card>
        </div>
      )}
      {resultBlob && resultUrl && (
        <div className="flex flex-wrap items-center gap-2">
          <DownloadAllButton files={[{ name: fileName, blob: resultBlob }]} archiveName={fileName} />
        </div>
      )}
      {originalUrl && (
        <TwoStepClear question="Clear the current image?" onErase={clear} />
      )}
    </div>
  )
}

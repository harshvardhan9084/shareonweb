'use client'

// Histogram Matcher — maps the source image's per-channel pixel distribution
// to match the target image's histogram. Fully on-device via Canvas API.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

export function ImageHistogramMatchingTool() {
  const [source, setSource] = useState<File | null>(null)
  const [target, setTarget] = useState<File | null>(null)
  const [sourcePreview, setSourcePreview] = useState('')
  const [targetPreview, setTargetPreview] = useState('')
  const [resultPreview, setResultPreview] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [beforeCounts, setBeforeCounts] = useState('')
  const [afterCounts, setAfterCounts] = useState('')
  const [processing, setProcessing] = useState(false)

  const [, set] = useToolSettings('image-histogram-matching', DEFAULTS)

  const loadImage = (file: File): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Could not load image'))
      img.src = url
    })

  const getHistogram = (data: Uint8ClampedArray, channels: number): number[][] => {
    const hist: number[][] = Array.from({ length: channels }, () => new Array(256).fill(0))
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < channels; c++) {
        hist[c][data[i + c]]++
      }
    }
    return hist
  }

  const buildCdf = (hist: number[]): number[] => {
    const cdf = new Array(256)
    let sum = 0
    for (let i = 0; i < 256; i++) {
      sum += hist[i]
      cdf[i] = sum
    }
    const total = sum || 1
    return cdf.map((v) => v / total)
  }

  const matchHistograms = useCallback(async () => {
    if (!source || !target) {
      toast.error('Pick both a source and a target image first.')
      return
    }
    setProcessing(true)
    try {
      const [srcImg, tgtImg] = await Promise.all([loadImage(source), loadImage(target)])

      const canvas = document.createElement('canvas')
      canvas.width = tgtImg.naturalWidth
      canvas.height = tgtImg.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('Canvas not supported')
      ctx.drawImage(srcImg, 0, 0, canvas.width, canvas.height)
      const srcData = ctx.getImageData(0, 0, canvas.width, canvas.height)

      const tgtCanvas = document.createElement('canvas')
      tgtCanvas.width = tgtImg.naturalWidth
      tgtCanvas.height = tgtImg.naturalHeight
      const tgtCtx = tgtCanvas.getContext('2d', { willReadFrequently: true })
      if (!tgtCtx) throw new Error('Canvas not supported')
      tgtCtx.drawImage(tgtImg, 0, 0)
      const tgtData = tgtCtx.getImageData(0, 0, tgtCanvas.width, tgtCanvas.height)

      const gray = srcData.data.length === tgtData.data.length && srcData.data.every((v, i) => v === srcData.data[0])
      const channels = gray ? 1 : 3
      const srcHist = getHistogram(srcData.data, channels)
      const tgtHist = getHistogram(tgtData.data, channels)
      const srcCdf = srcHist.map(buildCdf)
      const tgtCdf = tgtHist.map(buildCdf)

      const lookup = srcCdf.map((cdf, c) => {
        const map = new Array(256)
        for (let v = 0; v < 256; v++) {
          let best = 255
          let bestDiff = Infinity
          for (let t = 0; t < 256; t++) {
            const diff = Math.abs(cdf[v] - tgtCdf[c][t])
            if (diff < bestDiff) {
              bestDiff = diff
              best = t
            }
          }
          map[v] = best
        }
        return map
      })

      const out = new Uint8ClampedArray(srcData.data)
      let beforeTotal = 0
      let afterTotal = 0
      for (let i = 0; i < out.length; i += 4) {
        for (let c = 0; c < channels; c++) {
          const oldVal = srcData.data[i + c]
          const newVal = lookup[c][oldVal]
          out[i + c] = newVal
          beforeTotal += oldVal
          afterTotal += newVal
        }
      }

      ctx.putImageData(new ImageData(out, canvas.width, canvas.height), 0, 0)
      const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
      setResultBlob(blob)
      setResultPreview(URL.createObjectURL(blob))
      setBeforeCounts(`Before: ${beforeTotal.toLocaleString()} total pixel values`)
      setAfterCounts(`After: ${afterTotal.toLocaleString()} total pixel values`)

      setSourcePreview(URL.createObjectURL(source))
      setTargetPreview(URL.createObjectURL(target))
    } catch {
      toast.error('Something went wrong while processing the images.')
    } finally {
      setProcessing(false)
    }
  }, [source, target])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your images are never uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Source image</Label>
          <DropZone
            onFiles={(files) => {
              if (files[0]) {
                setSource(files[0])
                setSourcePreview(URL.createObjectURL(files[0]))
              }
            }}
            title="Drop source image"
            hint="The image whose colors will be remapped"
            accept="image/*"
            multiple={false}
          />
          {sourcePreview && (
            <img src={sourcePreview} alt="Source preview" className="max-h-40 w-full rounded-md border object-contain" />
          )}
        </div>
        <div className="space-y-2">
          <Label>Target image</Label>
          <DropZone
            onFiles={(files) => {
              if (files[0]) {
                setTarget(files[0])
                setTargetPreview(URL.createObjectURL(files[0]))
              }
            }}
            title="Drop target image"
            hint="The image whose color distribution you want to match"
            accept="image/*"
            multiple={false}
          />
          {targetPreview && (
            <img src={targetPreview} alt="Target preview" className="max-h-40 w-full rounded-md border object-contain" />
          )}
        </div>
      </div>
      <Button onClick={matchHistograms} disabled={processing} className="min-h-11 w-full sm:w-auto">
        {processing ? 'Matching…' : 'Match histograms'}
      </Button>
      {resultPreview && resultBlob && (
        <div className="space-y-3">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Before</Label>
              <img src={sourcePreview} alt="Before matching" className="max-h-64 w-full rounded-md border object-contain" />
              <p className="text-xs text-muted-foreground">{beforeCounts}</p>
            </div>
            <div className="space-y-1">
              <Label>After</Label>
              <img src={resultPreview} alt="After matching" className="max-h-64 w-full rounded-md border object-contain" />
              <p className="text-xs text-muted-foreground">{afterCounts}</p>
            </div>
          </div>
          <DownloadAllButton files={[{ name: 'matched.png', blob: resultBlob }]} archiveName="matched-images.zip" />
        </div>
      )}
    </div>
  )
}

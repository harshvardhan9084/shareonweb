'use client'

// Stitch Density Inspector — detects stitch rows on a fabric photo,
// measures stitches per inch using edge analysis, and grades against a standard.
// All processing uses the Canvas API in this tab; no image leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { DropZone, PrivacyStrip, formatBytes, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { standard: 'jeans' }

const STANDARDS: Record<string, { min: number; max: number }> = {
  jeans: { min: 8, max: 10 },
  silk: { min: 14, max: 16 },
  cotton: { min: 10, max: 12 },
}

const STRENGTH = (spi: number) =>
  spi >= 14 ? 'High (dense lock stitch)' : spi >= 10 ? 'Medium (balanced strength)' : 'Lower (loose stitch — may fray)'

export function StitchDensityInspectorTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [result, setResult] = useState<{ spi: number; spacing: number; grade: string } | null>(null)
  const [warning, setWarning] = useState('')
  const [settings, set] = useToolSettings('stitch-density-inspector', DEFAULTS)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      setFileSize(file.size)
      setResult(null)
      setWarning('')
      analyze(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => toast.error('Could not read that image — try a different file.')
    img.src = url
  })

  const analyze = useCallback((img: HTMLImageElement) => {
    if (!canvasRef.current) return
    const canvas = canvasRef.current
    const maxW = 800
    const scale = Math.min(1, maxW / img.naturalWidth)
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const px = data.data
    const w = canvas.width
    const h = canvas.height

    // Simple Sobel-like edge magnitude per pixel
    const mag = new Float32Array(w * h)
    let sum = 0
    let maxMag = 0
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4
        const gx = px[i + 4] - px[i - 4] + 2 * (px[i + 4 + w * 4] - px[i - 4 + w * 4]) + px[i + 4 + 2 * w * 4] - px[i - 4 + 2 * w * 4]
        const gy = px[i + w * 4] - px[i - w * 4] + 2 * (px[i + w * 4 + 4] - px[i - w * 4 + 4]) + px[i + w * 4 + 8] - px[i - w * 4 + 8]
        const m = Math.sqrt(gx * gx + gy * gy) / 4
        mag[y * w + x] = m
        sum += m
        if (m > maxMag) maxMag = m
      }
    }

    const avg = sum / (w * h)
    // Blurry or low contrast check
    if (maxMag < 40 || avg < 8) {
      setWarning('The image looks blurry or has uneven lighting. Retake the photo in bright, even light with the seam flat and in focus.')
      setResult(null)
      return
    }

    // Find stitch rows by scanning horizontal edge density
    const rowScore = new Float32Array(h)
    for (let y = 1; y < h - 1; y++) {
      let s = 0
      for (let x = 1; x < w - 1; x++) {
        s += mag[y * w + x]
      }
      rowScore[y] = s / w
    }
    // Smooth and find peaks
    const smoothed = new Float32Array(h)
    for (let y = 2; y < h - 2; y++) {
      smoothed[y] = (rowScore[y - 2] + rowScore[y - 1] + rowScore[y] + rowScore[y + 1] + rowScore[y + 2]) / 5
    }
    const peaks: number[] = []
    const threshold = avg * 1.5
    for (let y = 2; y < h - 2; y++) {
      if (smoothed[y] > threshold && smoothed[y] >= smoothed[y - 1] && smoothed[y] >= smoothed[y + 1]) {
        peaks.push(y)
      }
    }
    // Filter peaks too close together
    const filtered: number[] = []
    for (const p of peaks) {
      if (filtered.length === 0 || p - filtered[filtered.length - 1] > 4) filtered.push(p)
    }
    if (filtered.length < 2) {
      setWarning('Could not find clear stitch rows. Retake the photo with the seam flat and in focus.')
      setResult(null)
      return
    }

    // Measure spacing in pixels, convert to inches via DPI estimate
    const dpi = 300 // assume typical photo capture; could be refined
    const spacings: number[] = []
    for (let i = 1; i < filtered.length; i++) {
      spacings.push((filtered[i] - filtered[i - 1]) * scale)
    }
    const avgSpacingPx = spacings.reduce((a, b) => a + b, 0) / spacings.length
    const spacingInch = avgSpacingPx / dpi
    const spi = 1 / spacingInch
    const std = STANDARDS[settings.standard]
    const grade = spi >= std.min && spi <= std.max ? 'PASS' : 'FAIL'

    setResult({ spi: Math.round(spi * 10) / 10, spacing: Math.round(spacingInch * 1000) / 1000, grade })
    setWarning('')

    // Draw ruler overlay
    const ctx2 = canvas.getContext('2d')
    if (!ctx2) return
    ctx2.strokeStyle = 'rgba(255, 80, 80, 0.9)'
    ctx2.lineWidth = 2
    for (const p of filtered) {
      ctx2.beginPath()
      ctx2.moveTo(0, p)
      ctx2.lineTo(w, p)
      ctx2.stroke()
    }
    // Ruler marks at bottom
    ctx2.fillStyle = 'rgba(255,255,255,0.7)'
    ctx2.fillRect(0, h - 30, w, 30)
    ctx2.strokeStyle = '#000'
    ctx2.lineWidth = 1
    for (let i = 0; i <= 10; i++) {
      const x = (i / 10) * w
      ctx2.beginPath()
      ctx2.moveTo(x, h - 30)
      ctx2.lineTo(x, h - 15)
      ctx2.stroke()
      ctx2.fillStyle = '#000'
      ctx2.font = '10px sans-serif'
      ctx2.fillText(String(i), x + 2, h - 5)
    }
    ctx2.fillStyle = '#000'
    ctx2.fillText('inches (approx)', 4, h - 18)
  }, [settings.standard])

  const handleDrop = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      setFileSize(file.size)
      setResult(null)
      setWarning('')
      analyze(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => toast.error('Could not read that image — try a different file.')
    img.src = url
  }, [analyze])

  const handleStandardChange = useCallback((value: string) => {
    set({ standard: value })
    if (image) analyze(image)
  }, [image, analyze, set])

  const clearAll = useCallback(() => {
    setImage(null)
    setFileName('')
    setFileSize(0)
    setResult(null)
    setWarning('')
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
      canvasRef.current.width = 0
      canvasRef.current.height = 0
    }
  }, [])

  const downloadResult = useCallback(() => {
    if (!result || !canvasRef.current) return
    const blob = new Blob([`Stitch Density Inspector\nFile: ${fileName}\nSPI: ${result.spi}\nThread spacing: ${result.spacing} in\nGrade: ${result.grade} (${settings.standard} standard)\nStrength: ${STRENGTH(result.spi)}\n`], { type: 'text/plain' })
    const canvasBlob = new Promise<Blob>((resolve) => canvasRef.current!.toBlob((b) => b && resolve(b), 'image/png'))
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'stitch-density-report.txt'
    link.click()
    URL.revokeObjectURL(link.href)
    canvasBlob.then((b) => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = 'stitch-density-overlay.png'
      a.click()
      URL.revokeObjectURL(a.href)
    })
  }, [result, fileName, settings.standard])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Image analysis runs in this tab with the Canvas API. Nothing is uploaded." />
      {input}
      {!image ? (
        <DropZone onFiles={handleDrop} title="Drop a seam photo here" hint="JPG or PNG — bright, even light works best" accept="image/*" multiple={false} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="min-h-8">{fileName} · {formatBytes(fileSize)}</Badge>
            <TwoStepClear
              question="Clear this image and analysis?"
              onErase={clearAll}
              trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
            />
          </div>
          <canvas ref={canvasRef} className="max-w-full rounded-md border border-border" aria-label="Analyzed image with ruler overlay" />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Label htmlFor="standard-select" className="min-h-11 flex items-center">Standard</Label>
            <Select value={settings.standard} onValueChange={handleStandardChange}>
              <SelectTrigger id="standard-select" className="min-h-11 w-full sm:w-48">
                <SelectValue placeholder="Select standard" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="jeans">Jeans (8–10 SPI)</SelectItem>
                <SelectItem value="silk">Silk (14–16 SPI)</SelectItem>
                <SelectItem value="cotton">Cotton (10–12 SPI)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {warning && (
            <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
              {warning}
            </div>
          )}
          {result && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-border p-3">
                <p className="text-sm text-muted-foreground">Stitches per inch</p>
                <p className="text-2xl font-bold">{result.spi} SPI</p>
              </div>
              <div className="rounded-md border border-border p-3">
                <p className="text-sm text-muted-foreground">Thread spacing</p>
                <p className="text-2xl font-bold">{result.spacing} in</p>
              </div>
              <div className={`rounded-md border p-3 ${result.grade === 'PASS' ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                <p className="text-sm text-muted-foreground">Grade ({settings.standard})</p>
                <p className={`text-2xl font-bold ${result.grade === 'PASS' ? 'text-green-700' : 'text-red-700'}`}>{result.grade}</p>
              </div>
              <div className="rounded-md border border-border p-3 sm:col-span-3">
                <p className="text-sm text-muted-foreground">Estimated seam strength</p>
                <p className="text-lg font-medium">{STRENGTH(result.spi)}</p>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={pick}>Choose another image</Button>
            {result && (
              <Button variant="outline" className="min-h-11" onClick={downloadResult}>Download report + overlay</Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
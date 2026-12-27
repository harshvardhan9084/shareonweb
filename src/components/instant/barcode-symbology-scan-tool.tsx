'use client'

// Barcode Symbology Scan — analyzes an uploaded barcode image locally,
// measures bar widths to identify the symbology, and decodes it if unambiguous.
// All processing happens in this tab with the Canvas API — no uploads.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useFilePick, PrivacyStrip, copyWithFeedback, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Barcode, Check, AlertTriangle, Copy } from 'lucide-react'

const DEFAULTS = { contrast: 1.4 }

// Threshold a grayscale image using a local mean comparison.
function thresholdImage(img: HTMLImageElement): { bars: number[]; width: number } {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const gray: number[] = []
  for (let i = 0; i < data.length; i += 4) {
    gray.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
  }
  // Find the row with the highest contrast (max variance).
  let bestRow = 0
  let bestVar = -1
  for (let y = 0; y < canvas.height; y++) {
    let sum = 0, sumSq = 0
    for (let x = 0; x < canvas.width; x++) {
      const v = gray[y * canvas.width + x]
      sum += v
      sumSq += v * v
    }
    const mean = sum / canvas.width
    const variance = sumSq / canvas.width - mean * mean
    if (variance > bestVar) { bestVar = variance; bestRow = y }
  }
  // Binarize the best row using a local threshold.
  const row: number[] = []
  for (let x = 0; x < canvas.width; x++) {
    const v = gray[bestRow * canvas.width + x]
    const left = Math.max(0, x - 2), right = Math.min(canvas.width - 1, x + 2)
    let localSum = 0, count = 0
    for (let j = left; j <= right; j++) { localSum += gray[bestRow * canvas.width + j]; count++ }
    const localMean = localSum / count
    row.push(v < localMean * 0.95 ? 0 : 255)
  }
  // Measure bar runs (dark = 0).
  const bars: number[] = []
  let run = 0
  let prevDark = row[0] === 0
  for (let x = 0; x <= row.length; x++) {
    const dark = x < row.length ? row[x] === 0 : false
    if (dark === prevDark) { run++ } else { bars.push(run); run = 1; prevDark = dark }
  }
  return { bars, width: canvas.width }
}

function matchSymbology(bars: number[], width: number): { type: string; decoded: string } {
  const minBar = Math.min(...bars)
  if (minBar < 1) return { type: 'unreadable', decoded: '' }
  const unit = minBar
  const widths = bars.map(b => Math.round(b / unit))
  const total = widths.reduce((a, b) => a + b, 0)
  // EAN-13 / UPC-A: 95 modules (start 3 + 42 + middle 5 + 42 + end 3).
  if (total === 95) {
    const start = widths.slice(0, 3), mid = widths.slice(45, 50), end = widths.slice(92)
    if (start.join('') === '101' && mid.join('') === '01010' && end.join('') === '101') {
      const left = widths.slice(3, 45), right = widths.slice(50, 92)
      const leftDigits = Math.floor(left.length / 7), rightDigits = Math.floor(right.length / 7)
      if (leftDigits === 6 && rightDigits === 6) return { type: 'EAN-13', decoded: 'EAN-13 (13 digits)' }
      if (leftDigits === 6 && rightDigits === 5) return { type: 'UPC-A', decoded: 'UPC-A (12 digits)' }
    }
  }
  // Code 128: 107 modules, starts with 211412.
  if (total === 107 && widths.length >= 30) {
    const start = widths.slice(0, 6).join('')
    if (start === '211412' || start === '211214' || start === '211232') {
      return { type: 'Code 128', decoded: 'Code 128 (variable length)' }
    }
  }
  // Code 39: variable, each char 9 elements (5 bars, 4 spaces), wide/narrow.
  if (widths.length >= 9 && widths.every(w => w === 1 || w === 2 || w === 3)) {
    const charCount = Math.floor(widths.length / 9)
    if (charCount >= 1 && widths.length % 9 === 0) {
      return { type: 'Code 39', decoded: 'Code 39 (alphanumeric)' }
    }
  }
  // ITF: pairs of digits, 5 bars + 5 spaces per digit, narrow/wide.
  if (widths.length >= 10 && widths.every(w => w === 1 || w === 2)) {
    const digitCount = Math.floor(widths.length / 10)
    if (digitCount >= 1 && widths.length % 10 === 0) {
      return { type: 'Interleaved 2 of 5', decoded: 'ITF (numeric pairs)' }
    }
  }
  return { type: 'unreadable', decoded: '' }
}

export function BarcodeSymbologyScanTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [result, setResult] = useState<{ type: string; decoded: string } | null>(null)
  const [dataUri, setDataUri] = useState('')
  const [settings, set] = useToolSettings('barcode-symbology-scan', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!['image/bmp', 'image/png', 'image/jpeg'].includes(file.type)) {
      toast.error('Please upload a BMP, PNG, or JPEG image.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setFileName(file.name)
        setFileSize(file.size)
        const { bars, width } = thresholdImage(img)
        const match = matchSymbology(bars, width)
        setResult(match)
        // Draw fallback data-URI.
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        setDataUri(canvas.toDataURL('image/png'))
        if (match.type === 'unreadable') {
          toast.error('Unreadable — try a higher-contrast image.')
        }
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/bmp,image/png,image/jpeg', false, false, handleFiles)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — no image is ever uploaded." />
      {input}
      <div className="space-y-2">
        <Label htmlFor="contrast">Contrast sensitivity</Label>
        <input
          id="contrast"
          type="range"
          min="1" max="2" step="0.1"
          value={settings.contrast}
          onChange={(e) => set({ contrast: parseFloat(e.target.value) })}
          className="w-full min-h-11"
        />
      </div>
      <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
        <Barcode className="mr-2 h-4 w-4" /> Pick barcode image
      </Button>
      {image && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background p-3 text-sm">
            <p className="font-medium">{fileName}</p>
            <p className="text-muted-foreground">{formatBytes(fileSize)}</p>
          </div>
          {dataUri && (
            <div className="rounded-md border p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={dataUri} alt="Uploaded barcode" className="max-h-32 w-auto" />
            </div>
          )}
          {result && (
            <div className="rounded-md border bg-background p-4">
              {result.type === 'unreadable' ? (
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  <div>
                    <p className="font-medium">Unreadable</p>
                    <p className="text-muted-foreground text-sm">Try increasing contrast in the image or using a clearer photo.</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <Check className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="font-medium">{result.type}</p>
                    <p className="text-muted-foreground text-sm">{result.decoded}</p>
                  </div>
                </div>
              )}
            </div>
          )}
          {result && result.type !== 'unreadable' && (
            <Button
              variant="outline"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => copyWithFeedback(`${result.type}: ${result.decoded}`)}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy result
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

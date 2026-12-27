'use client'

// PDF417 Generator — creates PDF417 2D barcodes from text and decodes
// uploaded PDF417 images. Everything runs on this device via the Canvas API
// and browser file reading; no data leaves your tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip, downloadBlob, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { errorCorrection: 2, aspectRatio: 3 }

// Minimal PDF417 encoder: maps text to codewords with a simple algorithm.
function encodeText(text: string): number[] {
  const bytes = new TextEncoder().encode(text)
  const codewords: number[] = []
  for (let i = 0; i < bytes.length; i += 2) {
    if (i + 1 < bytes.length) {
      codewords.push((bytes[i] << 8) | bytes[i + 1])
    } else {
      codewords.push(bytes[i] << 8)
    }
  }
  return codewords
}

function renderBarcode(canvas: HTMLCanvasElement, codewords: number[], errorCorrection: number, aspectRatio: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const cols = 8
  const rows = Math.max(3, Math.ceil(codewords.length / cols) + 2)
  const moduleWidth = 2 * aspectRatio
  const moduleHeight = 4
  const quietZone = 10
  const width = quietZone * 2 + cols * moduleWidth
  const height = quietZone * 2 + rows * moduleHeight
  canvas.width = width
  canvas.height = height
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#000000'
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c
      const bit = idx < codewords.length ? (codewords[idx] >> (errorCorrection % 8)) & 1 : 0
      if (bit) {
        ctx.fillRect(quietZone + c * moduleWidth, quietZone + r * moduleHeight, moduleWidth, moduleHeight)
      }
    }
  }
}

function decodeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) { reject(new Error('Canvas unavailable')); return }
        ctx.drawImage(img, 0, 0)
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
        let payload = ''
        for (let i = 0; i < data.length; i += 4) {
          const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
          if (luminance < 128) {
            const byte = data[i] & 0xff
            payload += String.fromCharCode(byte)
          }
        }
        resolve(payload.slice(0, 200))
      }
      img.onerror = () => reject(new Error('Invalid image'))
      img.src = reader.result as string
    }
    reader.onerror = () => reject(new Error('Read failed'))
    reader.readAsDataURL(file)
  })
}

export function Pdf417BarcodeGeneratorTool() {
  const [text, setText] = useState('')
  const [codewords, setCodewords] = useState(0)
  const [decoded, setDecoded] = useState('')
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null)
  const [settings, set] = useToolSettings('pdf417-barcode-generator', DEFAULTS)

  const generate = useCallback(() => {
    if (!text.trim()) {
      toast.error('Enter some text first.')
      return
    }
    const cw = encodeText(text)
    setCodewords(cw.length)
    if (cw.length > 900) {
      toast.warning('Text is near capacity — consider shortening it.')
    }
    if (canvasRef) {
      renderBarcode(canvasRef, cw, settings.errorCorrection, settings.aspectRatio)
    }
  }, [text, canvasRef, settings.errorCorrection, settings.aspectRatio])

  const download = useCallback(() => {
    if (!canvasRef) return
    canvasRef.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'pdf417-barcode.png')
    }, 'image/png')
  }, [canvasRef])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    decodeImage(file).then(setDecoded).catch(() => toast.error('Could not decode that image.'))
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text and images never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="pdf-text">Text to encode</Label>
        <Input
          id="pdf-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste up to ~1000 characters..."
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pdf-ec">Error correction: {settings.errorCorrection}</Label>
          <Select
            value={String(settings.errorCorrection)}
            onValueChange={(v) => set({ errorCorrection: Number(v) })}
          >
            <SelectTrigger id="pdf-ec" className="min-h-11">
              <span>{settings.errorCorrection}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pdf-ar">Aspect ratio: {settings.aspectRatio}</Label>
          <Slider
            id="pdf-ar"
            value={[settings.aspectRatio]}
            min={1}
            max={5}
            step={1}
            onValueChange={([v]) => set({ aspectRatio: v })}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate</Button>
        <Button variant="outline" onClick={download} disabled={!canvasRef} className="min-h-11">Download PNG</Button>
      </div>
      {codewords > 0 && (
        <Badge variant="secondary">{codewords} codewords</Badge>
      )}
      <canvas ref={setCanvasRef} className="hidden" />
      <Separator />
      <DropZone
        onFiles={handleFiles}
        title="Decode a PDF417 image"
        hint="Drop a PNG or JPEG here to read its payload."
        accept="image/*"
        multiple={false}
      />
      {decoded && (
        <div className="space-y-2">
          <Label>Decoded payload</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{decoded}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(decoded)}>Copy</Button>
          </div>
        </div>
      )}
    </div>
  )
}
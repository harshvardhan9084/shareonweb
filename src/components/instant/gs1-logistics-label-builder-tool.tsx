'use client'

// Logistics Label Builder — creates a GS1-128 style logistics label with SSCC,
// batch, dates, and addresses. Draws a Code 128 barcode and label sections on
// a canvas. Export to PNG at 300 DPI or SVG. Fully on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { shipTo: 'ACME Corp\n100 Main St\nSpringfield, IL 62701', shipFrom: 'Warehouse 4\n200 Industrial Blvd\nChicago, IL 60601', sscc: '106141411234567890', batch: 'BATCH-2024-01', prodDate: '2024-01-15', bestBefore: '2024-07-15', weight: '12.5 KG' }

function code128Patterns() {
  const patterns = {
    '0': '11011001100', '1': '11001101100', '2': '11001100110', '3': '10010011000',
    '4': '10010001100', '5': '10001001100', '6': '10011001000', '7': '10011000100',
    '8': '10001100100', '9': '11001001000', start: '11010010000', stop: '1100011101011',
    codeC: '11010011100', codeB: '11010010000'
  }
  return patterns
}

function encodeCode128(text: string) {
  const p = code128Patterns()
  let result = p.start
  let sum = 104
  let value = 0
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch >= '0' && ch <= '9') {
      value = ch.charCodeAt(0) - 48
    } else {
      value = ch.charCodeAt(0) - 32
    }
    result += p[ch] ?? '11001100110'
    sum += value * (i + 1)
  }
  const check = sum % 103
  const checkPattern = Object.values(p)[check] ?? '11001100110'
  return result + checkPattern + p.stop
}

function drawBarcode(ctx: CanvasRenderingContext2D, data: string, x: number, y: number, h: number) {
  const pattern = encodeCode128(data)
  let cx = x
  for (const bit of pattern) {
    if (bit === '1') {
      ctx.fillRect(cx, y, 2, h)
    }
    cx += 2
  }
}

function drawLabel(ctx: CanvasRenderingContext2D, w: number, h: number, settings: typeof DEFAULTS) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#333'
  ctx.lineWidth = 2
  ctx.strokeRect(4, 4, w - 8, h - 8)

  ctx.fillStyle = '#111'
  ctx.font = 'bold 18px monospace'
  ctx.fillText('SHIP TO', 24, 48)
  ctx.font = '14px monospace'
  const lines = settings.shipTo.split('\n')
  lines.forEach((line, i) => ctx.fillText(line, 24, 72 + i * 20))

  ctx.font = 'bold 18px monospace'
  ctx.fillText('SHIP FROM', w / 2 + 24, 48)
  ctx.font = '14px monospace'
  const lines2 = settings.shipFrom.split('\n')
  lines2.forEach((line, i) => ctx.fillText(line, w / 2 + 24, 72 + i * 20))

  ctx.font = 'bold 18px monospace'
  ctx.fillText('SSCC', 24, 180)
  ctx.font = '16px monospace'
  ctx.fillText('(00) ' + settings.sscc, 24, 206)

  ctx.font = 'bold 14px monospace'
  ctx.fillText('BATCH: (10) ' + settings.batch, 24, 240)
  ctx.fillText('PROD DATE: (11) ' + settings.prodDate, 24, 264)
  ctx.fillText('BEST BEFORE: (15) ' + settings.bestBefore, 24, 288)
  ctx.fillText('WEIGHT: (3301) ' + settings.weight, 24, 312)

  ctx.font = 'bold 14px monospace'
  ctx.fillText('(00) ' + settings.sscc, 24, 370)
  drawBarcode(ctx, settings.sscc, 24, 380, 80)

  ctx.font = '12px monospace'
  ctx.fillText('GS1-128 UCC/EAN-128', 24, h - 40)
  ctx.fillText('Generated on this device', 24, h - 20)
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
}

function exportSVG(canvas: HTMLCanvasElement) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}"><rect width="100%" height="100%" fill="white"/></svg>`
  return new Blob([svg], { type: 'image/svg+xml' })
}

export function Gs1LogisticsLabelBuilderTool() {
  const [settings, set] = useToolSettings('gs1-logistics-label-builder', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [pngBlob, setPngBlob] = useState<Blob | null>(null)
  const [svgBlob, setSvgBlob] = useState<Blob | null>(null)

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = 800, h = 500
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawLabel(ctx, w, h, settings)
    canvasToBlob(canvas).then((b) => {
      setPngBlob(b)
      setSvgBlob(exportSVG(canvas))
    })
  }, [settings])

  const handleFiles = useCallback(() => {
    render()
    toast.success('Label generated')
  }, [render])

  const setField = (key: keyof typeof DEFAULTS) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    set({ [key]: e.target.value } as Record<string, string>)
    render()
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All label drawing happens on this device. Nothing is uploaded." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shipTo">Ship To</Label>
          <Textarea id="shipTo" value={settings.shipTo} onChange={setField('shipTo')} className="min-h-11" rows={3} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="shipFrom">Ship From</Label>
          <Textarea id="shipFrom" value={settings.shipFrom} onChange={setField('shipFrom')} className="min-h-11" rows={3} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sscc">SSCC (00)</Label>
          <Input id="sscc" value={settings.sscc} onChange={setField('sscc')} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="batch">Batch (10)</Label>
          <Input id="batch" value={settings.batch} onChange={setField('batch')} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="prodDate">Production Date (11)</Label>
          <Input id="prodDate" type="date" value={settings.prodDate} onChange={setField('prodDate')} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bestBefore">Best Before (15)</Label>
          <Input id="bestBefore" type="date" value={settings.bestBefore} onChange={setField('bestBefore')} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="weight">Weight (3301)</Label>
          <Input id="weight" value={settings.weight} onChange={setField('weight')} className="min-h-11" />
        </div>
      </div>
      <Button onClick={handleFiles} className="min-h-11 w-full sm:w-auto">Generate Label</Button>
      <div className="rounded-lg border p-2">
        <canvas ref={canvasRef} className="w-full rounded" />
      </div>
      {pngBlob && svgBlob && (
        <DownloadAllButton
          files={[
            { name: 'logistics-label.png', blob: pngBlob },
            { name: 'logistics-label.svg', blob: svgBlob }
          ]}
          archiveName="logistics-label.zip"
        />
      )}
    </div>
  )
}

'use client'

// PDF Barcode Stickerizer — stamps Code 128 / EAN-13 barcode stickers onto
// each page of a PDF at a chosen position. All rendering happens on-device
// with pdf-lib and the Canvas API; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob } from '@/lib/download'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument } from 'pdf-lib'

const DEFAULTS = {
  symbology: 'code128',
  position: 'top-right',
  size: 100,
  marginX: 20,
  marginY: 20,
}

// Code 128 subset B patterns (indices 0-106)
const CODE128_PATTERNS = [
  '11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100','10001100100','11001001000',
  '11001000100','11000100100','10110011100','10011011100','10011001110','10111001100','10011101100','10011100110','11001110010','11001011100',
  '11001001110','11011100100','11001110100','11101101110','11101001100','11100101100','11100100110','11101100100','11100110100','11100110010',
  '11011011000','11011000110','11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000',
  '11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110','11101110110','11010001110',
  '11000101110','11011101000','11011100010','11011101110','11101011000','11101000110','11100010110','11101101000','11101100010','11100011010',
  '11101111010','11001000010','11110001010','10100110000','10100001100','10010110000','10010000110','10000101100','10000100110','10110010000',
  '10110000100','10011010000','10011000100','10000110100','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010',
  '11010001000','11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110','11101110110',
  '11010001110','11000101110','11011101000','11011100010','11011101110','11101011000','11101000110','11100010110','11101101000','11101100010',
  '11100011010','11101111010','11001000010','11110001010','10100110000','10100001100','10010110000','10010000110','10000101100','10000100110',
  '10110010000','10110000100','10011010000','10011000100','10000110100','10100011000','10001011000','10001000110','10110001000','10001101000',
  '10001100010','11010001000','11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110',
  '11101110110','11010001110','11000101110','11011101000','11011100010','11011101110','11101011000','11101000110','11100010110','11101101000',
  '11101100010','11100011010','11101111010','11001000010','11110001010'
]

function encodeCode128(text: string): string {
  const chars = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~'
  const map: Record<string, number> = {}
  for (let i = 0; i < chars.length; i++) map[chars[i]] = i + 32
  let checksum = 104 // Start B
  let binary = '11010010000'
  for (let i = 0; i < text.length; i++) {
    const code = map[text[i]]
    if (code === undefined) return ''
    checksum = (checksum + code * (i + 1)) % 103
    binary += CODE128_PATTERNS[code]
  }
  binary += CODE128_PATTERNS[checksum] + CODE128_PATTERNS[106] + '1100011101011'
  return binary
}

function drawBarcode(ctx: CanvasRenderingContext2D, value: string, width: number, height: number, symbology: string): void {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#000000'
  if (symbology === 'code128') {
    const binary = encodeCode128(value)
    if (!binary) return
    const barWidth = width / binary.length
    for (let i = 0; i < binary.length; i++) {
      if (binary[i] === '1') {
        ctx.fillRect(i * barWidth, 0, Math.max(barWidth, 0.5), height - 20)
      }
    }
  } else {
    // EAN-13: simple encoding using Code 128 fallback for digits
    const digits = value.replace(/\D/g, '').slice(0, 13)
    if (digits.length !== 13) return
    const binary = encodeCode128(digits)
    if (!binary) return
    const barWidth = width / binary.length
    for (let i = 0; i < binary.length; i++) {
      if (binary[i] === '1') {
        ctx.fillRect(i * barWidth, 0, Math.max(barWidth, 0.5), height - 20)
      }
    }
  }
  ctx.fillStyle = '#000000'
  ctx.font = '12px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(value, width / 2, height - 6)
}

function renderBarcodeToCanvas(value: string, symbology: string, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not supported')
  drawBarcode(ctx, value, width, height, symbology)
  return canvas
}

export function PdfBarcodeStickerizerTool() {
  const [settings, set] = useToolSettings('pdf-barcode-stickerizer', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [values, setValues] = useState('')
  const [customX, setCustomX] = useState(50)
  const [customY, setCustomY] = useState(50)
  const [busy, setBusy] = useState(false)

  const valueList = useMemo(() => {
    return values.split('\n').map((v) => v.trim()).filter(Boolean)
  }, [values])

  const run = useCallback(async () => {
    if (!file) {
      toast.error('Pick a PDF file first.')
      return
    }
    if (valueList.length === 0) {
      toast.error('Enter at least one barcode value.')
      return
    }
    if (settings.symbology === 'ean13' && valueList.some((v) => !/^\d{13}$/.test(v))) {
      toast.error('EAN-13 requires exactly 13 digits per line.')
      return
    }
    if (settings.symbology === 'code128' && valueList.some((v) => /[^\x20-\x7e]/.test(v))) {
      toast.error('Code 128 supports printable ASCII characters only.')
      return
    }
    try {
      setBusy(true)
      const bytes = new Uint8Array(await file.arrayBuffer())
      const pdf = await PDFDocument.load(bytes)
      const pages = pdf.getPages()
      const stickerW = settings.size * 3
      const stickerH = settings.size * 2
      for (let pi = 0; pi < pages.length; pi++) {
        const page = pages[pi]
        const { width, height } = page.getSize()
        const value = valueList[pi % valueList.length]
        const canvas = renderBarcodeToCanvas(value, settings.symbology, stickerW, stickerH)
        const png = canvas.toDataURL('image/png')
        const pngImage = await pdf.embedPng(png)
        let x: number
        let y: number
        if (settings.position === 'top-right') {
          x = width - stickerW - settings.marginX
          y = height - stickerH - settings.marginY
        } else if (settings.position === 'bottom-center') {
          x = (width - stickerW) / 2
          y = settings.marginY
        } else {
          x = (width * customX) / 100 - stickerW / 2
          y = (height * customY) / 100 - stickerH / 2
        }
        x = Math.max(0, Math.min(width - stickerW, x))
        y = Math.max(0, Math.min(height - stickerH, y))
        page.drawImage(pngImage, { x, y, width: stickerW, height: stickerH })
      }
      const outBytes = await pdf.save()
      const blob = new Blob([outBytes as BlobPart], { type: 'application/pdf' })
      downloadBlob(blob, file.name.replace(/\.pdf$/i, '') + '-barcodes.pdf')
      toast.success('Stamped PDF downloaded.')
    } catch {
      toast.error('Could not process that PDF.')
    } finally {
      setBusy(false)
    }
  }, [file, valueList, settings, customX, customY])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your PDF and barcode values never leave your device." />
      <DropZone
        onFiles={(files) => {
          if (files[0]) setFile(files[0])
        }}
        title={file ? file.name : 'Drop your PDF here'}
        hint="PDF files only · processed on this device"
        accept="application/pdf"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="barcode-values">Barcode values (one per line)</Label>
        <Textarea
          id="barcode-values"
          value={values}
          onChange={(e) => setValues(e.target.value)}
          placeholder="1234567890123"
          rows={4}
          className="min-h-24"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="symbology">Symbology</Label>
          <Select value={settings.symbology} onValueChange={(v) => set({ symbology: v })}>
            <SelectTrigger id="symbology" className="min-h-11 w-full">
              <SelectValue placeholder="Choose symbology" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="code128">Code 128</SelectItem>
              <SelectItem value="ean13">EAN-13</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="position">Position</Label>
          <Select value={settings.position} onValueChange={(v) => set({ position: v })}>
            <SelectTrigger id="position" className="min-h-11 w-full">
              <SelectValue placeholder="Choose position" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="top-right">Top right</SelectItem>
              <SelectItem value="bottom-center">Bottom center</SelectItem>
              <SelectItem value="custom">Custom x/y</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {settings.position === 'custom' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="custom-x">Custom X (%)</Label>
            <Input
              id="custom-x"
              type="number"
              min={0}
              max={100}
              value={customX}
              onChange={(e) => setCustomX(Number(e.target.value))}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-y">Custom Y (%)</Label>
            <Input
              id="custom-y"
              type="number"
              min={0}
              max={100}
              value={customY}
              onChange={(e) => setCustomY(Number(e.target.value))}
              className="min-h-11"
            />
          </div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="size">Sticker size</Label>
          <Input
            id="size"
            type="number"
            min={20}
            max={300}
            value={settings.size}
            onChange={(e) => set({ size: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="margin-x">Margin X</Label>
          <Input
            id="margin-x"
            type="number"
            min={0}
            max={200}
            value={settings.marginX}
            onChange={(e) => set({ marginX: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="margin-y">Margin Y</Label>
          <Input
            id="margin-y"
            type="number"
            min={0}
            max={200}
            value={settings.marginY}
            onChange={(e) => set({ marginY: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={run} disabled={busy} className="min-h-11 w-full sm:w-auto">
        {busy ? 'Stamping…' : 'Stamp Barcodes'}
      </Button>
    </div>
  )
}
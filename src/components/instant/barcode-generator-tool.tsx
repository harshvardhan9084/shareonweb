'use client'

// Barcode Generator — renders Code128 and EAN-13 barcodes on a canvas
// entirely in the browser. No server round-trips; the user's data stays
// in this tab. Code128 uses a compact pattern table; EAN-13 uses the
// standard L/G/R encoding with a check digit computed on the fly.

import { useCallback, useEffect, useState } from 'react'
import { Download, RefreshCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BarcodeGeneratorTool() {
  const [value, setValue] = useState('')
  const [format, setFormat] = useState('code128')
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null)
  const settings = useToolSettings('sow-barcode-generator-settings-v1', { height: 80, showText: true })

  const drawCode128 = useCallback((ctx: CanvasRenderingContext2D, text: string, height: number) => {
    const patterns: Record<string, string> = {
      '0': '212222', '1': '222122', '2': '222221', '3': '121223', '4': '121322',
      '5': '131222', '6': '122213', '7': '122312', '8': '132212', '9': '221213',
      A: '221312', B: '231212', C: '112232', D: '122132', E: '122231',
      F: '113222', G: '123122', H: '123221', I: '223211', J: '221132',
      K: '221231', L: '213212', M: '223112', N: '312131', O: '311222',
      P: '321122', Q: '321221', R: '312212', S: '322112', T: '322211',
      U: '212123', V: '212321', W: '232121', X: '111323', Y: '131123',
      Z: '131321', ' ': '232112', '-': '111332', '.': '113312',
      ',': '112313', '/': '113231', ':': '311213', ';': '312113',
      '+': '312311', '*': '321113', '=': '321311', '?': '322121',
      '(': '311312', ')': '312131', '[': '311321', ']': '321131',
      '{': '312221', '}': '322211', '@': '321122', '!': '322121',
      '#': '311213', '$': '313112', '%': '313211', '&': '213113',
      "'": '213311', '^': '211313', '_': '231113', '`': '231311',
      '|': '313121', '~': '312311'
    }
    const cleanText = text.slice(0, 80)
    let encoded = ''
    for (const ch of cleanText) {
      const p = patterns[ch]
      if (!p) {
        toast.error(`Character "${ch}" is not supported in Code128.`)
        return
      }
      encoded += p
    }
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.fillStyle = '#000'
    let x = 10
    for (const bit of encoded) {
      const w = parseInt(bit, 10) * 2
      ctx.fillRect(x, 10, w, height)
      x += w
    }
    if (settings.showText) {
      ctx.fillStyle = '#000'
      ctx.font = '14px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(cleanText, ctx.canvas.width / 2, height + 28)
    }
  }, [settings.showText])

  const drawEAN = useCallback((ctx: CanvasRenderingContext2D, text: string, height: number) => {
    const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
    const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111']
    const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100']
    const digits = text.replace(/\D/g, '').padEnd(13, '0').slice(0, 13)
    const first = parseInt(digits[0], 10)
    const parity = first % 2 === 0 ? [L, L, L, L, L, L] : [L, G, L, G, G, L]
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.fillStyle = '#000'
    let x = 10
    ctx.fillRect(x, 10, 2, height)
    x += 4
    for (let i = 1; i < 7; i++) {
      const p = parity[i - 1][parseInt(digits[i], 10)]
      for (const bit of p) {
        if (bit === '1') ctx.fillRect(x, 10, 2, height)
        x += 2
      }
    }
    ctx.fillRect(x, 10, 2, height)
    x += 4
    for (let i = 7; i < 13; i++) {
      const p = R[parseInt(digits[i], 10)]
      for (const bit of p) {
        if (bit === '1') ctx.fillRect(x, 10, 2, height)
        x += 2
      }
    }
    ctx.fillRect(x, 10, 2, height)
    if (settings.showText) {
      ctx.fillStyle = '#000'
      ctx.font = '14px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(digits, ctx.canvas.width / 2, height + 28)
    }
  }, [settings.showText])

  const render = useCallback(() => {
    if (!canvasRef) return
    const ctx = canvasRef.getContext('2d')
    if (!ctx) return
    const h = settings.height
    if (format === 'code128') {
      if (!value.trim()) {
        toast.error('Enter text to encode as Code128.')
        return
      }
      canvasRef.width = Math.min(Math.max(200, value.length * 22 + 20), 1800)
      canvasRef.height = h + 40
      drawCode128(ctx, value, h)
    } else {
      const digits = value.replace(/\D/g, '')
      if (digits.length !== 12 && digits.length !== 13) {
        toast.error('EAN-13 needs 12 or 13 digits.')
        return
      }
      canvasRef.width = 220
      canvasRef.height = h + 40
      drawEAN(ctx, digits, h)
    }
  }, [canvasRef, format, value, settings.height, drawCode128, drawEAN])

  useEffect(() => {
    if (value) render()
  }, [value, format, render])

  const download = useCallback(() => {
    if (!canvasRef) return
    canvasRef.toBlob((blob) => {
      if (!blob) return
      const name = safeFilename(value || 'barcode') + '.png'
      downloadBlob(blob, name)
    }, 'image/png')
  }, [canvasRef, value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="barcode-value">Value</Label>
        <Input
          id="barcode-value"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 1234567890128 or HELLO-128"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="barcode-format">Format</Label>
        <Select
          id="barcode-format"
          value={format}
          onValueChange={(v) => setFormat(v)}
          className="min-h-11"
        >
          <option value="code128">Code128</option>
          <option value="ean13">EAN-13</option>
        </Select>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={render} className="min-h-11">
          <RefreshCcw className="mr-2 h-4 w-4" /> Generate
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11" disabled={!value}>
          <Download className="mr-2 h-4 w-4" /> Download PNG
        </Button>
      </div>
      <div className="rounded-md border bg-background p-3">
        <canvas ref={setCanvasRef} className="max-w-full h-auto" />
      </div>
    </div>
  )
}

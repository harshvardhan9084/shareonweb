'use client'

// Barcode Generator — creates Code128 and EAN-13 barcodes on canvas
// for printing. Everything is rendered locally with the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'code128', height: 80, width: 2 }

const CODE128_TABLE: Record<string, [number, number]> = {
  '0': [0, 212222], '1': [1, 222122], '2': [2, 222221], '3': [3, 121223],
  '4': [4, 121322], '5': [5, 131222], '6': [6, 122213], '7': [7, 122312],
  '8': [8, 132212], '9': [9, 221213], 'A': [10, 221312], 'B': [11, 231212],
  'C': [12, 112232], 'D': [13, 112322], 'E': [14, 122312], 'F': [15, 123212],
  'G': [16, 221312], 'H': [17, 231212], 'I': [18, 212132], 'J': [19, 212231],
  'K': [20, 213122], 'L': [21, 213221], 'M': [22, 312212], 'N': [23, 321122],
  'O': [24, 321221], 'P': [25, 322121], 'Q': [26, 211223], 'R': [27, 211322],
  'S': [28, 212123], 'T': [29, 212321], 'U': [30, 213122], 'V': [31, 213221],
  'W': [32, 312122], 'X': [33, 312221], 'Y': [34, 321212], 'Z': [35, 321221],
  ' ': [36, 212123], '!': [37, 212321], '"': [38, 213122], '#': [39, 213221],
  '$': [40, 312122], '%': [41, 312221], '&': [42, 321212], "'": [43, 321221],
  '(': [44, 322121], ')': [45, 211223], '*': [46, 211322], '+': [47, 212123],
  ',': [48, 212321], '-': [49, 213122], '.': [50, 213221], '/': [51, 312122],
  ':': [52, 312221], ';': [53, 321212], '<': [54, 321221], '=': [55, 322121],
  '>': [56, 211223], '?': [57, 211322], '@': [58, 212123], '[': [59, 212321],
  '\\': [60, 213122], ']': [61, 213221], '^': [62, 312122], '_': [63, 312221],
  '`': [64, 321212], 'a': [65, 321221], 'b': [66, 322121], 'c': [67, 211223],
  'd': [68, 211322], 'e': [69, 212123], 'f': [70, 212321], 'g': [71, 213122],
  'h': [72, 213221], 'i': [73, 312122], 'j': [74, 312221], 'k': [75, 321212],
  'l': [76, 321221], 'm': [77, 322121], 'n': [78, 211223], 'o': [79, 211322],
  'p': [80, 212123], 'q': [81, 212321], 'r': [82, 213122], 's': [83, 213221],
  't': [84, 312122], 'u': [85, 312221], 'v': [86, 321212], 'w': [87, 321221],
  'x': [88, 322121], 'y': [89, 211223], 'z': [90, 211322], '{': [91, 212123],
  '|': [92, 212321], '}': [93, 213122], '~': [94, 213221],
}

const CODE128_START = [103, 106, 105]
const CODE128_STOP = 106
const CODE128_STOP_PATTERN = '2331112'

function code128Patterns(text: string): string {
  const chars = text.split('')
  let startCode = 103
  let encoded = ''
  let checksum = startCode
  let weight = 1

  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    const entry = CODE128_TABLE[c]
    if (!entry) return ''
    const [code, pattern] = entry
    encoded += pattern.toString()
    checksum += code * weight
    weight++
  }

  const checkDigit = checksum % 103
  const checkPattern = CODE128_TABLE[String.fromCharCode(32 + checkDigit)]?.[1] ?? '212222'
  return startCode.toString() + encoded + checkPattern + CODE128_STOP_PATTERN
}

function ean13Patterns(text: string): string {
  if (!/^\d{12}$/.test(text)) return ''
  const digits = text.split('').map(Number)
  const first = digits[0]
  const rest = digits.slice(1)
  const leftParity = [
    [0, 0, 0, 0, 0, 0],
    [0, 1, 0, 1, 1, 1],
    [0, 1, 1, 0, 1, 1],
    [0, 1, 1, 1, 0, 1],
    [1, 0, 0, 1, 1, 1],
    [1, 1, 0, 0, 1, 1],
    [1, 1, 1, 0, 0, 1],
    [1, 0, 1, 0, 1, 1],
    [1, 0, 1, 1, 0, 1],
    [1, 1, 0, 1, 0, 1],
  ]
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
  const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111']
  const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100']
  const parity = leftParity[first]
  let out = '101'
  for (let i = 0; i < 6; i++) {
    out += parity[i] === 0 ? L[rest[i]] : G[rest[i]]
  }
  out += '01010'
  for (let i = 6; i < 12; i++) {
    out += R[rest[i]]
  }
  out += '101'
  return out
}

function renderBarcode(
  canvas: HTMLCanvasElement,
  pattern: string,
  height: number,
  width: number,
  label: string
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const totalWidth = pattern.length * width
  canvas.width = totalWidth + 40
  canvas.height = height + 40
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000000'
  let x = 20
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '1') {
      ctx.fillRect(x, 10, width, height)
    }
    x += width
  }
  ctx.font = '14px monospace'
  ctx.fillStyle = '#000000'
  ctx.textAlign = 'center'
  ctx.fillText(label, canvas.width / 2, height + 28)
}

export function BarcodeGeneratorTool() {
  const [value, setValue] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('barcode-generator', DEFAULTS)

  const generate = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let pattern = ''
    let label = value
    if (settings.format === 'code128') {
      pattern = code128Patterns(value)
      if (!pattern) {
        toast.error('Code128 supports ASCII characters only.')
        return
      }
    } else {
      if (!/^\d{12}$/.test(value)) {
        toast.error('EAN-13 needs exactly 12 digits.')
        return
      }
      pattern = ean13Patterns(value)
      label = value
    }
    renderBarcode(canvas, pattern, settings.height, settings.width, label)
  }, [value, settings])

  useEffect(() => {
    if (value) generate()
  }, [value, settings.height, settings.width, settings.format, generate])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) { toast.error('Generate a barcode first.'); return }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `barcode-${settings.format}.png`)
    }, 'image/png')
  }, [settings.format])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your barcode never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="barcode-input">Data</Label>
        <Input
          id="barcode-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. ABC-123 or 123456789012"
          className="min-h-11"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="format-select">Format</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
            <SelectTrigger id="format-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="code128">Code128</SelectItem>
              <SelectItem value="ean13">EAN-13</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="height-select">Height (px)</Label>
          <Select value={settings.height.toString()} onValueChange={(v) => set({ height: Number(v) })}>
            <SelectTrigger id="height-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="60">60</SelectItem>
              <SelectItem value="80">80</SelectItem>
              <SelectItem value="100">100</SelectItem>
              <SelectItem value="120">120</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="width-select">Bar width (px)</Label>
          <Select value={settings.width.toString()} onValueChange={(v) => set({ width: Number(v) })}>
            <SelectTrigger id="width-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="rounded-md border bg-background p-4">
        <canvas ref={canvasRef} className="mx-auto max-w-full" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11 flex-1 sm:flex-none">
          Generate
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 flex-1 sm:flex-none">
          Download PNG
        </Button>
        <Button
          variant="outline"
          onClick={() => copyWithFeedback(value)}
          className="min-h-11 flex-1 sm:flex-none"
        >
          Copy data
        </Button>
        <TwoStepClear
          question="Clear the barcode data?"
          onErase={() => { setValue('') }}
        />
      </div>
    </div>
  )
}
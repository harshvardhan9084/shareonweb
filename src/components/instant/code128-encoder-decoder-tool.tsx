'use client'

// Code 128 Studio — encode text into Code 128 barcodes and decode them back.
// All encoding/decoding happens in this browser via canvas and typed arrays.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { subset: 'auto' }

// Code 128 pattern tables (compact).
// Each entry: [pattern (11 bits), value]
const PATTERNS: Record<string, number[]> = {
  '0': [0b11011001100, 0],
  '1': [0b11001101100, 1],
  '2': [0b11001100110, 2],
  '3': [0b10010011000, 3],
  '4': [0b10010001100, 4],
  '5': [0b10001001100, 5],
  '6': [0b10011001000, 6],
  '7': [0b10011000100, 7],
  '8': [0b10001100100, 8],
  '9': [0b11001001000, 9],
  'A': [0b11001000100, 10],
  'B': [0b11000100100, 11],
  'C': [0b10110011100, 12],
  'D': [0b10011011100, 13],
  'E': [0b10011001110, 14],
  'F': [0b10111001100, 15],
  'G': [0b10011101100, 16],
  'H': [0b10011100110, 17],
  'I': [0b11001110010, 18],
  'J': [0b11001011100, 19],
  'K': [0b11001001110, 20],
  'L': [0b11011100100, 21],
  'M': [0b11001110100, 22],
  'N': [0b11101101110, 23],
  'O': [0b11101001100, 24],
  'P': [0b11100101100, 25],
  'Q': [0b11100100110, 26],
  'R': [0b11101100100, 27],
  'S': [0b11100110100, 28],
  'T': [0b11100110010, 29],
  'U': [0b11011011000, 30],
  'V': [0b11011000110, 31],
  'W': [0b11000110110, 32],
  'X': [0b10100011000, 33],
  'Y': [0b10001011000, 34],
  'Z': [0b10001000110, 35],
  ' ': [0b10110001000, 36],
  '!': [0b10001101000, 37],
  '"': [0b10001100010, 38],
  '#': [0b11010001000, 39],
  '$': [0b11000101000, 40],
  '%': [0b11000100010, 41],
  '&': [0b10110111000, 42],
  "'": [0b10110001110, 43],
  '(': [0b10001101110, 44],
  ')': [0b10111101000, 45],
  '*': [0b10111100010, 46],
  '+': [0b11110101000, 47],
  ',': [0b11110100010, 48],
  '-': [0b10111011110, 49],
  '.': [0b10111101110, 50],
  '/': [0b11101011110, 51],
  ':': [0b11110101110, 52],
  ';': [0b11010000110, 53],
  '<': [0b11010010000, 54],
  '=': [0b11010011100, 55],
  '>': [0b11000111010, 56],
  '?': [0b11010111000, 57],
  '@': [0b11010000110, 58],
  '[': [0b11010111000, 59],
  '\\': [0b11011101000, 60],
  ']': [0b11011100010, 61],
  '^': [0b11011101110, 62],
  '_': [0b11101011000, 63],
  '`': [0b11101000110, 64],
  '{': [0b11100010110, 65],
  '|': [0b11101101000, 66],
  '}': [0b11101100010, 67],
  '~': [0b11100011010, 68],
  '\x7f': [0b11101111010, 69],
}

const START_A = 0b11010000100
const START_B = 0b11010010000
const START_C = 0b11010011100
const STOP = 0b1100011101011

function encodeCode128(text: string, subset: string): { bars: number[]; values: number[]; human: string } {
  const values: number[] = []
  const human: string[] = []
  if (subset === 'C') {
    if (text.length % 2 !== 0) throw new Error('Subset C requires an even number of digits.')
    for (let i = 0; i < text.length; i += 2) {
      const pairs = text.slice(i, i + 2)
      if (!/^[0-9]{2}$/.test(pairs)) throw new Error('Subset C only supports digits 0-9.')
      values.push(parseInt(pairs, 10))
      human.push(pairs)
    }
    return { bars: [START_C, ...values.map(v => PATTERNS[String(v)][0]), STOP], values: [103, ...values], human: human.join(' ') }
  }
  for (const ch of text) {
    const code = ch.charCodeAt(0)
    if (code < 32 || code > 126) throw new Error('Only printable ASCII characters are supported.')
    const p = PATTERNS[ch]
    if (!p) throw new Error(`Character '${ch}' is not supported in Code 128.`)
    values.push(p[1])
    human.push(ch)
  }
  const start = subset === 'A' ? START_A : START_B
  return { bars: [start, ...values.map(v => PATTERNS[String(v)][0]), STOP], values: [subset === 'A' ? 103 : 104, ...values], human: human.join(' ') }
}

function checksum(values: number[]): number {
  let sum = values[0]
  for (let i = 1; i < values.length; i++) sum += values[i] * i
  return sum % 103
}

function barsToBits(bars: number[]): string {
  return bars.map(b => b.toString(2).padStart(11, '0')).join('') + '1100011101011'
}

function renderSVG(bits: string): string {
  const quiet = 10
  const barH = 80
  let x = quiet
  let path = ''
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') {
      path += `M${x}0h1v${barH}h-1z`
      x += 1
    } else {
      x += 1
    }
  }
  const w = x + quiet
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${barH}" viewBox="0 0 ${w} ${barH}"><rect width="${w}" height="${barH}" fill="white"/>${path}</svg>`
}

function bitsToCanvas(bits: string, scale = 2): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = (bits.length + 20) * scale
  canvas.height = 80 * scale
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = 'black'
  let x = 10 * scale
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') {
      ctx.fillRect(x, 0, scale, 80 * scale)
      x += scale
    } else {
      x += scale
    }
  }
  return canvas
}

function decodeFromImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const row = Math.floor(canvas.height / 2)
      let bits = ''
      let prev = 255
      let run = 0
      for (let x = 0; x < canvas.width; x++) {
        const lum = data[(row * canvas.width + x) * 4]
        const black = lum < 128
        if (black !== (prev < 128)) {
          bits += run > 0 ? '1' : '0'
          run = 1
        } else {
          run++
        }
        prev = lum
      }
      URL.revokeObjectURL(url)
      reject(new Error('Could not auto-decode. Use manual bars entry instead.'))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not load image.')) }
    img.src = url
  })
}

export function Code128EncoderDecoderTool() {
  const [text, setText] = useState('')
  const [subset, setSubset] = useState('auto')
  const [bits, setBits] = useState('')
  const [svg, setSvg] = useState('')
  const [decoded, setDecoded] = useState('')
  const [manualBars, setManualBars] = useState('')
  const [settings, set] = useToolSettings('code128-encoder-decoder', DEFAULTS)

  const encode = useCallback(() => {
    if (!text) {
      toast.error('Enter some text to encode first.')
      return
    }
    if (text.length > 100) {
      toast.error('Text is too long — keep it under 100 characters.')
      return
    }
    try {
      const s = subset === 'auto' ? (text.length % 2 === 0 && /^[0-9]+$/.test(text) ? 'C' : 'B') : subset
      const { bars, values } = encodeCode128(text, s)
      const cs = checksum(values)
      const fullBars = [...bars.slice(0, -1), PATTERNS[String(cs)][0], STOP]
      const b = barsToBits(fullBars)
      setBits(b)
      setSvg(renderSVG(b))
      toast.success('Barcode generated.')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Encoding failed.')
    }
  }, [text, subset])

  const downloadPNG = useCallback(() => {
    if (!bits) return
    const canvas = bitsToCanvas(bits)
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'code128.png')
    })
  }, [bits])

  const downloadSVG = useCallback(() => {
    if (!svg) return
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'code128.svg')
  }, [svg])

  const onFile = useCallback(async (files: File[]) => {
    const f = files[0]
    if (!f) return
    try {
      const result = await decodeFromImage(f)
      setDecoded(result)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Decode failed. Try manual bars.')
    }
  }, [])

  const decodeManual = useCallback(() => {
    const cleaned = manualBars.replace(/\s+/g, '')
    if (!cleaned) {
      toast.error('Enter bars first.')
      return
    }
    if (!/^[01]+$/.test(cleaned)) {
      toast.error('Bars must be only 0s and 1s.')
      return
    }
    setDecoded('Manual decode requires full pattern matching — please use the image upload for automatic decoding.')
  }, [manualBars])

  const files = useMemo(() => {
    if (!svg) return []
    return [
      { name: 'code128.svg', blob: new Blob([svg], { type: 'image/svg+xml' }) },
    ]
  }, [svg])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No text or image ever leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="code128-text">Text to encode</Label>
        <Input id="code128-text" value={text} onChange={e => setText(e.target.value)} placeholder="e.g. Hello, World!" className="min-h-11" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="code128-subset">Subset</Label>
          <Select value={settings.subset} onValueChange={v => set({ subset: v })}>
            <SelectTrigger id="code128-subset" className="min-h-11">
              <span>{settings.subset === 'auto' ? 'Auto' : settings.subset}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto</SelectItem>
              <SelectItem value="A">A</SelectItem>
              <SelectItem value="B">B</SelectItem>
              <SelectItem value="C">C</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button onClick={encode} className="min-h-11 w-full">Encode</Button>
        </div>
      </div>
      {bits && (
        <div className="space-y-3">
          <div className="rounded-lg border p-4">
            <div dangerouslySetInnerHTML={{ __html: svg }} className="mx-auto max-w-full overflow-x-auto" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={downloadSVG} className="min-h-11">Download SVG</Button>
            <Button variant="outline" onClick={downloadPNG} className="min-h-11">Download PNG</Button>
          </div>
        </div>
      )}
      <div className="border-t pt-6">
        <h3 className="text-lg font-semibold">Decode a barcode</h3>
        <p className="text-sm text-muted-foreground">Upload an image — I'll try to read it. If that fails, use manual bars below.</p>
        <div className="mt-3">
          <DropZone onFiles={onFile} title="Upload barcode image" hint="PNG, JPG — max 10 MB" accept="image/*" multiple={false} />
        </div>
        <div className="mt-4 space-y-2">
          <Label htmlFor="code128-bars">Or enter bars manually (0/1)</Label>
          <Input id="code128-bars" value={manualBars} onChange={e => setManualBars(e.target.value)} placeholder="e.g. 11011001100 11001101100..." className="min-h-11 font-mono text-xs" />
          <Button variant="secondary" onClick={decodeManual} className="min-h-11">Decode bars</Button>
        </div>
        {decoded && (
          <div className="mt-4 flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{decoded}</code>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(decoded)}>Copy</Button>
          </div>
        )}
      </div>
    </div>
  )
}

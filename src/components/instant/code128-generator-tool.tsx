'use client'

// Code 128 Generator — encodes text into a Code 128 barcode (subsets A/B/C
// auto-selected) with live SVG preview, height/module width/quiet zone controls,
// and copy/download output. All rendering happens on-device via Canvas.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { height: 80, moduleWidth: 2, quietZone: 10 }

const CODE128_TABLE = [
  { code: 0, pattern: '11011001100' }, { code: 1, pattern: '11001101100' },
  { code: 2, pattern: '11001100110' }, { code: 3, pattern: '10010011000' },
  { code: 4, pattern: '10010001100' }, { code: 5, pattern: '10001001100' },
  { code: 6, pattern: '10011001000' }, { code: 7, pattern: '10011000100' },
  { code: 8, pattern: '10001100100' }, { code: 9, pattern: '11001001000' },
  { code: 10, pattern: '11001000100' }, { code: 11, pattern: '11000100100' },
  { code: 12, pattern: '10110011100' }, { code: 13, pattern: '10011011100' },
  { code: 14, pattern: '10011001110' }, { code: 15, pattern: '10111001100' },
  { code: 16, pattern: '10011101100' }, { code: 17, pattern: '10011100110' },
  { code: 18, pattern: '11001110010' }, { code: 19, pattern: '11001011100' },
  { code: 20, pattern: '11001001110' }, { code: 21, pattern: '11011100100' },
  { code: 22, pattern: '11001110100' }, { code: 23, pattern: '11101101110' },
  { code: 24, pattern: '11101001100' }, { code: 25, pattern: '11100101100' },
  { code: 26, pattern: '11100100110' }, { code: 27, pattern: '11101100100' },
  { code: 28, pattern: '11100110100' }, { code: 29, pattern: '11100110010' },
  { code: 30, pattern: '11011011000' }, { code: 31, pattern: '11011000110' },
  { code: 32, pattern: '11000110110' }, { code: 33, pattern: '10100011000' },
  { code: 34, pattern: '10001011000' }, { code: 35, pattern: '10001000110' },
  { code: 36, pattern: '10110001000' }, { code: 37, pattern: '10001101000' },
  { code: 38, pattern: '10001100010' }, { code: 39, pattern: '11010001000' },
  { code: 40, pattern: '11000101000' }, { code: 41, pattern: '11000100010' },
  { code: 42, pattern: '10110111000' }, { code: 43, pattern: '10110001110' },
  { code: 44, pattern: '10001101110' }, { code: 45, pattern: '10111011000' },
  { code: 46, pattern: '10111000110' }, { code: 47, pattern: '10001110110' },
  { code: 48, pattern: '11101110110' }, { code: 49, pattern: '11010001110' },
  { code: 50, pattern: '11000101110' }, { code: 51, pattern: '11011101000' },
  { code: 52, pattern: '11011100010' }, { code: 53, pattern: '11011101110' },
  { code: 54, pattern: '11101011000' }, { code: 55, pattern: '11101000110' },
  { code: 56, pattern: '11100010110' }, { code: 57, pattern: '11101101000' },
  { code: 58, pattern: '11101100010' }, { code: 59, pattern: '11100011010' },
  { code: 60, pattern: '11101111010' }, { code: 61, pattern: '11001000010' },
  { code: 62, pattern: '11110001010' }, { code: 63, pattern: '10100110000' },
  { code: 64, pattern: '10100001100' }, { code: 65, pattern: '10010110000' },
  { code: 66, pattern: '10010000110' }, { code: 67, pattern: '10000101100' },
  { code: 68, pattern: '10000100110' }, { code: 69, pattern: '10110010000' },
  { code: 70, pattern: '10110000100' }, { code: 71, pattern: '10011010000' },
  { code: 72, pattern: '10011000100' }, { code: 73, pattern: '10000110100' },
  { code: 74, pattern: '10000110010' }, { code: 75, pattern: '11000010010' },
  { code: 76, pattern: '11001010000' }, { code: 77, pattern: '11110111010' },
  { code: 78, pattern: '11000010100' }, { code: 79, pattern: '10001111010' },
  { code: 80, pattern: '10100111100' }, { code: 81, pattern: '10010111100' },
  { code: 82, pattern: '10010011110' }, { code: 83, pattern: '10111100100' },
  { code: 84, pattern: '10011110100' }, { code: 85, pattern: '10011110010' },
  { code: 86, pattern: '11110100100' }, { code: 87, pattern: '11110010100' },
  { code: 88, pattern: '11110010010' }, { code: 89, pattern: '11011011110' },
  { code: 90, pattern: '11011110110' }, { code: 91, pattern: '11110110110' },
  { code: 92, pattern: '10101111000' }, { code: 93, pattern: '10100011110' },
  { code: 94, pattern: '10001011110' }, { code: 95, pattern: '10111101000' },
  { code: 96, pattern: '10011101000' }, { code: 97, pattern: '10011100010' },
  { code: 98, pattern: '11110101000' }, { code: 99, pattern: '11110001000' },
  { code: 100, pattern: '11110000010' }, { code: 101, pattern: '11101111000' },
  { code: 102, pattern: '11100011110' }, { code: 103, pattern: '11010011100' },
  { code: 104, pattern: '11010011100' }, { code: 105, pattern: '11010011100' },
  { code: 106, pattern: '11000111010' },
]

const START_B = 104
const START_A = 103
const START_C = 105
const STOP = 106
const SHIFT = 98
const CODE_C = 99
const CODE_B = 100
const CODE_A = 101

function getCharValue(ch: string): number | null {
  const cp = ch.charCodeAt(0)
  if (cp >= 32 && cp <= 126) return cp - 32
  return null
}

function encodeText(input: string): { bars: string; subset: string } | null {
  const chars = input.split('')
  const values: number[] = []
  for (const ch of chars) {
    const v = getCharValue(ch)
    if (v === null) return null
    values.push(v)
  }

  // Auto-select subset: if all digits and even count, use C; else B (with A fallback for control chars — we only support printable, so B is fine).
  const allDigits = /^\d+$/.test(input)
  let subset = 'B'
  let startCode = START_B
  const encoded: number[] = []

  if (allDigits && input.length >= 2 && input.length % 2 === 0) {
    subset = 'C'
    startCode = START_C
    for (let i = 0; i < input.length; i += 2) {
      const pair = input.substring(i, i + 2)
      encoded.push(parseInt(pair, 10))
    }
  } else {
    // Use B; if any char is below space, we'd need A, but we only accept printable 32-126.
    for (const v of values) {
      encoded.push(v)
    }
  }

  const all = [startCode, ...encoded]
  let checksum = startCode
  for (let i = 1; i < all.length; i++) {
    checksum += all[i] * i
  }
  checksum %= 103
  all.push(checksum)
  all.push(STOP)

  let bars = ''
  for (const c of all) {
    const entry = CODE128_TABLE.find((e) => e.code === c)
    if (entry) bars += entry.pattern
  }

  return { bars, subset }
}

function barsToSvg(bars: string, width: number, height: number, quiet: number): string {
  const moduleCount = bars.length
  const totalWidth = moduleCount * width + quiet * 2 * width
  const totalHeight = height + quiet * 2
  let rects = ''
  for (let i = 0; i < moduleCount; i++) {
    if (bars[i] === '1') {
      const x = quiet * width + i * width
      rects += `<rect x="${x}" y="${quiet}" width="${width}" height="${height}" fill="black" />`
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${totalHeight}" viewBox="0 0 ${totalWidth} ${totalHeight}">`
    + `<rect width="${totalWidth}" height="${totalHeight}" fill="white" />`
    + rects + `</svg>`
}

async function svgToPng(svg: string, width: number, height: number): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const img = new Image()
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('SVG load failed'))
    img.src = url
  })
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)
  URL.revokeObjectURL(url)
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
}

export function Code128GeneratorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('code128-generator', DEFAULTS)
  const [svg, setSvg] = useState<string>('')
  const [subset, setSubset] = useState('')

  const encoded = useMemo(() => (text ? encodeText(text) : null), [text])

  const generate = useCallback(() => {
    if (!text) {
      toast.error('Enter some text first.')
      return
    }
    const result = encodeText(text)
    if (!result) {
      toast.error('Invalid character — Code 128 supports printable ASCII (32–126).')
      return
    }
    const s = barsToSvg(result.bars, settings.moduleWidth, settings.height, settings.quietZone)
    setSvg(s)
    setSubset(result.subset)
  }, [text, settings])

  const downloadPng = useCallback(async () => {
    if (!svg) return
    const width = parseInt(svg.match(/width="(\d+)"/)?.[1] ?? '0', 10)
    const height = parseInt(svg.match(/height="(\d+)"/)?.[1] ?? '0', 10)
    const blob = await svgToPng(svg, width, height)
    downloadBlob(blob, 'code128.png')
  }, [svg])

  const copySvg = useCallback(() => {
    if (!svg) return
    copyWithFeedback(svg)
  }, [svg])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All barcode math and rendering happen in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="code128-input">Text to encode</Label>
        <Input
          id="code128-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. ABC-123"
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="code128-height">Height (px)</Label>
          <Input
            id="code128-height"
            type="number"
            min={20}
            max={300}
            value={settings.height}
            onChange={(e) => set({ height: parseInt(e.target.value, 10) || 80 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="code128-module">Module width (px)</Label>
          <Input
            id="code128-module"
            type="number"
            min={1}
            max={10}
            step={0.5}
            value={settings.moduleWidth}
            onChange={(e) => set({ moduleWidth: parseFloat(e.target.value) || 2 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="code128-quiet">Quiet zone (modules)</Label>
          <Input
            id="code128-quiet"
            type="number"
            min={0}
            max={20}
            value={settings.quietZone}
            onChange={(e) => set({ quietZone: parseInt(e.target.value, 10) || 10 })}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate</Button>
        <TwoStepClear
          question="Clear the generated barcode?"
          onErase={() => { setText(''); setSvg(''); setSubset('') }}
        />
      </div>
      {encoded === null && text && (
        <p className="text-sm text-destructive">Invalid character — Code 128 supports printable ASCII (32–126).</p>
      )}
      {svg && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Subset: <strong>{subset}</strong></span>
            <span className="text-sm text-muted-foreground">SVG size: {formatBytes(new Blob([svg]).size)}</span>
          </div>
          <div className="overflow-x-auto rounded-md border border-border bg-background p-4">
            <div dangerouslySetInnerHTML={{ __html: svg }} className="mx-auto" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={copySvg}>Copy SVG</Button>
            <Button variant="outline" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
          </div>
        </div>
      )}
    </div>
  )
}
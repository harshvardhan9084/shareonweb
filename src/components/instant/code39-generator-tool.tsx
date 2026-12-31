'use client'

// Code39 Generator — renders Code39 barcodes for inventory labels.
// Everything runs in this tab with the Canvas API; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { height: 80, width: 2, format: 'png' }

const CHAR_MAP: Record<string, string> = {
  '0': 'n n n w w n w n w', '1': 'w n w n n w w n w',
  '2': 'n w w n n w w n w', '3': 'w w w n n n w n w',
  '4': 'n n w w n w w n w', '5': 'w n w w n n w n w',
  '6': 'n w w w n n w n w', '7': 'n n n w w w w n w',
  '8': 'w n n w w n w n w', '9': 'n w n w w n w n w',
  'A': 'w n n n w w n w w', 'B': 'n w n n w w n w w',
  'C': 'w w n n n w n w w', 'D': 'n n w n w w n w w',
  'E': 'w n w n n w n w w', 'F': 'n w w n n w n w w',
  'G': 'n n n w w w n w w', 'H': 'w n n w w n n w w',
  'I': 'n w n w w n n w w', 'J': 'n n w w w n n w w',
  'K': 'w n n n w w w n w', 'L': 'n w n n w w w n w',
  'M': 'w w n n n w w n w', 'N': 'n n w n w w w n w',
  'O': 'w n w n n w w n w', 'P': 'n w w n n w w n w',
  'Q': 'n n n w w w w n w', 'R': 'w n n w w n w n w',
  'S': 'n w n w w n w n w', 'T': 'n n w w w n w n w',
  'U': 'w w n n w n n w w', 'V': 'n w w n w n n w w',
  'W': 'w w w n n n n w w', 'X': 'n n w w w n n w w',
  'Y': 'w n w w n n n w w', 'Z': 'n w w w n n n w w',
  '-': 'w n n n w n w w w', '.': 'n w n n w n w w w',
  ' ': 'n n w n w n w w w', '$': 'w n w n w n w n w',
  '/': 'w n w n n w w n w', '+': 'w n n w w n w n w',
  '%': 'n w w n w n w n w', '*': 'n w n w w n w n w'
}

const VALID = new Set(Object.keys(CHAR_MAP))

function encodeCode39(text: string): string[] | null {
  const upper = text.toUpperCase()
  for (const ch of upper) {
    if (!VALID.has(ch)) return null
  }
  const encoded = ['*']
  for (const ch of upper) encoded.push(ch)
  encoded.push('*')
  return encoded
}

function renderBarcode(encoded: string[], height: number, width: number): string {
  const bars: string[] = []
  encoded.forEach((ch, i) => {
    const pattern = CHAR_MAP[ch].split(' ')
    pattern.forEach((bit, j) => {
      const isBar = j % 2 === 0
      if (isBar) {
        bars.push(`<rect x="${(i * 12 + j) * width}" y="0" width="${width * (bit === 'w' ? 3 : 1)}" height="${height}" fill="black" />`)
      }
    })
  })
  const totalWidth = encoded.length * 12 * width
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${height}" viewBox="0 0 ${totalWidth} ${height}">${bars.join('')}</svg>`
}

function svgToBlob(svg: string): Blob {
  return new Blob([svg], { type: 'image/svg+xml' })
}

export function Code39GeneratorTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('code39-generator', DEFAULTS)

  const encoded = useMemo(() => encodeCode39(value), [value])
  const svg = useMemo(() => {
    if (!encoded) return ''
    return renderBarcode(encoded, settings.height, settings.width)
  }, [encoded, settings.height, settings.width])

  const download = useCallback(() => {
    if (!encoded) {
      toast.error('Enter valid Code39 characters (A-Z, 0-9, - . space $ / + %).')
      return
    }
    const filename = `code39-${value.replace(/\s+/g, '-').toLowerCase() || 'barcode'}.${settings.format}`
    if (settings.format === 'svg') {
      downloadBlob(svgToBlob(svg), filename)
    } else {
      const canvas = document.createElement('canvas')
      const img = new Image()
      const svgBlob = svgToBlob(svg)
      const url = URL.createObjectURL(svgBlob)
      img.onload = () => {
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0)
        URL.revokeObjectURL(url)
        canvas.toBlob((blob) => {
          if (blob) downloadBlob(blob, filename)
        }, 'image/png')
      }
      img.src = url
    }
  }, [encoded, value, settings.format, svg])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your text never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="code39-input">Text to encode</Label>
        <Input
          id="code39-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. INV-1234"
          className="min-h-11 font-mono"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Bar height (px)</Label>
          <Slider
            value={[settings.height]}
            onValueChange={(v) => set({ height: v[0] })}
            min={40}
            max={200}
            step={4}
            className="py-4"
          />
          <p className="text-sm text-muted-foreground">{settings.height}px</p>
        </div>
        <div className="space-y-2">
          <Label>Bar width (px)</Label>
          <Slider
            value={[settings.width]}
            onValueChange={(v) => set({ width: v[0] })}
            min={1}
            max={4}
            step={1}
            className="py-4"
          />
          <p className="text-sm text-muted-foreground">{settings.width}px</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="code39-format">Download format</Label>
        <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
          <SelectTrigger id="code39-format" className="min-h-11 w-full sm:w-40">
            <SelectValue placeholder="Format" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="png">PNG</SelectItem>
            <SelectItem value="svg">SVG</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border bg-background p-4">
        {encoded ? (
          <div
            className="overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            Enter valid Code39 characters: A–Z, 0–9, – . space $ / + %.
          </p>
        )}
      </div>

      <Button onClick={download} className="min-h-11 w-full sm:w-auto">
        Download {settings.format.toUpperCase()}
      </Button>
    </div>
  )
}
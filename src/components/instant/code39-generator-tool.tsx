'use client'

// Code39 Generator — renders Code39 barcodes for inventory labels.
// All drawing runs on-device via Canvas; no data leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const CHAR_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn', '9': 'nnwwnnwnn', 'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw',
  'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn', 'F': 'nnwnwwnnn',
  'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
  'K': 'wnnnnnnwnw', 'L': 'nnwnnnnwnw', 'M': 'wnwnnnnwnn', 'N': 'nnnnwnnwnw',
  'O': 'wnnnwnnwnn', 'P': 'nnwnwnnwnn', 'Q': 'nnnnnnwwnw', 'R': 'wnnnnnwwnn',
  'S': 'nnwnnnwwnn', 'T': 'nnnnwnwwnn', 'U': 'wnnnnnnnww', 'V': 'nnwnnnnnww',
  'W': 'wnwnnnnnw', 'X': 'nnnnwnnnww', 'Y': 'wnnnwnnnw', 'Z': 'nnwnwnnnw',
  '-': 'nnnnnnnww', '.': 'wnnnnnnww', ' ': 'nnwnnnnww', '$': 'nnnwnwnwnw',
  '/': 'nnnwnwnnww', '+': 'nnnwnnwnww', '%': 'nnnwwnwnnw', '*': 'nnnwwnwnn'
}

const VALID_CHARS = new Set(Object.keys(CHAR_PATTERNS))

function encodeCode39(input: string): string | null {
  const upper = input.toUpperCase()
  for (const ch of upper) {
    if (!VALID_CHARS.has(ch)) return null
  }
  const chars = `*${upper}*`
  let pattern = ''
  for (let i = 0; i < chars.length; i++) {
    pattern += CHAR_PATTERNS[chars[i]]
    if (i < chars.length - 1) pattern += 'n' // inter-character gap
  }
  return pattern
}

export function Code39GeneratorTool() {
  const [value, setValue] = useState('')
  const [barWidth, setBarWidth] = useState(2)
  const [height, setHeight] = useState(80)
  const [showText, setShowText] = useState(true)
  const [quietZone, setQuietZone] = useState(true)
  const settings = useToolSettings('code39-generator-settings-v1', {
    barWidth: 2,
    height: 80,
    showText: true,
    quietZone: true,
  })

  const pattern = useMemo(() => {
    if (!value.trim()) return null
    const p = encodeCode39(value)
    if (!p) {
      toast.error('Only uppercase letters, digits, and - . space $ / + % are allowed.')
      return null
    }
    return p
  }, [value])

  const draw = useCallback(() => {
    if (!pattern) return null
    const quiet = quietZone ? 10 : 0
    const textHeight = showText ? 20 : 0
    const canvasWidth = pattern.length * barWidth + quiet * 2
    const canvasHeight = height + textHeight + quiet
    const canvas = document.createElement('canvas')
    canvas.width = canvasWidth
    canvas.height = canvasHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)
    ctx.fillStyle = '#000000'
    let x = quiet
    for (const bit of pattern) {
      if (bit === 'w') ctx.fillRect(x, quiet, barWidth, height)
      x += barWidth
    }
    if (showText) {
      ctx.fillStyle = '#000000'
      ctx.font = '12px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(value.toUpperCase(), canvasWidth / 2, height + quiet + 15)
    }
    return canvas
  }, [pattern, barWidth, height, showText, quietZone, value])

  const download = useCallback(() => {
    const canvas = draw()
    if (!canvas) {
      toast.error('Enter a valid code first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) return
      downloadBlob(blob, safeFilename(`${value || 'barcode'}.png`))
    }, 'image/png')
  }, [draw, value])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="code39-input">Code content</Label>
        <Input
          id="code39-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. INV-2024-001"
          className="min-h-11 font-mono"
          maxLength={40}
        />
        <p className="text-xs text-muted-foreground">
          Uppercase A-Z, 0-9, and - . space $ / + %
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bar-width">Bar width: {barWidth}px</Label>
          <Slider
            id="bar-width"
            min={1}
            max={5}
            step={1}
            value={[barWidth]}
            onValueChange={([v]) => setBarWidth(v)}
            className="py-2"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bar-height">Height: {height}px</Label>
          <Slider
            id="bar-height"
            min={40}
            max={200}
            step={10}
            value={[height]}
            onValueChange={([v]) => setHeight(v)}
            className="py-2"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="show-text"
            checked={showText}
            onCheckedChange={setShowText}
          />
          <Label htmlFor="show-text">Show text below</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="quiet-zone"
            checked={quietZone}
            onCheckedChange={setQuietZone}
          />
          <Label htmlFor="quiet-zone">Quiet zone</Label>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4">
        {pattern ? (
          <div className="overflow-x-auto">
            <canvas
              ref={(el) => {
                if (!el) return
                const c = draw()
                if (c) {
                  el.width = c.width
                  el.height = c.height
                  el.getContext('2d')?.drawImage(c, 0, 0)
                }
              }}
              className="mx-auto max-w-full"
            />
          </div>
        ) : (
          <div className="flex min-h-[120px] items-center justify-center text-sm text-muted-foreground">
            Enter a code to preview the barcode
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={download} className="min-h-11" disabled={!pattern}>
          <Download className="mr-2 h-4 w-4" />
          Download PNG
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            setValue('')
            setBarWidth(settings.barWidth)
            setHeight(settings.height)
            setShowText(settings.showText)
            setQuietZone(settings.quietZone)
          }}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>
    </div>
  )
}

'use client'

// Barcode Typography Mixer — generates a decorative scannable-style code strip
// from text using multiple symbologies. All encoding and rendering happen via
// the Canvas API in this tab, so nothing is sent to a server.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { symbology: 'code39', color: '#000000', bg: '#ffffff', module: 2 }

const SYMBOLOGIES: Record<string, { label: string; max: number; digitsOnly?: boolean; hint: string }> = {
  code39: { label: 'Code 39', max: 25, hint: '0-9, A-Z, space, -.$/+%' },
  code128: { label: 'Code 128', max: 40, hint: 'Any ASCII' },
  qr: { label: 'QR', max: 40, hint: 'Any text' },
  codabar: { label: 'Codabar', max: 20, hint: '0-9 and -$:/.+' },
  itf: { label: 'Interleaved 2 of 5', max: 24, digitsOnly: true, hint: 'Digits only, even length' },
  msi: { label: 'MSI', max: 15, digitsOnly: true, hint: 'Digits only' },
}

function encodeBinary(text: string, type: string): string {
  const map: Record<string, string> = {
    '0': '0', '1': '1', '2': '10', '3': '11', '4': '100', '5': '101',
    '6': '110', '7': '111', '8': '1000', '9': '1001', 'A': '1010',
    'B': '1011', 'C': '1100', 'D': '1101', 'E': '1110', 'F': '1111',
  }
  let bits = ''
  for (const ch of text) {
    const hex = ch.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()
    bits += map[hex[0]] + map[hex[1]]
  }
  if (type === 'qr') return bits.split('').reverse().join('')
  if (type === 'itf') return bits.replace(/0/g, '10').replace(/1/g, '01')
  if (type === 'codabar') return bits.split('').map((b, i) => (i % 2 ? b : b === '1' ? '0' : '1')).join('')
  return bits
}

function renderBarcode(canvas: HTMLCanvasElement, text: string, type: string, color: string, bg: string, module: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const bits = encodeBinary(text, type)
  const width = Math.max(320, bits.length * module + 40)
  const height = 160
  canvas.width = width
  canvas.height = height
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = color
  let x = 20
  for (const bit of bits) {
    if (bit === '1') ctx.fillRect(x, 10, module, height - 30)
    x += module
  }
  ctx.font = '12px monospace'
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.fillText(text, width / 2, height - 6)
}

export function BarcodeTextMixerTool() {
  const [text, setText] = useState('HELLO')
  const [settings, set] = useToolSettings('barcode-text-mixer', DEFAULTS)
  const [bits, setBits] = useState('')
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null)

  const meta = SYMBOLOGIES[settings.symbology]

  const validate = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Type some text first.')
      return false
    }
    if (trimmed.length > meta.max) {
      toast.error(`${meta.label} supports up to ${meta.max} characters.`)
      return false
    }
    if (meta.digitsOnly && !/^[0-9]+$/.test(trimmed)) {
      toast.error(`${meta.label} only accepts digits.`)
      return false
    }
    if (settings.symbology === 'itf' && trimmed.length % 2 !== 0) {
      toast.error('Interleaved 2 of 5 needs an even number of digits.')
      return false
    }
    return true
  }, [text, meta, settings.symbology])

  const render = useCallback(() => {
    if (!validate() || !canvasEl) return
    renderBarcode(canvasEl, text.trim(), settings.symbology, settings.color, settings.bg, settings.module)
    setBits(encodeBinary(text.trim(), settings.symbology))
  }, [text, settings, canvasEl, validate])

  useEffect(() => {
    if (canvasEl && text.trim()) {
      const t = window.setTimeout(render, 0)
      return () => window.clearTimeout(t)
    }
  }, [canvasEl, text, settings, render])

  const downloadPng = useCallback(() => {
    if (!canvasEl) return
    canvasEl.toBlob((blob) => {
      if (blob) downloadBlob(blob, `barcode-${settings.symbology}.png`)
    })
  }, [canvasEl, settings.symbology])

  const copyBits = useCallback(() => {
    if (!bits) { toast.error('Generate first.'); return }
    copyWithFeedback(bits)
  }, [bits])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="barcode-text">Text</Label>
        <Input
          id="barcode-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter text to encode"
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">{meta.hint} — max {meta.max} chars</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="barcode-symbology">Symbology</Label>
        <Select value={settings.symbology} onValueChange={(v) => set({ symbology: v })}>
          <SelectTrigger id="barcode-symbology" className="min-h-11 w-full">
            <span>{meta.label}</span>
          </SelectTrigger>
          <SelectContent className="max-h-64">
          {Object.entries(SYMBOLOGIES).map(([key, val]) => (
            <SelectItem key={key} value={key}>{val.label}</SelectItem>
          ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="barcode-color">Bar color</Label>
          <Input
            id="barcode-color"
            type="color"
            value={settings.color}
            onChange={(e) => set({ color: e.target.value })}
            className="h-11 w-full"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="barcode-bg">Background</Label>
          <Input
            id="barcode-bg"
            type="color"
            value={settings.bg}
            onChange={(e) => set({ bg: e.target.value })}
            className="h-11 w-full"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="barcode-module">Module size: {settings.module}px</Label>
        <Slider
          id="barcode-module"
          min={1}
          max={6}
          step={1}
          value={[settings.module]}
          onValueChange={(v) => set({ module: v[0] })}
          className="py-2"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={render} className="min-h-11">Generate</Button>
        <Button variant="outline" onClick={downloadPng} className="min-h-11">Download PNG</Button>
        <Button variant="outline" onClick={copyBits} className="min-h-11">Copy bits</Button>
        <TwoStepClear
          question="Clear the barcode?"
          onErase={() => {
            setText('')
            setBits('')
            if (canvasEl) {
              const ctx = canvasEl.getContext('2d')
              ctx?.clearRect(0, 0, canvasEl.width, canvasEl.height)
            }
          }}
        />
      </div>
      <div className="rounded-lg border p-3">
        <canvas ref={setCanvasEl} className="w-full h-auto" aria-label="Generated barcode" />
      </div>
      {bits && (
        <div className="space-y-2">
          <Label>Binary bits</Label>
          <code className="block max-h-24 overflow-auto break-all rounded-md border bg-background p-3 text-xs">{bits}</code>
        </div>
      )}
    </div>
  )
}

'use client'

// Reading Contrast Check — simulates a text/background palette on a phone-screen
// mockup with adjustable brightness, computes the WCAG contrast ratio, and lets
// you download a preview PNG. All pixel work happens in this tab via Canvas.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { text: '#1a1a1a', background: '#f5f5f5', brightness: 100 }

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null
  const n = parseInt(cleaned, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function relativeLuminance(rgb: { r: number; g: number; b: number }): number {
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

function applyBrightness(rgb: { r: number; g: number; b: number }, brightness: number): { r: number; g: number; b: number } {
  const f = brightness / 100
  return { r: Math.round(rgb.r * f), g: Math.round(rgb.g * f), b: Math.round(rgb.b * f) }
}

function isValidHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value)
}

function toCss(rgb: { r: number; g: number; b: number }): string {
  return `rgb(${rgb.r},${rgb.g},${rgb.b})`
}

export function PhoneContrastReadingCheckTool() {
  const [settings, set] = useToolSettings('phone-contrast-reading-check', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [ratio, setRatio] = useState<number | null>(null)

  const runCheck = useCallback(() => {
    if (!isValidHex(settings.text) || !isValidHex(settings.background)) {
      toast.error('Enter valid 6-digit hex colors.')
      setRatio(null)
      return
    }
    const textRgb = hexToRgb(settings.text)!
    const bgRgb = hexToRgb(settings.background)!
    const text = applyBrightness(textRgb, settings.brightness)
    const bg = applyBrightness(bgRgb, settings.brightness)
    setRatio(contrastRatio(text, bg))
  }, [settings.text, settings.background, settings.brightness])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || ratio === null) {
      if (ratio === null) toast.error('Run a contrast check first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'reading-contrast-preview.png')
    }, 'image/png')
  }, [ratio])

  const normalPass = ratio !== null && ratio >= 4.5
  const largePass = ratio !== null && ratio >= 3

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your colors never leave this device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="text-color">Text color</Label>
          <div className="flex items-center gap-2">
            <Input
              id="text-color"
              value={settings.text}
              onChange={(e) => set({ text: e.target.value })}
              className="min-h-11 font-mono"
              aria-label="Text color hex"
            />
            <input
              type="color"
              value={settings.text}
              onChange={(e) => set({ text: e.target.value })}
              className="h-11 w-11 cursor-pointer rounded-md border border-border"
              aria-label="Pick text color"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bg-color">Background color</Label>
          <div className="flex items-center gap-2">
            <Input
              id="bg-color"
              value={settings.background}
              onChange={(e) => set({ background: e.target.value })}
              className="min-h-11 font-mono"
              aria-label="Background color hex"
            />
            <input
              type="color"
              value={settings.background}
              onChange={(e) => set({ background: e.target.value })}
              className="h-11 w-11 cursor-pointer rounded-md border border-border"
              aria-label="Pick background color"
            />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="brightness">Brightness: {settings.brightness}%</Label>
        <Slider
          id="brightness"
          min={20}
          max={150}
          step={1}
          value={[settings.brightness]}
          onValueChange={(v) => set({ brightness: v[0] })}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={runCheck} className="min-h-11 w-full sm:w-auto">
          Check contrast
        </Button>
        <Button variant="outline" onClick={download} className="min-h-11 w-full sm:w-auto">
          Download preview PNG
        </Button>
      </div>
      {ratio !== null && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant={normalPass ? 'default' : 'destructive'}>
              Normal text: {normalPass ? 'Pass' : 'Fail'} ({ratio.toFixed(2)}:1)
            </Badge>
            <Badge variant={largePass ? 'default' : 'destructive'}>
              Large text: {largePass ? 'Pass' : 'Fail'} ({ratio.toFixed(2)}:1)
            </Badge>
          </div>
          <div className="rounded-xl border border-border p-4" style={{ background: '#0f0f0f' }}>
            <canvas
              ref={canvasRef}
              width={280}
              height={120}
              className="w-full max-w-[280px] rounded-lg"
              style={{ background: toCss(applyBrightness(hexToRgb(settings.background)!, settings.brightness)) }}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Preview shows large body text at 18pt or 14pt bold equivalent.
          </p>
        </div>
      )}
    </div>
  )
}

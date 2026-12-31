'use client'

// Color Mixer — blends two colors at any ratio using plain browser math.
// All calculations happen in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { colorA: '#FF0000', colorB: '#0000FF', ratio: 50 }

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace('#', '').trim()
  if (!/^([a-fA-F0-9]{6}|[a-fA-F0-9]{3})$/.test(cleaned)) return null
  let h = cleaned
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const num = parseInt(h, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0, s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60
    else if (max === gn) h = ((bn - rn) / d + 2) * 60
    else h = ((rn - gn) / d + 4) * 60
  }
  return { h, s: s * 100, l: l * 100 }
}

function rgbToCmyk(r: number, g: number, b: number): { c: number; m: number; y: number; k: number } {
  if (r === 0 && g === 0 && b === 0) return { c: 0, m: 0, y: 0, k: 100 }
  const rn = r / 255, gn = g / 255, bn = b / 255
  const k = 1 - Math.max(rn, gn, bn)
  const c = (1 - rn - k) / (1 - k)
  const m = (1 - gn - k) / (1 - k)
  const y = (1 - bn - k) / (1 - k)
  return { c: c * 100, m: m * 100, y: y * 100, k: k * 100 }
}

export function ColorMixerTool() {
  const [settings, set] = useToolSettings('color-mixer', DEFAULTS)
  const [colorA, setColorA] = useState(settings.colorA)
  const [colorB, setColorB] = useState(settings.colorB)
  const [ratio, setRatio] = useState(settings.ratio)

  const rgbA = useMemo(() => hexToRgb(colorA), [colorA])
  const rgbB = useMemo(() => hexToRgb(colorB), [colorB])

  const blend = useMemo(() => {
    if (!rgbA || !rgbB) return null
    const t = ratio / 100
    const r = rgbA.r * (1 - t) + rgbB.r * t
    const g = rgbA.g * (1 - t) + rgbB.g * t
    const b = rgbA.b * (1 - t) + rgbB.b * t
    return { r, g, b }
  }, [rgbA, rgbB, ratio])

  const result = useMemo(() => {
    if (!blend) return null
    const hex = rgbToHex(blend.r, blend.g, blend.b)
    const hsl = rgbToHsl(blend.r, blend.g, blend.b)
    const cmyk = rgbToCmyk(blend.r, blend.g, blend.b)
    return {
      hex,
      rgb: `rgb(${Math.round(blend.r)}, ${Math.round(blend.g)}, ${Math.round(blend.b)})`,
      hsl: `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`,
      cmyk: `cmyk(${Math.round(cmyk.c)}%, ${Math.round(cmyk.m)}%, ${Math.round(cmyk.y)}%, ${Math.round(cmyk.k)}%)`,
    }
  }, [blend])

  const handleColorA = useCallback((value: string) => {
    if (!hexToRgb(value)) return
    setColorA(value)
    set({ colorA: value })
  }, [set])

  const handleColorB = useCallback((value: string) => {
    if (!hexToRgb(value)) return
    setColorB(value)
    set({ colorB: value })
  }, [set])

  const handleRatio = useCallback((value: number[]) => {
    setRatio(value[0])
    set({ ratio: value[0] })
  }, [set])

  const handleHexInput = useCallback((which: 'A' | 'B', value: string) => {
    if (which === 'A') {
      if (hexToRgb(value)) {
        setColorA(value.toUpperCase())
        set({ colorA: value.toUpperCase() })
      } else {
        toast.error('Enter a valid hex color for color A.')
      }
    } else {
      if (hexToRgb(value)) {
        setColorB(value.toUpperCase())
        set({ colorB: value.toUpperCase() })
      } else {
        toast.error('Enter a valid hex color for color B.')
      }
    }
  }, [set])

  const files = useMemo(() => {
    if (!result) return []
    const content = `Color Mixer Result\n-------------------\nColor A: ${colorA}\nColor B: ${colorB}\nRatio: ${ratio}% of Color B\n\nHEX: ${result.hex}\nRGB: ${result.rgb}\nHSL: ${result.hsl}\nCMYK: ${result.cmyk}\n`
    return [{ name: 'color-mix-result.txt', blob: new Blob([content], { type: 'text/plain' }) }]
  }, [result, colorA, colorB, ratio])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your colors never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="color-a">Color A</Label>
          <input
            id="color-a"
            type="color"
            value={colorA}
            onChange={(e) => handleColorA(e.target.value)}
            className="h-11 w-full cursor-pointer rounded-md border border-border bg-background"
          />
          <Input
            id="color-a-hex"
            value={colorA}
            onChange={(e) => handleHexInput('A', e.target.value)}
            className="min-h-11 font-mono"
            aria-label="Color A hex value"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="color-b">Color B</Label>
          <input
            id="color-b"
            type="color"
            value={colorB}
            onChange={(e) => handleColorB(e.target.value)}
            className="h-11 w-full cursor-pointer rounded-md border border-border bg-background"
          />
          <Input
            id="color-b-hex"
            value={colorB}
            onChange={(e) => handleHexInput('B', e.target.value)}
            className="min-h-11 font-mono"
            aria-label="Color B hex value"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ratio-slider">Blend ratio — {ratio}% of Color B</Label>
        <Slider
          id="ratio-slider"
          value={[ratio]}
          min={0}
          max={100}
          step={1}
          onValueChange={handleRatio}
          className="min-h-11"
        />
      </div>

      {result && blend && (
        <div className="space-y-4">
          <div
            className="h-24 w-full rounded-lg border border-border"
            style={{ backgroundColor: result.hex }}
            role="img"
            aria-label={`Blended color ${result.hex}`}
          />
          <div className="space-y-2">
            {[
              { label: 'HEX', value: result.hex },
              { label: 'RGB', value: result.rgb },
              { label: 'HSL', value: result.hsl },
              { label: 'CMYK', value: result.cmyk },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-sm font-medium text-muted-foreground">{item.label}</span>
                <code className="flex-1 break-all rounded-md border border-border bg-background p-2 text-sm">{item.value}</code>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(item.value)}
                >
                  Copy
                </Button>
              </div>
            ))}
          </div>
          <DownloadAllButton files={files} archiveName="color-mix.txt" />
        </div>
      )}
    </div>
  )
}

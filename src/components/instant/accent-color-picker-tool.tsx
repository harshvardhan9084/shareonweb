'use client'

// Accent Color Picker — derive complementary, analogous, and triadic accent
// palettes from a primary hex color, with contrast ratios and PNG export.
// All color math runs on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { hueShift: 16, format: 'hex' }

const VALID_HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const match = VALID_HEX.exec(hex.trim())
  if (!match) return null
  let h = match[1]
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const num = parseInt(h, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: l * 100 }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) h = ((bn - rn) / d + 2) / 6
  else h = ((rn - gn) / d + 4) / 6
  return { h: h * 360, s: s * 100, l: l * 100 }
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 360
  const sn = s / 100, ln = l / 100
  if (sn === 0) {
    const v = Math.round(ln * 255)
    return { r: v, g: v, b: v }
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn
  const p = 2 * ln - q
  const hue2rgb = (t: number) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  return {
    r: Math.round(hue2rgb(hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(hn) * 255),
    b: Math.round(hue2rgb(hn - 1 / 3) * 255),
  }
}

function rgbToHslString(r: number, g: number, b: number): string {
  const { h, s, l } = rgbToHsl(r, g, b)
  return `${Math.round(h)}°, ${Math.round(s)}%, ${Math.round(l)}%`
}

function luminance(r: number, g: number, b: number): number {
  const f = (c: number) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

function contrastRatio(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const l1 = luminance(r1, g1, b1)
  const l2 = luminance(r2, g2, b2)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

function formatColor(r: number, g: number, b: number, format: string): string {
  if (format === 'rgb') return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
  if (format === 'hsl') return `hsl(${rgbToHslString(r, g, b)})`
  return rgbToHex(r, g, b)
}

export function AccentColorPickerTool() {
  const [hex, setHex] = useState('#3b82f6')
  const [lastValid, setLastValid] = useState('#3b82f6')
  const [invalid, setInvalid] = useState(false)
  const [settings, set] = useToolSettings('accent-color-picker', DEFAULTS)

  const rgb = useMemo(() => hexToRgb(hex), [hex])
  const baseRgb = useMemo(() => hexToRgb(lastValid), [lastValid])

  const handleHexChange = useCallback((value: string) => {
    setHex(value)
    const parsed = hexToRgb(value)
    if (parsed) {
      setInvalid(false)
      setLastValid(value.trim())
    } else if (value.trim().length > 0) {
      setInvalid(true)
    } else {
      setInvalid(false)
    }
  }, [])

  const palette = useMemo(() => {
    if (!baseRgb) return []
    const { h, s, l } = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b)
    const shift = settings.hueShift
    const variants = [
      { name: 'Complementary', h: h + 180 },
      { name: 'Analogous 1', h: h - shift },
      { name: 'Analogous 2', h: h + shift },
      { name: 'Triadic 1', h: h + 120 },
      { name: 'Triadic 2', h: h + 240 },
    ]
    return variants.map((v) => {
      const c = hslToRgb(v.h, s, Math.min(85, Math.max(15, l)))
      const ratio = contrastRatio(c.r, c.g, c.b, 255, 255, 255)
      const darkRatio = contrastRatio(c.r, c.g, c.b, 17, 17, 17)
      return { name: v.name, rgb: c, ratio, darkRatio }
    })
  }, [baseRgb, settings.hueShift])

  const downloadPalette = useCallback(() => {
    if (!baseRgb) {
      toast.error('Enter a valid hex color first.')
      return
    }
    const width = 600, height = 100
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Could not create image.')
      return
    }
    const swatchWidth = width / (palette.length + 1)
    ctx.fillStyle = lastValid
    ctx.fillRect(0, 0, swatchWidth, height)
    palette.forEach((p, i) => {
      ctx.fillStyle = rgbToHex(p.rgb.r, p.rgb.g, p.rgb.b)
      ctx.fillRect(swatchWidth * (i + 1), 0, swatchWidth, height)
    })
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'accent-palette.png')
      } else {
        toast.error('Could not create image.')
      }
    }, 'image/png')
  }, [palette, lastValid, baseRgb])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This palette generator runs entirely in your browser — your colors never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="primary-hex">Primary color (hex)</Label>
        <Input
          id="primary-hex"
          value={hex}
          onChange={(e) => handleHexChange(e.target.value)}
          placeholder="#3b82f6"
          className={cn('min-h-11 font-mono', invalid && 'border-destructive')}
          aria-invalid={invalid}
          aria-describedby={invalid ? 'hex-error' : undefined}
        />
        {invalid && (
          <p id="hex-error" className="text-xs text-destructive">Enter a valid hex color like #3b82f6.</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="hue-slider">Hue shift for analogous colors</Label>
        <Slider
          id="hue-slider"
          min={5}
          max={60}
          step={1}
          value={[settings.hueShift]}
          onValueChange={(v) => set({ hueShift: v[0] })}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">Current: {settings.hueShift}°</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="format-select">Copy format</Label>
        <Select
          value={settings.format}
          onValueChange={(v) => set({ format: v })}
        >
          <SelectTrigger id="format-select" className="min-h-11 w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="hex">Hex</SelectItem>
            <SelectItem value="rgb">RGB</SelectItem>
            <SelectItem value="hsl">HSL</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {palette.map((p) => (
          <div key={p.name} className="rounded-lg border border-border p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{p.name}</span>
              <span className="text-xs text-muted-foreground">
                {formatColor(p.rgb.r, p.rgb.g, p.rgb.b, settings.format)}
              </span>
            </div>
            <div
              className="h-10 rounded-md border border-border"
              style={{ backgroundColor: rgbToHex(p.rgb.r, p.rgb.g, p.rgb.b) }}
            />
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">On white:</span>
              <span className="font-mono">{p.ratio.toFixed(2)}:1</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">On dark:</span>
              <span className="font-mono">{p.darkRatio.toFixed(2)}:1</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 w-full"
              onClick={() => copyWithFeedback(formatColor(p.rgb.r, p.rgb.g, p.rgb.b, settings.format))}
            >
              Copy {settings.format.toUpperCase()}
            </Button>
          </div>
        ))}
      </div>

      <Button onClick={downloadPalette} className="min-h-11 w-full sm:w-auto">
        Download palette PNG
      </Button>
    </div>
  )
}

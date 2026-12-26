'use client'

// Color Mixer — blends two colors at any ratio and shows the result in HEX, RGB,
// and HSL. Everything is computed locally with plain browser APIs, so no data
// ever leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim()
  if (!/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(clean)) return null
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean
  const num = parseInt(full, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0))
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) }
}

export function ColorMixerTool() {
  const [settings, setSettings] = useToolSettings('color-mixer', { colorA: '#2563eb', colorB: '#f59e0b', ratio: 50 })
  const [colorA, setColorA] = useState(settings.colorA)
  const [colorB, setColorB] = useState(settings.colorB)
  const [ratio, setRatio] = useState(settings.ratio)

  const blend = useCallback((hexA: string, hexB: string, ratioValue: number): { hex: string; rgb: string; hsl: string } | null => {
    const a = hexToRgb(hexA)
    const b = hexToRgb(hexB)
    if (!a || !b) return null
    const t = ratioValue / 100
    const r = a.r + (b.r - a.r) * t
    const g = a.g + (b.g - a.g) * t
    const bl = a.b + (b.b - a.b) * t
    const hex = rgbToHex(r, g, bl)
    const hsl = rgbToHsl(r, g, bl)
    return {
      hex,
      rgb: `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(bl)})`,
      hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    }
  }, [])

  const result = useMemo(() => blend(colorA, colorB, ratio), [blend, colorA, colorB, ratio])

  const handleColorA = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setColorA(v)
    if (!hexToRgb(v)) toast.error('Color A is not a valid hex color.')
  }

  const handleColorB = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setColorB(v)
    if (!hexToRgb(v)) toast.error('Color B is not a valid hex color.')
  }

  const handleRatio = (value: number[]) => {
    setRatio(value[0])
  }

  const swap = () => {
    setColorA(colorB)
    setColorB(colorA)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your colors never leave this device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="color-a">Color A</Label>
          <div className="flex items-center gap-3">
            <Input
              id="color-a"
              type="color"
              value={hexToRgb(colorA) ? colorA : '#000000'}
              onChange={handleColorA}
              className="h-11 w-16 cursor-pointer p-1"
              aria-label="Color A picker"
            />
            <Input
              type="text"
              value={colorA}
              onChange={handleColorA}
              className="min-h-11 font-mono"
              aria-label="Color A hex value"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="color-b">Color B</Label>
          <div className="flex items-center gap-3">
            <Input
              id="color-b"
              type="color"
              value={hexToRgb(colorB) ? colorB : '#000000'}
              onChange={handleColorB}
              className="h-11 w-16 cursor-pointer p-1"
              aria-label="Color B picker"
            />
            <Input
              type="text"
              value={colorB}
              onChange={handleColorB}
              className="min-h-11 font-mono"
              aria-label="Color B hex value"
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="ratio">Blend ratio</Label>
          <span className="text-sm font-medium text-muted-foreground">{ratio}%</span>
        </div>
        <Slider
          id="ratio"
          min={0}
          max={100}
          step={1}
          value={[ratio]}
          onValueChange={handleRatio}
          className="py-2"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>All A</span>
          <span>All B</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={swap} variant="outline" className="min-h-11">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Swap colors
        </Button>
      </div>

      {result && (
        <div className="space-y-4">
          <div
            className="h-16 rounded-md border border-border"
            style={{ backgroundColor: result.hex }}
            role="img"
            aria-label={`Blended color preview ${result.hex}`}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: 'HEX', value: result.hex },
              { label: 'RGB', value: result.rgb },
              { label: 'HSL', value: result.hsl },
            ].map((item) => (
              <div key={item.label} className="rounded-md border border-border p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 min-h-8 w-8 p-0"
                    onClick={() => copyWithFeedback(item.value)}
                    aria-label={`Copy ${item.label} value`}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <code className="break-all text-sm">{item.value}</code>
              </div>
            ))}
          </div>
        </div>
      )}

      {!result && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          Enter valid hex colors to see the blend.
        </div>
      )}
    </div>
  )
}

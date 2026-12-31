'use client'

// Palette Generator — generates harmonious color palettes from one base color.
// All color math runs in the browser via HSL conversions; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Check, Copy } from 'lucide-react'

const DEFAULTS = { scheme: 'analogous' }

const SCHEMES = {
  analogous: { label: 'Analogous', offsets: [-30, 0, 30, 60, 90] },
  complementary: { label: 'Complementary', offsets: [0, 180, 15, 195, 30] },
  triadic: { label: 'Triadic', offsets: [0, 120, 240, 30, 150] },
  split: { label: 'Split-Complementary', offsets: [0, 150, 210, 15, 165] },
  mono: { label: 'Monochromatic', offsets: [0, 0, 0, 0, 0] },
} as const

function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const match = hex.match(/^#?([a-f0-9]{6}|[a-f0-9]{3})$/i)
  if (!match) return null
  let r = 0, g = 0, b = 0
  if (match[1].length === 3) {
    r = parseInt(match[1][0] + match[1][0], 16)
    g = parseInt(match[1][1] + match[1][1], 16)
    b = parseInt(match[1][2] + match[1][2], 16)
  } else {
    r = parseInt(match[1].slice(0, 2), 16)
    g = parseInt(match[1].slice(2, 4), 16)
    b = parseInt(match[1].slice(4, 6), 16)
  }
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0, l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      default: h = (r - g) / d + 4
    }
    h *= 60
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const c = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
    return Math.round(255 * c).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase()
}

export function ColorPaletteGenTool() {
  const [baseColor, setBaseColor] = useState('#6366F1')
  const [hexInput, setHexInput] = useState('#6366F1')
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const [settings, set] = useToolSettings('color-palette-gen', DEFAULTS)

  const palette = useMemo(() => {
    const hsl = hexToHsl(baseColor)
    if (!hsl) return []
    const scheme = SCHEMES[settings.scheme as keyof typeof SCHEMES] ?? SCHEMES.analogous
    return scheme.offsets.map((offset) => {
      const h = (hsl.h + offset + 360) % 360
      const s = Math.max(10, Math.min(95, hsl.s + (settings.scheme === 'mono' ? (offset === 0 ? 0 : 15) : 0)))
      const l = Math.max(10, Math.min(90, hsl.l + (settings.scheme === 'mono' ? (offset === 0 ? 0 : -10) : 0)))
      return hslToHex(h, s, l)
    })
  }, [baseColor, settings.scheme])

  const handleColorChange = useCallback((value: string) => {
    setBaseColor(value)
    setHexInput(value.toUpperCase())
  }, [])

  const handleHexInput = useCallback((value: string) => {
    setHexInput(value)
    const normalized = value.trim().replace(/^#?/, '#')
    if (/^#[a-f0-9]{6}$/i.test(normalized)) {
      setBaseColor(normalized)
    } else if (value.trim() !== '' && !/^#?[a-f0-9]{0,6}$/i.test(value.trim())) {
      toast.error('Enter a valid hex color like #FF5733.')
    }
  }, [])

  const copyColor = useCallback(async (color: string, index: number) => {
    const ok = await copyWithFeedback(color)
    if (ok) {
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 1500)
    }
  }, [])

  const copyAll = useCallback(async () => {
    if (palette.length === 0) return
    const text = palette.join('\n')
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Palette copied to clipboard.')
  }, [palette])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your colors never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="base-color">Base color</Label>
          <div className="flex items-center gap-2">
            <input
              id="base-color"
              type="color"
              value={baseColor}
              onChange={(e) => handleColorChange(e.target.value)}
              className="h-11 w-14 cursor-pointer rounded-md border border-border bg-background p-1"
              aria-label="Pick a base color"
            />
            <Input
              id="hex-input"
              value={hexInput}
              onChange={(e) => handleHexInput(e.target.value)}
              placeholder="#6366F1"
              className="min-h-11 font-mono"
              aria-label="Hex color code"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="scheme-select">Harmony scheme</Label>
          <Select value={settings.scheme} onValueChange={(v) => set({ scheme: v })}>
            <SelectTrigger id="scheme-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select a scheme" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SCHEMES).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-muted-foreground">Your palette</h3>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyAll} disabled={palette.length === 0}>
            <Copy className="mr-2 h-4 w-4" />
            Copy all
          </Button>
        </div>
        {palette.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {palette.map((color, i) => (
              <button
                key={color + i}
                onClick={() => copyColor(color, i)}
                className="group flex min-h-28 flex-col justify-end rounded-lg border border-border p-2 text-left transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{ backgroundColor: color }}
                aria-label={`Copy color ${color}`}
              >
                <span className="rounded bg-background/90 px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {copiedIndex === i ? <Check className="mr-1 inline h-3 w-3" /> : null}
                  {color}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Pick a valid base color to see your palette.</p>
        )}
      </div>
    </div>
  )
}

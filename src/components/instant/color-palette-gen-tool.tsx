'use client'

// Palette Generator — builds a harmonious 5-color palette from one base color.
// Uses only browser color math (HSL rotation) so everything stays on-device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const HEX_RE = /^#?[0-9a-fA-F]{6}$/

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, Math.round(l * 100)]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)]
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100
  const ln = l / 100
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = ln - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c }
  else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c }
  else if (h < 300) { r = x; b = c } else { r = c; b = x }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function buildPalette(baseHex: string, style: string): string[] {
  const [h, s, l] = hexToHsl(baseHex)
  const offsets: Record<string, number[]> = {
    complementary: [0, 180, 30, 210, 150],
    analogous: [0, 30, -30, 60, -60],
    triadic: [0, 120, 240, 60, 300],
    split: [0, 150, 210, 30, 330],
  }
  const offs = offsets[style] ?? offsets.complementary
  return offs.map((off, i) => {
    const sh = (h + off + 360) % 360
    const sl = Math.min(95, Math.max(5, s + (i === 0 ? 0 : i % 2 === 0 ? -10 : 10)))
    const ll = Math.min(90, Math.max(10, l + (i === 0 ? 0 : i % 2 === 0 ? -12 : 12)))
    return hslToHex(sh, sl, ll)
  })
}

export function ColorPaletteGenTool() {
  const [settings, setSettings] = useToolSettings('color-palette-gen', {
    base: '#4F46E5',
    style: 'complementary',
  })
  const [base, setBase] = useState(settings.base)
  const [style, setStyle] = useState(settings.style)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  const palette = useMemo(() => {
    const clean = base.replace('#', '')
    if (!HEX_RE.test(clean)) return []
    return buildPalette(clean, style)
  }, [base, style])

  const handleBaseChange = useCallback((value: string) => {
    setBase(value)
    const clean = value.replace('#', '')
    if (HEX_RE.test(clean)) setSettings({ base: value, style })
  }, [settings, style])

  const handleStyleChange = useCallback((value: string) => {
    setStyle(value)
    setSettings({ base, style: value })
  }, [settings, base])

  const copySwatch = useCallback(async (hex: string, idx: number) => {
    await copyWithFeedback(hex)
    setCopiedIndex(idx)
    setTimeout(() => setCopiedIndex(null), 1500)
  }, [])

  const downloadPalette = useCallback(() => {
    if (palette.length === 0) {
      toast.error('Enter a valid hex color first.')
      return
    }
    const content = palette.join('\n')
    downloadBlob(new Blob([content], { type: 'text/plain' }), 'palette.txt')
    toast.success('Palette downloaded.')
  }, [palette])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab using your browser's color engine. No data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="base-color">Base color</Label>
          <div className="flex gap-2">
            <Input
              id="base-color"
              type="color"
              value={HEX_RE.test(base.replace('#', '')) ? base : '#4F46E5'}
              onChange={(e) => handleBaseChange(e.target.value)}
              className="min-h-11 w-16 shrink-0 cursor-pointer p-1"
              aria-label="Pick base color"
            />
            <Input
              id="base-hex"
              value={base}
              onChange={(e) => handleBaseChange(e.target.value)}
              placeholder="#4F46E5"
              className="min-h-11 font-mono"
              aria-label="Base color hex value"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="harmony-style">Harmony style</Label>
          <Select value={style} onValueChange={handleStyleChange}>
            <SelectTrigger id="harmony-style" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="complementary">Complementary</SelectItem>
              <SelectItem value="analogous">Analogous</SelectItem>
              <SelectItem value="triadic">Triadic</SelectItem>
              <SelectItem value="split">Split-complementary</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {palette.length > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {palette.map((hex, i) => (
              <button
                key={hex}
                type="button"
                onClick={() => copySwatch(hex, i)}
                className="group flex min-h-24 flex-col items-center justify-end rounded-lg border border-border p-2 transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-ring"
                style={{ backgroundColor: hex }}
                aria-label={`Copy ${hex}`}
              >
                <span className="rounded bg-background/80 px-2 py-1 font-mono text-xs backdrop-blur">
                  {hex}
                </span>
                {copiedIndex === i ? (
                  <Check className="mt-1 h-3 w-3 text-foreground" />
                ) : (
                  <Copy className="mt-1 h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                )}
              </button>
            ))}
          </div>
          <Button onClick={downloadPalette} variant="outline" className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download palette (.txt)
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter a valid 6-digit hex color to see your palette.
        </p>
      )}
    </div>
  )
}
'use client'

// Tailwind Palette Generator — converts a brand hex color into a full
// Tailwind-style 50-900 palette using HSL interpolation. Everything runs
// in the browser; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { format: 'hex' as 'hex' | 'rgb' }

function hexToHsl(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) throw new Error('Invalid hex')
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
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)]
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100
  const ln = l / 100
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = ln - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const SHADES = [
  { name: '50', light: 97, sat: 0.75 },
  { name: '100', light: 93, sat: 0.8 },
  { name: '200', light: 86, sat: 0.85 },
  { name: '300', light: 77, sat: 0.88 },
  { name: '400', light: 66, sat: 0.9 },
  { name: '500', light: 50, sat: 1 },
  { name: '600', light: 43, sat: 0.95 },
  { name: '700', light: 36, sat: 0.9 },
  { name: '800', light: 28, sat: 0.85 },
  { name: '900', light: 20, sat: 0.8 },
]

function formatColor(hex: string, format: string): string {
  if (format === 'rgb') {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return `rgb(${r} ${g} ${b})`
  }
  return hex
}

export function TailwindPaletteGenTool() {
  const [hex, setHex] = useState('#2563eb')
  const [settings, set] = useToolSettings('tailwind-palette-gen', DEFAULTS)

  const palette = useMemo(() => {
    try {
      const [h, s, l] = hexToHsl(hex)
      return SHADES.map((shade) => ({
        name: shade.name,
        hex: hslToHex(h, s * shade.sat, shade.light),
      }))
    } catch {
      return []
    }
  }, [hex])

  const handleHexChange = useCallback((value: string) => {
    const next = value.trim()
    setHex(next)
    if (next && !/^#?[0-9a-fA-F]{6}$/.test(next)) {
      toast.error('Enter a valid 6-digit hex like #2563eb.')
    }
  }, [])

  const handleDownload = useCallback(() => {
    if (palette.length === 0) {
      toast.error('Fix the hex color first.')
      return
    }
    const obj: Record<string, string> = {}
    palette.forEach((p) => { obj[p.name] = p.hex })
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'tailwind-palette.json')
  }, [palette])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your color is processed with plain math in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="brand-color">Brand color</Label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-3 rounded-md border border-border p-2">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#2563eb'}
              onChange={(e) => handleHexChange(e.target.value)}
              aria-label="Pick a brand color"
              className="h-10 w-10 cursor-pointer rounded border border-border bg-transparent"
            />
            <Input
              id="brand-color"
              value={hex}
              onChange={(e) => handleHexChange(e.target.value)}
              placeholder="#2563eb"
              className="min-h-11 border-0 bg-transparent font-mono text-sm focus-visible:ring-0"
            />
          </div>
          <Select value={settings.format} onValueChange={(v: string) => set({ format: v as 'hex' | 'rgb' })}>
            <SelectTrigger id="format-select" className="min-h-11 w-full sm:w-36">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hex">HEX</SelectItem>
              <SelectItem value="rgb">RGB</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {palette.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {palette.map((shade) => (
            <div key={shade.name} className="flex flex-col overflow-hidden rounded-lg border border-border">
              <button
                type="button"
                onClick={() => copyWithFeedback(formatColor(shade.hex, settings.format))}
                aria-label={`Copy ${shade.name} as ${settings.format}`}
                className="min-h-16 w-full cursor-pointer"
                style={{ backgroundColor: shade.hex }}
              />
              <div className="space-y-0.5 border-t border-border p-2 text-center">
                <div className="text-xs font-medium text-muted-foreground">{shade.name}</div>
                <div className="break-all font-mono text-[10px] text-muted-foreground">
                  {formatColor(shade.hex, settings.format)}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-border p-4 text-sm text-muted-foreground">
          Enter a valid hex color to generate the palette.
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={handleDownload} className="min-h-11 flex-1" disabled={palette.length === 0}>
          Download JSON
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={() => copyWithFeedback(JSON.stringify(Object.fromEntries(palette.map((p) => [p.name, p.hex])), null, 2))}
          disabled={palette.length === 0}
        >
          Copy all
        </Button>
      </div>
    </div>
  )
}

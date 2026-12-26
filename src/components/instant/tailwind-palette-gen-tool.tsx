'use client'

// Tailwind Palette Generator — converts a single hex color into a full
// Tailwind-style 50-900 palette using pure client-side color math.
// Everything runs in this tab; no data ever leaves the device.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Palette } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Shade {
  name: string
  hex: string
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  const num = parseInt(clean, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function mix(base: { r: number; g: number; b: number }, target: { r: number; g: number; b: number }, t: number): string {
  return rgbToHex(
    base.r + (target.r - base.r) * t,
    base.g + (target.g - base.g) * t,
    base.b + (target.b - base.b) * t
  )
}

function generatePalette(hex: string): Shade[] {
  const rgb = hexToRgb(hex)
  if (!rgb) return []
  const white = { r: 255, g: 255, b: 255 }
  const black = { r: 0, g: 0, b: 0 }
  return [
    { name: '50', hex: mix(rgb, white, 0.9) },
    { name: '100', hex: mix(rgb, white, 0.8) },
    { name: '200', hex: mix(rgb, white, 0.6) },
    { name: '300', hex: mix(rgb, white, 0.4) },
    { name: '400', hex: mix(rgb, white, 0.2) },
    { name: '500', hex },
    { name: '600', hex: mix(rgb, black, 0.1) },
    { name: '700', hex: mix(rgb, black, 0.25) },
    { name: '800', hex: mix(rgb, black, 0.45) },
    { name: '900', hex: mix(rgb, black, 0.7) },
  ]
}

function paletteToTailwindConfig(shades: Shade[], name: string): string {
  const lines = shades.map((s) => `        '${s.name}': '${s.hex}'`).join(',\n')
  return `module.exports = {\n  theme: {\n    extend: {\n      colors: {\n        '${name}': {\n${lines}\n        }\n      }\n    }\n  }\n}`
}

export function TailwindPaletteGenTool() {
  const [hex, setHex] = useState('#6366f1')
  const [name, setName] = useState('brand')
  const settings = useToolSettings('sow-tailwind-palette-settings-v1', { autoGenerate: true })

  const shades = generatePalette(hex)

  const handleHexChange = useCallback((value: string) => {
    const clean = value.replace('#', '').replace(/[^0-9a-fA-F]/g, '').slice(0, 6)
    setHex(clean ? `#${clean}` : '')
  }, [])

  const copyConfig = useCallback(() => {
    if (shades.length === 0) {
      toast.error('Enter a valid hex color first.')
      return
    }
    const config = paletteToTailwindConfig(shades, name.trim() || 'brand')
    copyWithFeedback(config)
  }, [shades, name])

  const downloadJson = useCallback(() => {
    if (shades.length === 0) {
      toast.error('Enter a valid hex color first.')
      return
    }
    const paletteObj = Object.fromEntries(shades.map((s) => [s.name, s.hex]))
    const blob = new Blob([JSON.stringify(paletteObj, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename(`${name.trim() || 'brand'}-tailwind-palette.json`))
  }, [shades, name])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No color data is ever sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hex-input">Base color (hex)</Label>
          <div className="flex gap-2">
            <Input
              id="hex-input"
              value={hex}
              onChange={(e) => handleHexChange(e.target.value)}
              placeholder="#6366f1"
              className="min-h-11 font-mono"
              aria-label="Base hex color"
            />
            <input
              type="color"
              value={hex || '#6366f1'}
              onChange={(e) => setHex(e.target.value)}
              className="h-11 w-14 cursor-pointer rounded-md border border-border bg-background p-1"
              aria-label="Pick base color"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="palette-name">Palette name</Label>
          <Input
            id="palette-name"
            value={name}
            onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9-_]/g, ''))}
            placeholder="brand"
            className="min-h-11 font-mono"
          />
        </div>
      </div>

      {shades.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-medium text-foreground">Palette preview</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyConfig}>
                <Copy className="mr-2 h-4 w-4" /> Copy config
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadJson}>
                <Download className="mr-2 h-4 w-4" /> Download JSON
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-border">
            {shades.map((shade) => (
              <div key={shade.name} className="flex items-center gap-3 border-b border-border last:border-b-0">
                <div
                  className="h-11 w-11 shrink-0"
                  style={{ backgroundColor: shade.hex }}
                  role="img"
                  aria-label={`${shade.name} shade preview`}
                />
                <span className="w-12 font-mono text-sm text-muted-foreground">{shade.name}</span>
                <code className="flex-1 font-mono text-sm text-foreground">{shade.hex}</code>
                <button
                  type="button"
                  className="mr-2 flex min-h-11 min-w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  onClick={() => copyWithFeedback(shade.hex)}
                  aria-label={`Copy ${shade.hex}`}
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-md border border-border bg-muted/50 p-4">
            <p className="mb-2 flex items-center text-sm font-medium text-foreground">
              <Palette className="mr-2 h-4 w-4" /> Tailwind config
            </p>
            <pre className="max-h-64 overflow-auto rounded-md bg-background p-3 font-mono text-xs text-foreground">
              {paletteToTailwindConfig(shades, name.trim() || 'brand')}
            </pre>
          </div>
        </div>
      )}

      {shades.length === 0 && (
        <div className="rounded-md border border-dashed border-border p-6 text-center">
          <p className="text-sm text-muted-foreground">Enter a valid 6-digit hex color to generate your palette.</p>
        </div>
      )}
    </div>
  )
}

'use client'

// Brand Color Set — generates primary, hover, active, and disabled colors
// from a single brand color using pure client-side math.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Copy, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { base: '#4f46e5' }

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null
  const num = parseInt(cleaned, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function mixWithWhite(rgb: { r: number; g: number; b: number }, amount: number): string {
  const r = Math.round(rgb.r + (255 - rgb.r) * amount)
  const g = Math.round(rgb.g + (255 - rgb.g) * amount)
  const b = Math.round(rgb.b + (255 - rgb.b) * amount)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

function mixWithBlack(rgb: { r: number; g: number; b: number }, amount: number): string {
  const r = Math.round(rgb.r * (1 - amount))
  const g = Math.round(rgb.g * (1 - amount))
  const b = Math.round(rgb.b * (1 - amount))
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

function colorSet(hex: string) {
  const rgb = hexToRgb(hex)
  if (!rgb) return null
  return {
    primary: hex.trim().toLowerCase(),
    hover: mixWithBlack(rgb, 0.1),
    active: mixWithBlack(rgb, 0.2),
    disabled: mixWithWhite(rgb, 0.6),
  }
}

export function BrandColorSetTool() {
  const [settings, set] = useToolSettings('brand-color-set', DEFAULTS)
  const [hex, setHex] = useState(settings.base)
  const [result, setResult] = useState<{ primary: string; hover: string; active: string; disabled: string } | null>(() => colorSet(settings.base))

  const run = useCallback(() => {
    const generated = colorSet(hex)
    if (!generated) {
      toast.error('Enter a valid hex color like #4f46e5.')
      setResult(null)
      return
    }
    setResult(generated)
    set({ base: hex.trim() })
  }, [hex, set])

  const download = useCallback(() => {
    if (!result) return
    const css = `:root {\n  --brand-primary: ${result.primary};\n  --brand-hover: ${result.hover};\n  --brand-active: ${result.active};\n  --brand-disabled: ${result.disabled};\n}\n`
    downloadBlob(new Blob([css], { type: 'text/css' }), 'brand-colors.css')
  }, [result])

  const swatches = result
    ? [
        { label: 'Primary', value: result.primary },
        { label: 'Hover', value: result.hover },
        { label: 'Active', value: result.active },
        { label: 'Disabled', value: result.disabled },
      ]
    : []

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your color never leaves this tab — all math runs on your device." />
      <div className="space-y-2">
        <Label htmlFor="brand-hex">Brand color (hex)</Label>
        <div className="flex gap-2">
          <Input
            id="brand-hex"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            placeholder="#4f46e5"
            className="min-h-11 font-mono"
          />
          <Button onClick={run} className="min-h-11 shrink-0">Generate</Button>
        </div>
      </div>
      {result && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {swatches.map((sw) => (
              <div key={sw.label} className="flex items-center gap-3 rounded-lg border border-border p-3">
                <div className="h-10 w-10 shrink-0 rounded-md border border-border" style={{ backgroundColor: sw.value }} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{sw.label}</div>
                  <div className="font-mono text-xs text-muted-foreground">{sw.value}</div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(sw.value)}
                  aria-label={`Copy ${sw.label} color`}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={download}>
            <Download className="mr-2 h-4 w-4" />
            Download CSS variables
          </Button>
        </>
      )}
    </div>
  )
}

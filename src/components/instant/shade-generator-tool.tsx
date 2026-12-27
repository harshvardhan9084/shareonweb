'use client'

// Shade Generator — produces a 9-step shade/tint scale (50–900) from a base
// color. Everything is computed in the browser with plain hex math.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Check, Download, Copy } from 'lucide-react'

const DEFAULTS = { base: '#6366f1' }

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]

function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  if (!m) return null
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)]
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

function mix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

function generateScale(base: string): { step: number; hex: string }[] {
  const rgb = hexToRgb(base)
  if (!rgb) return []
  return STEPS.map((step) => {
    const t = step >= 500 ? (step - 500) / 400 : (500 - step) / 500
    const mixed = step >= 500 ? mix(rgb, [0, 0, 0], t) : mix(rgb, [255, 255, 255], t)
    return { step, hex: rgbToHex(...mixed) }
  })
}

export function ShadeGeneratorTool() {
  const [settings, set] = useToolSettings('shade-generator', DEFAULTS)
  const [hexInput, setHexInput] = useState(settings.base)
  const [copied, setCopied] = useState<string | null>(null)

  const scale = useMemo(() => generateScale(settings.base), [settings.base])

  const handleHexChange = useCallback((value: string) => {
    setHexInput(value)
    if (/^#[0-9a-f]{6}$/i.test(value)) {
      set({ base: value })
    }
  }, [set])

  const handleCopy = useCallback(async (hex: string) => {
    const ok = await copyWithFeedback(hex)
    if (ok) {
      setCopied(hex)
      setTimeout(() => setCopied(null), 1500)
    }
  }, [])

  const handleDownload = useCallback(() => {
    if (scale.length === 0) {
      toast.error('Enter a valid hex color first')
      return
    }
    const text = scale.map((s) => `${s.step} ${s.hex}`).join('\n')
    downloadBlob(new Blob([text], { type: 'text/plain' }), safeFilename(`shade-scale-${settings.base.replace('#', '')}.txt`))
    toast.success('Scale downloaded')
  }, [scale, settings.base])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your color never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="base-color">Base color</Label>
        <div className="flex items-center gap-2">
          <Input
            id="base-color"
            type="color"
            value={settings.base}
            onChange={(e) => { set({ base: e.target.value }); setHexInput(e.target.value) }}
            className="h-11 w-16 shrink-0 cursor-pointer p-1"
          />
          <Input
            id="hex-input"
            value={hexInput}
            onChange={(e) => handleHexChange(e.target.value)}
            placeholder="#6366f1"
            className="min-h-11 font-mono"
          />
        </div>
        {!hexToRgb(hexInput) && hexInput.length > 0 && (
          <p className="text-xs text-destructive">Enter a valid hex code like #6366f1</p>
        )}
      </div>

      <div className="space-y-2">
        {scale.length === 0 ? (
          <p className="text-sm text-muted-foreground">Waiting for a valid color…</p>
        ) : (
          scale.map((s) => (
            <div key={s.step} className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 rounded-md border border-border" style={{ backgroundColor: s.hex }} />
              <span className="w-12 text-sm font-medium">{s.step}</span>
              <code className="flex-1 font-mono text-sm">{s.hex}</code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => handleCopy(s.hex)}
                aria-label={`Copy ${s.hex}`}
              >
                {copied === s.hex ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          ))
        )}
      </div>

      <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto" disabled={scale.length === 0}>
        <Download className="mr-2 h-4 w-4" />
        Download scale (.txt)
      </Button>
    </div>
  )
}

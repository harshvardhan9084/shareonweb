'use client'

// Shade Generator — builds a 9-step color scale (50–900) from one hex input.
// Mixing happens in pure JS on this device; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  const num = parseInt(clean, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('')
}

function mix(base: { r: number; g: number; b: number }, target: number, weight: number): string {
  const r = base.r * (1 - weight) + target * weight
  const g = base.g * (1 - weight) + target * weight
  const b = base.b * (1 - weight) + target * weight
  return rgbToHex(r, g, b)
}

function buildScale(hex: string): { step: string; hex: string }[] {
  const rgb = hexToRgb(hex)
  if (!rgb) return []
  const steps: { step: string; hex: string }[] = []
  const weights: [string, number][] = [
    ['50', 0.95], ['100', 0.85], ['200', 0.7], ['300', 0.55],
    ['400', 0.35], ['500', 0], ['600', 0.2], ['700', 0.4],
    ['800', 0.6], ['900', 0.8]
  ]
  for (const [step, weight] of weights) {
    const hexValue = weight === 0 ? rgbToHex(rgb.r, rgb.g, rgb.b) : weight > 0 ? mix(rgb, 0, weight) : mix(rgb, 255, -weight)
    steps.push({ step, hex: hexValue })
  }
  return steps
}

export function ShadeGeneratorTool() {
  const [color, setColor] = useState('#3b82f6')
  const [copied, setCopied] = useState<string | null>(null)
  const settings = useToolSettings('sow-shade-generator-settings-v1', { step: '500' })

  const scale = useMemo(() => buildScale(color), [color])

  const handleColorChange = useCallback((v: string) => {
    setColor(v)
    if (!hexToRgb(v)) toast.error('Enter a valid 6-digit hex color.')
  }, [])

  const handleCopy = useCallback((hex: string) => {
    copyWithFeedback(hex)
    setCopied(hex)
    setTimeout(() => setCopied(null), 1500)
  }, [])

  const handleDownload = useCallback(() => {
    if (scale.length === 0) {
      toast.error('No valid color to download.')
      return
    }
    const css = `:root {\n` + scale.map(s => `  --shade-${s.step}: ${s.hex};`).join('\n') + `\n}\n`
    const blob = new Blob([css], { type: 'text/css' })
    downloadBlob(blob, safeFilename('shade-scale.css'))
    toast.success('CSS file downloaded.')
  }, [scale])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your color never leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shade-input">Base color (hex)</Label>
          <Input
            id="shade-input"
            value={color}
            onChange={(e) => handleColorChange(e.target.value)}
            placeholder="#3b82f6"
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="shade-picker">Pick color</Label>
          <Input
            id="shade-picker"
            type="color"
            value={hexToRgb(color) ? color : '#3b82f6'}
            onChange={(e) => handleColorChange(e.target.value)}
            className="min-h-11 w-full cursor-pointer"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download CSS
        </Button>
      </div>
      {scale.length > 0 ? (
        <div className="grid gap-2">
          {scale.map((s) => (
            <div key={s.step} className="flex items-center gap-3 rounded-md border border-border p-2">
              <div className="h-10 w-10 shrink-0 rounded-md border border-border" style={{ backgroundColor: s.hex }} aria-hidden />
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
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter a valid hex color to see your scale.</p>
      )}
    </div>
  )
}

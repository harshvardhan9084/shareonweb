'use client'

// Brand Color Set — builds primary/hover/active/disabled shades from one brand color.
// All color math is done in the browser with plain JS, so nothing leaves this device.

import { useCallback, useState } from 'react'
import { Copy, Download, Palette } from 'lucide-react'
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
  const toHex = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function mixWithWhite(hex: string, amount: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  return rgbToHex(
    rgb.r + (255 - rgb.r) * amount,
    rgb.g + (255 - rgb.g) * amount,
    rgb.b + (255 - rgb.b) * amount
  )
}

function mixWithBlack(hex: string, amount: number): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  return rgbToHex(
    rgb.r * (1 - amount),
    rgb.g * (1 - amount),
    rgb.b * (1 - amount)
  )
}

function disabledColor(hex: string): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return '#9ca3af'
  const gray = Math.round(rgb.r * 0.3 + rgb.g * 0.59 + rgb.b * 0.11)
  return rgbToHex(gray + (255 - gray) * 0.55, gray + (255 - gray) * 0.55, gray + (255 - gray) * 0.55)
}

interface ColorSet {
  primary: string
  hover: string
  active: string
  disabled: string
}

function buildSet(hex: string): ColorSet {
  const rgb = hexToRgb(hex)
  if (!rgb) return { primary: '#4f46e5', hover: '#6a63e8', active: '#3f38b7', disabled: '#9ca3af' }
  const primary = rgbToHex(rgb.r, rgb.g, rgb.b)
  return {
    primary,
    hover: mixWithWhite(primary, 0.15),
    active: mixWithBlack(primary, 0.2),
    disabled: disabledColor(primary),
  }
}

export function BrandColorSetTool() {
  const [input, setInput] = useState('#4f46e5')
  const [set, setSet] = useState<ColorSet>(() => buildSet('#4f46e5'))
  const [settings, setSettings] = useToolSettings('brand-color-set', { hoverAmount: 15, activeAmount: 20 })

  const apply = useCallback((hex: string) => {
    const rgb = hexToRgb(hex)
    if (!rgb) {
      toast.error('Enter a valid 6-digit hex color.')
      return
    }
    const primary = rgbToHex(rgb.r, rgb.g, rgb.b)
    setSet({
      primary,
      hover: mixWithWhite(primary, settings.hoverAmount / 100),
      active: mixWithBlack(primary, settings.activeAmount / 100),
      disabled: disabledColor(primary),
    })
  }, [settings.hoverAmount, settings.activeAmount])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInput(value)
    if (value.length >= 7) apply(value)
  }, [apply])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      apply(input)
    }
  }, [apply, input])

  const handleDownload = useCallback(() => {
    const json = JSON.stringify(set, null, 2)
    downloadBlob(json, safeFilename('brand-color-set.json'), 'application/json')
    toast.success('JSON downloaded.')
  }, [set])

  const rows: Array<{ key: keyof ColorSet; label: string; hint: string }> = [
    { key: 'primary', label: 'Primary', hint: 'Base brand color' },
    { key: 'hover', label: 'Hover', hint: 'Lighter for hover states' },
    { key: 'active', label: 'Active', hint: 'Darker for pressed states' },
    { key: 'disabled', label: 'Disabled', hint: 'Muted for disabled states' },
  ]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="brand-color">Brand color</Label>
        <div className="flex gap-2">
          <Input
            id="brand-color"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="#4f46e5"
            className="min-h-11 font-mono"
          />
          <input
            type="color"
            value={set.primary}
            onChange={(e) => {
              setInput(e.target.value)
              apply(e.target.value)
            }}
            className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-border bg-background"
            aria-label="Pick brand color"
          />
        </div>
      </div>

      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center gap-3 rounded-lg border border-border bg-background p-3">
            <div
              className="h-11 w-11 shrink-0 rounded-md border border-border"
              style={{ backgroundColor: set[row.key] }}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{row.label}</p>
              <p className="truncate text-xs text-muted-foreground">{row.hint}</p>
            </div>
            <code className="hidden font-mono text-sm sm:block">{set[row.key]}</code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(set[row.key])}
              aria-label={`Copy ${row.label} color`}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => apply(input)} className="min-h-11 flex-1">
          <Palette className="mr-2 h-4 w-4" />
          Generate set
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download JSON
        </Button>
      </div>
    </div>
  )
}

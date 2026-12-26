'use client'

// A11y Color Pairs — Generates accessible text colors for a given brand background
// using WCAG 2.1 contrast ratios. All contrast math runs locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.trim().replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null
  const value = parseInt(cleaned, 16)
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function luminance(r: number, g: number, b: number): number {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrastRatio(rgb1: { r: number; g: number; b: number }, rgb2: { r: number; g: number; b: number }): number {
  const l1 = luminance(rgb1.r, rgb1.g, rgb1.b)
  const l2 = luminance(rgb2.r, rgb2.g, rgb2.b)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

function getAccessibleLevel(ratio: number, large: boolean): 'AAA' | 'AA' | 'Fail' {
  if (large) {
    if (ratio >= 4.5) return 'AAA'
    if (ratio >= 3) return 'AA'
  } else {
    if (ratio >= 7) return 'AAA'
    if (ratio >= 4.5) return 'AA'
  }
  return 'Fail'
}

interface Suggestion {
  hex: string
  ratio: number
  normal: 'AAA' | 'AA' | 'Fail'
  large: 'AAA' | 'AA' | 'Fail'
}

export function A11yColorPairsTool() {
  const [settings, setSettings] = useToolSettings('a11y-color-pairs', { background: '#f4f4f5' })
  const [bg, setBg] = useState(settings.background)
  const [copied, setCopied] = useState<string | null>(null)

  const bgRgb = useMemo(() => hexToRgb(bg), [bg])

  const darkSuggestions = useMemo(() => {
    if (!bgRgb) return []
    const candidates = ['#111111', '#222222', '#333333', '#444444', '#555555']
    return candidates.map((hex) => {
      const rgb = hexToRgb(hex)!
      const ratio = contrastRatio(bgRgb, rgb)
      return { hex, ratio, normal: getAccessibleLevel(ratio, false), large: getAccessibleLevel(ratio, true) }
    }).filter((s) => s.normal !== 'Fail' || s.large !== 'Fail')
  }, [bgRgb])

  const lightSuggestions = useMemo(() => {
    if (!bgRgb) return []
    const candidates = ['#ffffff', '#fafafa', '#f4f4f5', '#e4e4e7', '#d4d4d8']
    return candidates.map((hex) => {
      const rgb = hexToRgb(hex)!
      const ratio = contrastRatio(bgRgb, rgb)
      return { hex, ratio, normal: getAccessibleLevel(ratio, false), large: getAccessibleLevel(ratio, true) }
    }).filter((s) => s.normal !== 'Fail' || s.large !== 'Fail')
  }, [bgRgb])

  const handleCopy = useCallback(async (hex: string) => {
    await copyWithFeedback(hex)
    setCopied(hex)
    setTimeout(() => setCopied(null), 1500)
  }, [])

  const handleDownload = useCallback(() => {
    if (!bgRgb) {
      toast.error('Enter a valid 6-digit hex color first.')
      return
    }
    const data = { background: bg, dark: darkSuggestions, light: lightSuggestions }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('a11y-color-pairs.json'))
    toast.success('Downloaded color pairs.')
  }, [bg, bgRgb, darkSuggestions, lightSuggestions])

  const handleBgChange = useCallback((value: string) => {
    const trimmed = value.trim()
    setBg(trimmed)
    if (hexToRgb(trimmed)) {
      settings.background = trimmed
    }
  }, [settings])

  const renderSuggestion = (s: Suggestion) => (
    <div key={s.hex} className="flex flex-col gap-3 rounded-lg border bg-background p-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <div
          className="h-10 w-10 shrink-0 rounded-md border"
          style={{ backgroundColor: s.hex }}
          aria-label={`Preview of ${s.hex}`}
        />
        <div className="min-w-0">
          <p className="font-mono text-sm">{s.hex}</p>
          <p className="text-xs text-muted-foreground">Ratio {s.ratio.toFixed(2)}:1</p>
        </div>
      </div>
      <div className="flex flex-1 items-center justify-between gap-2 sm:justify-end">
        <div className="flex flex-col gap-1">
          <span className={`text-xs font-medium ${s.normal === 'Fail' ? 'text-red-500' : 'text-green-600'}`}>
            {s.normal === 'Fail' ? 'Normal: fail' : `Normal: ${s.normal}`}
          </span>
          <span className={`text-xs font-medium ${s.large === 'Fail' ? 'text-red-500' : 'text-green-600'}`}>
            {s.large === 'Fail' ? 'Large: fail' : `Large: ${s.large}`}
          </span>
        </div>
        <Button
          variant="outline"
          size="icon"
          className="min-h-11 min-w-11"
          onClick={() => handleCopy(s.hex)}
          aria-label={`Copy ${s.hex}`}
        >
          {copied === s.hex ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your colors never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="bg-color">Brand background color</Label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <input
              id="bg-color"
              type="color"
              value={bgRgb ? bg : '#f4f4f5'}
              onChange={(e) => handleBgChange(e.target.value)}
              className="h-11 w-14 cursor-pointer rounded-md border bg-background p-1"
              aria-label="Pick a background color"
            />
            <Input
              id="bg-hex"
              value={bg}
              onChange={(e) => handleBgChange(e.target.value)}
              placeholder="#f4f4f5"
              className="min-h-11 font-mono"
              aria-label="Background color hex value"
            />
          </div>
          {!bgRgb && bg.trim() !== '' && <p className="text-sm text-red-500">Enter a valid 6-digit hex color.</p>}
        </div>
      </div>
      {bgRgb && (
        <>
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Dark text colors</h3>
            {darkSuggestions.length > 0 ? darkSuggestions.map(renderSuggestion) : (
              <p className="text-sm text-muted-foreground">No accessible dark colors found for this background.</p>
            )}
          </div>
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Light text colors</h3>
            {lightSuggestions.length > 0 ? lightSuggestions.map(renderSuggestion) : (
              <p className="text-sm text-muted-foreground">No accessible light colors found for this background.</p>
            )}
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download JSON
          </Button>
        </>
      )}
    </div>
  )
}
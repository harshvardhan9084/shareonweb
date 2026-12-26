'use client'

// HEX to RGB — converts between HEX, RGB, and HSL color formats with live previews.
// Everything runs on-device using plain browser APIs; no data is ever sent anywhere.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface RGB { r: number; g: number; b: number }
interface HSL { h: number; s: number; l: number }

function hexToRgb(hex: string): RGB | null {
  const cleaned = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(cleaned)) return null
  const full = cleaned.length === 3 ? cleaned.split('').map(c => c + c).join('') : cleaned
  const num = parseInt(full, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  let h = 0, s = 0, l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60
    else if (max === gn) h = ((bn - rn) / d + 2) * 60
    else h = ((rn - gn) / d + 4) * 60
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const sn = s / 100, ln = l / 100
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = ln - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) { r = c; g = x } else if (h < 120) { r = x; g = c } else if (h < 180) { g = c; b = x } else if (h < 240) { g = x; b = c } else if (h < 300) { r = x; b = c } else { r = c; b = x }
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) }
}

function parseInput(input: string): RGB | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('#')) return hexToRgb(trimmed)
  const rgbMatch = trimmed.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i)
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1]), g = parseInt(rgbMatch[2]), b = parseInt(rgbMatch[3])
    if (r > 255 || g > 255 || b > 255) return null
    return { r, g, b }
  }
  const hslMatch = trimmed.match(/^hsl\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%\s*\)$/i)
  if (hslMatch) {
    const h = parseInt(hslMatch[1]) % 360, s = parseInt(hslMatch[2]), l = parseInt(hslMatch[3])
    if (s > 100 || l > 100) return null
    return hslToRgb({ h, s, l })
  }
  return null
}

export function HexToRgbTool() {
  const [input, setInput] = useState('')
  const [rgb, setRgb] = useState<RGB | null>(null)
  const settings = useToolSettings('hex-to-rgb-settings-v1', { auto: true })

  const convert = useCallback((value: string) => {
    const parsed = parseInput(value)
    if (!parsed) {
      setRgb(null)
      if (value.trim()) toast.error('Invalid color format. Try #ff0000, rgb(255,0,0), or hsl(0,100%,50%).')
      return
    }
    setRgb(parsed)
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInput(value)
    if (settings.auto) convert(value)
  }, [settings.auto, convert])

  const handleConvert = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter a color code first.')
      return
    }
    convert(input)
  }, [input, convert])

  const handleCopy = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const handleDownload = useCallback(() => {
    if (!rgb) return
    const hex = rgbToHex(rgb)
    const hsl = rgbToHsl(rgb)
    const content = `HEX: ${hex}\nRGB: rgb(${rgb.r}, ${rgb.g}, ${rgb.b})\nHSL: hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)\n`
    const blob = new Blob([content], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('hex-rgb-hsl.txt'))
  }, [rgb])

  const hex = rgb ? rgbToHex(rgb) : ''
  const hsl = rgb ? rgbToHsl(rgb) : null

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="color-input">Color code</Label>
        <Input
          id="color-input"
          value={input}
          onChange={handleChange}
          placeholder="#ff0000, rgb(255,0,0), or hsl(0,100%,50%)"
          className="min-h-11 font-mono"
        />
      </div>
      <Button onClick={handleConvert} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>
      {rgb && (
        <div className="space-y-3">
          <div
            className="h-14 w-full rounded-md border border-border"
            style={{ backgroundColor: hex }}
            aria-label="Color preview"
            role="img"
          />
          {[
            { label: 'HEX', value: hex },
            { label: 'RGB', value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
            { label: 'HSL', value: hsl ? `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` : '' },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-2">
              <span className="w-10 text-sm font-medium text-muted-foreground">{item.label}</span>
              <code className="flex-1 break-all rounded-md border bg-background p-2.5 text-sm font-mono">{item.value}</code>
              <Button variant="outline" size="sm" className="min-h-11 shrink-0" onClick={() => handleCopy(item.value)}>
                <Copy className="mr-1.5 h-4 w-4" />
                Copy
              </Button>
            </div>
          ))}
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={handleDownload}>
            <Download className="mr-1.5 h-4 w-4" />
            Download all
          </Button>
        </div>
      )}
    </div>
  )
}

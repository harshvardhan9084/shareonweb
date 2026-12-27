'use client'

// HEX to RGB — converts color codes between HEX, RGB, and HSL formats with
// live previews. All parsing and conversion happens in the browser via plain
// string and math operations — nothing leaves this device.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { lastInput: '' }

type RGB = { r: number; g: number; b: number }

function hexToRgb(hex: string): RGB | null {
  let h = hex.replace(/^#/, '').trim()
  if (h.length === 3) {
    h = h.split('').map((c) => c + c).join('')
  }
  if (h.length !== 6 || !/^[0-9a-fA-F]{6}$/.test(h)) return null
  const num = parseInt(h, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function rgbToHex({ r, g, b }: RGB): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255, gn = g / 255, bn = b / 255
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60
  else if (max === gn) h = ((bn - rn) / d + 2) * 60
  else h = ((rn - gn) / d + 4) * 60
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function hslToRgb(h: number, s: number, l: number): RGB | null {
  if (h < 0 || h > 360 || s < 0 || s > 100 || l < 0 || l > 100) return null
  const sn = s / 100, ln = l / 100
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = ln - c / 2
  let rgb: [number, number, number]
  if (h < 60) rgb = [c, x, 0]
  else if (h < 120) rgb = [x, c, 0]
  else if (h < 180) rgb = [0, c, x]
  else if (h < 240) rgb = [0, x, c]
  else if (h < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  return {
    r: Math.round((rgb[0] + m) * 255),
    g: Math.round((rgb[1] + m) * 255),
    b: Math.round((rgb[2] + m) * 255),
  }
}

function parseRgb(input: string): RGB | null {
  const m = input.match(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i)
  if (!m) return null
  const r = parseInt(m[1]), g = parseInt(m[2]), b = parseInt(m[3])
  if (r > 255 || g > 255 || b > 255) return null
  return { r, g, b }
}

function parseHsl(input: string): { h: number; s: number; l: number } | null {
  const m = input.match(/hsla?\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%/i)
  if (!m) return null
  return { h: parseInt(m[1]), s: parseInt(m[2]), l: parseInt(m[3]) }
}

export function HexToRgbTool() {
  const [input, setInput] = useState('')
  const [hex, setHex] = useState('')
  const [rgb, setRgb] = useState('')
  const [hsl, setHsl] = useState('')
  const [color, setColor] = useState('#000000')
  const [settings, set] = useToolSettings('hex-to-rgb', DEFAULTS)

  const convert = useCallback((value: string) => {
    const v = value.trim()
    if (!v) {
      setHex(''); setRgb(''); setHsl(''); setColor('#000000')
      return
    }
    let rgbVal: RGB | null = null
    let hslVal: { h: number; s: number; l: number } | null = null
    let hexVal = ''

    if (v.startsWith('#')) {
      rgbVal = hexToRgb(v)
      if (rgbVal) {
        hexVal = rgbToHex(rgbVal)
        hslVal = rgbToHsl(rgbVal)
      }
    } else if (/^rgba?\(/i.test(v)) {
      rgbVal = parseRgb(v)
      if (rgbVal) {
        hexVal = rgbToHex(rgbVal)
        hslVal = rgbToHsl(rgbVal)
      }
    } else if (/^hsla?\(/i.test(v)) {
      hslVal = parseHsl(v)
      if (hslVal) {
        rgbVal = hslToRgb(hslVal.h, hslVal.s, hslVal.l)
        if (rgbVal) hexVal = rgbToHex(rgbVal)
      }
    }

    if (!rgbVal || !hslVal || !hexVal) {
      toast.error('Could not parse that color. Try formats like #f06, rgb(255, 0, 100), or hsl(340, 100%, 50%).')
      setHex(''); setRgb(''); setHsl(''); setColor('#000000')
      return
    }

    setHex(hexVal)
    setRgb(`rgb(${rgbVal.r}, ${rgbVal.g}, ${rgbVal.b})`)
    setHsl(`hsl(${hslVal.h}, ${hslVal.s}%, ${hslVal.l}%)`)
    setColor(hexVal)
    set({ lastInput: value })
  }, [set])

  useEffect(() => {
    if (settings.lastInput) {
      setInput(settings.lastInput)
      convert(settings.lastInput)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)
    convert(e.target.value)
  }

  const copyBtn = (text: string, label: string) => (
    <Button
      variant="outline"
      size="sm"
      className="min-h-11 shrink-0"
      onClick={() => copyWithFeedback(text)}
      aria-label={`Copy ${label}`}
    >
      <Copy className="h-4 w-4" />
    </Button>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="color-input">Color code</Label>
        <Input
          id="color-input"
          value={input}
          onChange={handleChange}
          placeholder="#ff0000, rgb(255, 0, 0), or hsl(0, 100%, 50%)"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-border p-3">
        <div
          className="h-10 w-10 rounded-md border border-border"
          style={{ backgroundColor: color }}
          aria-label="Color preview"
          role="img"
        />
        <div className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Preview</span>
          <br />
          {hex || '—'}
        </div>
      </div>
      <div className="grid gap-3">
        {[
          { label: 'HEX', value: hex },
          { label: 'RGB', value: rgb },
          { label: 'HSL', value: hsl },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-2">
            <div className="flex-1 space-y-1">
              <Label className="text-xs text-muted-foreground">{row.label}</Label>
              <div className="rounded-md border border-border bg-background px-3 py-2 font-mono text-sm break-all">
                {row.value || '—'}
              </div>
            </div>
            {row.value && copyBtn(row.value, row.label)}
          </div>
        ))}
      </div>
    </div>
  )
}

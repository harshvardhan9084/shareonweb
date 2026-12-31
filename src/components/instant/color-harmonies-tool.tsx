'use client'

// Color Harmonies — compute complementary, analogous, and triadic color partners
// from any hex input using pure browser math. No data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { complementary: true, analogous: true, triadic: true }

const hexToRgb = (hex: string): [number, number, number] | null => {
  const clean = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  const num = parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

const rgbToHex = (r: number, g: number, b: number): string => {
  const to = (n: number) => Math.round(n).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase()
}

const rotateHue = (h: number, deg: number) => (h + deg + 360) % 360

const rgbToHsl = (r: number, g: number, b: number): [number, number, number] => {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0, l = (max + min) / 2
  const d = max - min
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, s, l]
}

const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let rgb: [number, number, number]
  if (h < 60) rgb = [c, x, 0]
  else if (h < 120) rgb = [x, c, 0]
  else if (h < 180) rgb = [0, c, x]
  else if (h < 240) rgb = [0, x, c]
  else if (h < 300) rgb = [x, 0, c]
  else rgb = [c, 0, x]
  return [(rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255]
}

const rotateColor = (hex: string, deg: number): string => {
  const rgb = hexToRgb(hex)
  if (!rgb) return hex
  const [h, s, l] = rgbToHsl(...rgb)
  const [r, g, b] = hslToRgb(rotateHue(h, deg), s, l)
  return rgbToHex(r, g, b)
}

export function ColorHarmoniesTool() {
  const [hex, setHex] = useState('#3B82F6')
  const [results, setResults] = useState<Record<string, string[]>>({})
  const [settings, set] = useToolSettings('color-harmonies', DEFAULTS)

  const generate = useCallback(() => {
    const rgb = hexToRgb(hex)
    if (!rgb) {
      toast.error('Enter a valid 6-digit hex color.')
      setResults({})
      return
    }
    const out: Record<string, string[]> = {}
    if (settings.complementary) out.complementary = [rotateColor(hex, 180)]
    if (settings.analogous) out.analogous = [rotateColor(hex, -30), hex, rotateColor(hex, 30)]
    if (settings.triadic) out.triadic = [hex, rotateColor(hex, 120), rotateColor(hex, 240)]
    setResults(out)
  }, [hex, settings])

  const files = useMemo(() => {
    const lines = Object.entries(results).map(([key, vals]) => `${key}: ${vals.join(', ')}`)
    return lines.length ? [{ name: 'color-harmonies.txt', blob: new Blob([lines.join('\n')], { type: 'text/plain' }) }] : []
  }, [results])

  const schemeRows = [
    { key: 'complementary', label: 'Complementary' },
    { key: 'analogous', label: 'Analogous' },
    { key: 'triadic', label: 'Triadic' },
  ]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All color math runs in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="hex-input">Base color (hex)</Label>
        <Input
          id="hex-input"
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          placeholder="#3B82F6"
          className="min-h-11 font-mono"
          aria-label="Base color in hex format"
        />
      </div>
      <div className="flex flex-wrap gap-4">
        {schemeRows.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={settings[key as keyof typeof settings]}
              onCheckedChange={(v) => set({ [key]: !!v } as Partial<typeof DEFAULTS>)}
            />
            {label}
          </label>
        ))}
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate harmonies</Button>
      {Object.keys(results).length > 0 && (
        <div className="space-y-4">
          {schemeRows.filter(({ key }) => results[key]).map(({ key, label }) => (
            <div key={key} className="space-y-2">
              <h3 className="text-sm font-medium">{label}</h3>
              <div className="flex flex-wrap gap-3">
                {results[key].map((color) => (
                  <div key={color} className="flex items-center gap-2">
                    <button
                      type="button"
                      className="h-11 w-11 rounded-md border border-border"
                      style={{ backgroundColor: color }}
                      aria-label={`Copy ${color}`}
                      onClick={() => copyWithFeedback(color)}
                    />
                    <code className="text-sm">{color}</code>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <DownloadAllButton files={files} archiveName="color-harmonies.zip" />
        </div>
      )}
    </div>
  )
}

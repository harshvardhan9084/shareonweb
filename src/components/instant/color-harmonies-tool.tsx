'use client'

// Color Harmonies — computes complementary, analogous, and triadic partners
// for a hex color using HSL rotation. Everything happens locally in the tab.

import { useCallback, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Harmony = { name: string; colors: string[] }

function hexToHsl(hex: string): { h: number; s: number; l: number } | null {
  const cleaned = hex.trim().replace(/^#/, '')
  const match = cleaned.match(/^([a-f0-9]{3}|[a-f0-9]{6})$/i)
  if (!match) return null
  let r = 0, g = 0, b = 0
  if (match[1].length === 3) {
    r = parseInt(match[1][0] + match[1][0], 16)
    g = parseInt(match[1][1] + match[1][1], 16)
    b = parseInt(match[1][2] + match[1][2], 16)
  } else {
    r = parseInt(match[1].slice(0, 2), 16)
    g = parseInt(match[1].slice(2, 4), 16)
    b = parseInt(match[1].slice(4, 6), 16)
  }
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return { h: h * 360, s: s * 100, l: l * 100 }
}

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360
  s /= 100; l /= 100
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) { r = c; g = x }
  else if (h < 120) { r = x; g = c }
  else if (h < 180) { g = c; b = x }
  else if (h < 240) { g = x; b = c }
  else if (h < 300) { r = x; b = c }
  else { r = c; b = x }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function ColorHarmoniesTool() {
  const [hex, setHex] = useState('#3498db')
  const [harmonies, setHarmonies] = useState<Harmony[]>([])
  const [copied, setCopied] = useState<string | null>(null)
  const settings = useToolSettings('sow-color-harmonies-settings-v1', {})

  const compute = useCallback(() => {
    const hsl = hexToHsl(hex)
    if (!hsl) {
      toast.error('Enter a valid hex color, like #3498db.')
      setHarmonies([])
      return
    }
    const { h, s, l } = hsl
    const comp = hslToHex(h + 180, s, l)
    const an1 = hslToHex(h - 30, s, l)
    const an2 = hslToHex(h + 30, s, l)
    const tr1 = hslToHex(h + 120, s, l)
    const tr2 = hslToHex(h + 240, s, l)
    setHarmonies([
      { name: 'Complementary', colors: [comp] },
      { name: 'Analogous', colors: [an1, hex.trim().replace(/^#/, '').padStart(6, '0').replace(/^(.{2})(.{2})(.{2})$/, '#$1$2$3'), an2] },
      { name: 'Triadic', colors: [hex.trim().replace(/^#/, '').padStart(6, '0').replace(/^(.{2})(.{2})(.{2})$/, '#$1$2$3'), tr1, tr2] },
    ])
  }, [hex])

  const copyHex = useCallback((color: string) => {
    setCopied(color)
    copyWithFeedback(color)
    setTimeout(() => setCopied(null), 1500)
  }, [])

  const downloadAll = useCallback(() => {
    if (!harmonies.length) return
    const lines = harmonies.map(h => `${h.name}: ${h.colors.join(', ')}`).join('\n')
    const blob = new Blob([lines], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(`color-harmonies-${hex.trim().replace(/[^a-f0-9]/gi, '').slice(0, 6) || 'default'}.txt`))
  }, [harmonies, hex])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Color math happens in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="hex-input">Base color (hex)</Label>
        <div className="flex gap-2">
          <Input
            id="hex-input"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            placeholder="#3498db"
            className="min-h-11 font-mono"
          />
          <Button onClick={compute} className="min-h-11 shrink-0">Harmonize</Button>
        </div>
      </div>
      {harmonies.length > 0 && (
        <div className="space-y-4">
          {harmonies.map((h) => (
            <div key={h.name} className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">{h.name}</p>
              <div className="flex flex-wrap gap-2">
                {h.colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => copyHex(color)}
                    className="group flex min-h-11 flex-col items-center justify-center gap-1 rounded-md border border-border bg-background p-2 transition-colors hover:border-foreground"
                    aria-label={`Copy ${color}`}
                  >
                    <span
                      className="h-10 w-14 rounded-md"
                      style={{ backgroundColor: color }}
                    />
                    <span className="flex items-center gap-1 font-mono text-xs">
                      {color}
                      {copied === color ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <Button variant="outline" onClick={downloadAll} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download all
          </Button>
        </div>
      )}
    </div>
  )
}

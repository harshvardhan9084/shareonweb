'use client'

// A11y Color Pairs — find accessible text colors for your brand background.
// All contrast math runs in the browser with plain JS — no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { background: '#1e3a8a' }

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null
  const num = parseInt(clean, 16)
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 }
}

function luminance(r: number, g: number, b: number): number {
  const rsRGB = r / 255
  const gsRGB = g / 255
  const bsRGB = b / 255
  const rLin = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4)
  const gLin = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4)
  const bLin = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4)
  return 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin
}

function contrastRatio(fg: string, bg: string): number {
  const f = hexToRgb(fg)
  const b = hexToRgb(bg)
  if (!f || !b) return 0
  const l1 = luminance(f.r, f.g, f.b)
  const l2 = luminance(b.r, b.g, b.b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

const SUGGESTED = [
  '#ffffff', '#f8fafc', '#e2e8f0', '#94a3b8',
  '#0f172a', '#1e293b', '#334155', '#475569',
  '#facc15', '#fb923c', '#f87171', '#4ade80',
  '#60a5fa', '#c084fc', '#f472b6', '#fbbf24'
]

export function A11yColorPairsTool() {
  const [settings, set] = useToolSettings('a11y-color-pairs', DEFAULTS)
  const [bgInput, setBgInput] = useState(settings.background)

  const bgHex = useMemo(() => {
    const rgb = hexToRgb(bgInput)
    return rgb ? bgInput.startsWith('#') ? bgInput : '#' + bgInput : null
  }, [bgInput])

  const results = useMemo(() => {
    if (!bgHex) return []
    return SUGGESTED.map((fg) => {
      const ratio = contrastRatio(fg, bgHex)
      const aa = ratio >= 4.5
      const aaa = ratio >= 7
      return { fg, ratio, aa, aaa }
    }).sort((a, b) => b.ratio - a.ratio)
  }, [bgHex])

  const handleBgChange = useCallback((value: string) => {
    setBgInput(value)
    if (hexToRgb(value)) {
      set({ background: value.startsWith('#') ? value : '#' + value })
    }
  }, [set])

  const handleCopy = useCallback((fg: string) => {
    copyWithFeedback(fg)
  }, [])

  // The sample strip demonstrates the catalog's best foreground on the real
  // background — results are sorted by ratio, so the top row IS the winner.
  // The fallback (used only before any result exists, e.g. the strip rendered
  // from a stale render) picks black or white by which one contrasts harder,
  // so the strip never ships invisible text on its own background again — the
  // muted token it used before sat unreadable on every dark brand color.
  const best = results[0]
  const fallbackFg = bgHex
    ? contrastRatio('#000000', bgHex) >= contrastRatio('#ffffff', bgHex)
      ? '#000000'
      : '#ffffff'
    : '#ffffff'
  const sampleFg = best?.fg ?? fallbackFg

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your colors are processed locally in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="bg-color">Background color</Label>
        <div className="flex gap-2">
          <Input
            id="bg-color"
            type="text"
            value={bgInput}
            onChange={(e) => handleBgChange(e.target.value)}
            placeholder="#1e3a8a"
            className="min-h-11 font-mono"
          />
          <Input
            type="color"
            value={bgHex || '#000000'}
            onChange={(e) => handleBgChange(e.target.value)}
            className="min-h-11 w-14 shrink-0 cursor-pointer p-1"
            aria-label="Pick background color"
          />
        </div>
        {!bgHex && <p className="text-sm text-muted-foreground">Enter a valid hex (e.g. #1e3a8a).</p>}
      </div>
      {bgHex && (
        <div className="space-y-3">
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-4"
            style={{ backgroundColor: bgHex }}
          >
            <p className="text-sm font-medium" style={{ color: sampleFg }}>
              Sample text on your background
            </p>
            {best && (
              <p
                className="font-mono text-xs"
                style={{ color: sampleFg }}
                aria-label={`Best pick ${best.fg}, contrast ratio ${best.ratio.toFixed(2)} to 1, ${best.aaa ? 'AAA' : 'AA'} pass`}
              >
                best pick {best.fg} · {best.ratio.toFixed(2)}:1 {best.aaa ? 'AAA' : 'AA'}
              </p>
            )}
          </div>
          <div className="grid gap-2">
            {results.map((r) => (
              <Card
                key={r.fg}
                className="flex flex-row items-center justify-between gap-3 p-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="h-10 w-10 rounded-md border"
                    style={{ backgroundColor: r.fg }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-mono text-sm">{r.fg}</p>
                    <p className="text-xs text-muted-foreground">Ratio: {r.ratio.toFixed(2)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.aaa ? 'default' : r.aa ? 'secondary' : 'outline'}>
                    {r.aaa ? 'AAA' : r.aa ? 'AA' : 'Fail'}
                  </Badge>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => handleCopy(r.fg)}>
                    Copy
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

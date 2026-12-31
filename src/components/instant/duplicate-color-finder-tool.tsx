'use client'

// Duplicate Color Finder — finds exact and near-duplicate colors in a pasted
// palette using deltaE in Lab space, then outputs a de-duplicated optimized
// palette and a visual swatch strip. All computation happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { tolerance: 2, format: 'hex' }

function hexToRgb(hex: string): [number, number, number] | null {
  const h = hex.replace('#', '').trim()
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToLab(rgb: [number, number, number]): [number, number, number] {
  let [r, g, b] = rgb.map(v => v / 255)
  r = r > 0.04045 ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92
  g = g > 0.04045 ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92
  b = b > 0.04045 ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047
  const y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.0
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const fx = f(x), fy = f(y), fz = f(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

function deltaE(lab1: [number, number, number], lab2: [number, number, number]): number {
  const [l1, a1, b1] = lab1
  const [l2, a2, b2] = lab2
  return Math.sqrt((l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2)
}

function parsePalette(text: string): { name: string; hex: string; rgb: [number, number, number]; lab: [number, number, number] }[] {
  const lines = text.split(/\n|,/).map(l => l.trim()).filter(Boolean)
  const out: { name: string; hex: string; rgb: [number, number, number]; lab: [number, number, number] }[] = []
  for (const line of lines) {
    const match = line.match(/--([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})/) || line.match(/(#[0-9a-fA-F]{6})/)
    if (!match) continue
    const hex = match[1].startsWith('#') ? match[1] : match[2]
    const name = match[1].startsWith('#') ? `color${out.length + 1}` : match[1]
    const rgb = hexToRgb(hex)
    if (!rgb) continue
    out.push({ name, hex: hex.toLowerCase(), rgb, lab: rgbToLab(rgb) })
  }
  return out
}

export function DuplicateColorFinderTool() {
  const [input, setInput] = useState('')
  const [settings, set] = useToolSettings('duplicate-color-finder', DEFAULTS)
  const [result, setResult] = useState<{ clusters: { name: string; hex: string }[][]; pairs: { a: string; b: string; delta: number }[]; optimized: { name: string; hex: string }[] } | null>(null)

  const run = useCallback(() => {
    const colors = parsePalette(input)
    if (colors.length < 2) {
      toast.error('Paste at least two valid hex colors.')
      return
    }
    const clusters: { name: string; hex: string }[][] = []
    const used = new Set<number>()
    const pairs: { a: string; b: string; delta: number }[] = []
    for (let i = 0; i < colors.length; i++) {
      if (used.has(i)) continue
      const cluster = [{ name: colors[i].name, hex: colors[i].hex }]
      used.add(i)
      for (let j = i + 1; j < colors.length; j++) {
        if (used.has(j)) continue
        const d = deltaE(colors[i].lab, colors[j].lab)
        if (d <= settings.tolerance) {
          cluster.push({ name: colors[j].name, hex: colors[j].hex })
          used.add(j)
          pairs.push({ a: colors[i].hex, b: colors[j].hex, delta: Math.round(d * 100) / 100 })
        }
      }
      clusters.push(cluster)
    }
    const optimized = clusters.map(c => c[0])
    setResult({ clusters, pairs, optimized })
    if (pairs.length === 0) toast.success('No duplicates found within tolerance.')
    else toast.success(`Found ${pairs.length} duplicate pair${pairs.length > 1 ? 's' : ''}.`)
  }, [input, settings.tolerance])

  const exportJson = useCallback(() => {
    if (!result) return
    const json = JSON.stringify(result.optimized.map(c => ({ [c.name]: c.hex })), null, 2)
    downloadBlob(new Blob([json], { type: 'application/json' }), 'optimized-palette.json')
  }, [result])

  const swatchStrip = useMemo(() => {
    if (!result) return null
    return (
      <div className="flex h-16 w-full overflow-hidden rounded-md border border-border">
        {result.optimized.map(c => (
          <div key={c.hex} className="flex-1" style={{ backgroundColor: c.hex }} title={`${c.name} ${c.hex}`} />
        ))}
      </div>
    )
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No color data leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="palette-input">Palette (hex or CSS custom properties)</Label>
        <textarea
          id="palette-input"
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm"
          placeholder="--brand: #ff5733&#10;--accent: #ff5a35&#10;#228b22&#10;--muted: #228b22"
          value={input}
          onChange={e => setInput(e.target.value)}
          rows={6}
        />
        <TwoStepClear
          question="Clear the palette?"
          onErase={() => { setInput(''); setResult(null) }}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tolerance-slider">Tolerance (deltaE): {settings.tolerance}</Label>
          <Slider
            id="tolerance-slider"
            min={0}
            max={10}
            step={0.5}
            value={[settings.tolerance]}
            onValueChange={v => set({ tolerance: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="format-select">Output format</Label>
          <Select value={settings.format} onValueChange={v => set({ format: v })}>
            <SelectTrigger id="format-select" className="min-h-11">
              <SelectValue placeholder="Select format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hex">Hex</SelectItem>
              <SelectItem value="css">CSS custom properties</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Find duplicates</Button>
      {result && (
        <div className="space-y-4">
          {swatchStrip}
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Duplicate pairs ({result.pairs.length})</h3>
            {result.pairs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No near-duplicate pairs found.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {result.pairs.map((p, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-md border border-border p-2">
                    <div className="flex h-8 w-8 rounded" style={{ backgroundColor: p.a }} />
                    <div className="flex h-8 w-8 rounded" style={{ backgroundColor: p.b }} />
                    <span className="text-xs text-muted-foreground">ΔE {p.delta}</span>
                    <AlertTriangle className="ml-auto h-4 w-4 text-amber-500" />
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Clusters ({result.clusters.length})</h3>
            <div className="flex flex-wrap gap-2">
              {result.clusters.map((c, i) => (
                <Badge key={i} variant="outline" className="min-h-8">
                  {c.length > 1 && <AlertTriangle className="mr-1 h-3 w-3 text-amber-500" />}
                  {c.map(x => x.hex).join(', ')}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result.optimized.map(c => settings.format === 'css' ? `--${c.name}: ${c.hex};` : c.hex).join('\n'))}>
              <Copy className="mr-2 h-4 w-4" /> Copy optimized
            </Button>
            <Button variant="outline" className="min-h-11" onClick={exportJson}>
              <Download className="mr-2 h-4 w-4" /> Download JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
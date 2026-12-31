'use client'

// Paint Mixing Ratio Calculator — computes exact part volumes from a total
// volume and ratio, with optional hardener/thinner percentage. All math runs
// in the browser, nothing is sent anywhere.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  total: '100',
  unit: 'ml',
  parts: '2',
  a: 2,
  b: 1,
  c: 1,
  extraPct: 0,
  extraType: 'hardener',
}

export function PaintMixingRatioCalcTool() {
  const [settings, set] = useToolSettings('paint-mixing-ratio-calc', DEFAULTS)

  const total = parseFloat(settings.total)
  const valid = !isNaN(total) && total > 0

  const partsCount = settings.parts === '3' ? 3 : 2
  const baseParts = partsCount === 3 ? settings.a + settings.b + settings.c : settings.a + settings.b
  const extraAmt = valid && settings.extraPct > 0 ? (total * settings.extraPct) / 100 : 0
  const coreTotal = valid ? total - extraAmt : 0

  const partVolumes = useMemo(() => {
    if (!valid || baseParts <= 0) return []
    const vols = [settings.a, settings.b]
    if (partsCount === 3) vols.push(settings.c)
    return vols.map((p) => (p / baseParts) * coreTotal)
  }, [valid, baseParts, coreTotal, settings.a, settings.b, settings.c, partsCount])

  const barWidths = useMemo(() => {
    if (!valid || baseParts <= 0) return []
    const vols = partVolumes
    const max = Math.max(...vols, extraAmt, 1)
    return vols.map((v) => (v / max) * 100).concat(extraAmt > 0 ? [(extraAmt / max) * 100] : [])
  }, [valid, baseParts, partVolumes, extraAmt])

  const resultText = useMemo(() => {
    if (!valid) return ''
    const lines = partVolumes.map((v, i) => `Part ${String.fromCharCode(65 + i)}: ${v.toFixed(2)} ${settings.unit}`)
    if (extraAmt > 0) lines.push(`${settings.extraType === 'hardener' ? 'Hardener' : 'Thinner'}: ${extraAmt.toFixed(2)} ${settings.unit}`)
    lines.push(`Total: ${total.toFixed(2)} ${settings.unit}`)
    return lines.join('\n')
  }, [valid, partVolumes, extraAmt, total, settings.unit, settings.extraType])

  const copyResults = useCallback(async () => {
    if (!resultText) {
      toast.error('Enter a valid total volume first.')
      return
    }
    await copyWithFeedback(resultText)
  }, [resultText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All math happens in this tab — your values never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="total-vol">Total volume</Label>
          <div className="flex gap-2">
            <Input
              id="total-vol"
              type="number"
              min="0"
              step="0.5"
              value={settings.total}
              onChange={(e) => set({ total: e.target.value })}
              className="min-h-11"
            />
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger className="w-20 min-h-11" aria-label="Unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ml">ml</SelectItem>
                <SelectItem value="oz">oz</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="parts-select">Mix parts</Label>
          <Select value={settings.parts} onValueChange={(v) => set({ parts: v })}>
            <SelectTrigger id="parts-select" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2">2 parts (A + B)</SelectItem>
              <SelectItem value="3">3 parts (A + B + C)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {['A', 'B', 'C'].slice(0, partsCount).map((label, idx) => (
          <div key={label} className="space-y-2">
            <Label>Part {label}</Label>
            <Slider
              min={1}
              max={10}
              step={1}
              value={[idx === 0 ? settings.a : idx === 1 ? settings.b : settings.c]}
              onValueChange={([v]) =>
                idx === 0 ? set({ a: v }) : idx === 1 ? set({ b: v }) : set({ c: v })
              }
              className="min-h-11"
            />
            <div className="text-center text-sm text-muted-foreground">
              {idx === 0 ? settings.a : idx === 1 ? settings.b : settings.c} part{idx === 0 ? settings.a : idx === 1 ? settings.b : settings.c > 1 ? 's' : ''}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="extra-type">Add</Label>
          <Select value={settings.extraType} onValueChange={(v) => set({ extraType: v })}>
            <SelectTrigger id="extra-type" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="hardener">Hardener</SelectItem>
              <SelectItem value="thinner">Thinner</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="extra-pct">Percentage ({settings.extraPct}%)</Label>
          <Slider
            id="extra-pct"
            min={0}
            max={50}
            step={1}
            value={[settings.extraPct]}
            onValueChange={([v]) => set({ extraPct: v })}
            className="min-h-11"
          />
        </div>
      </div>

      {valid && baseParts > 0 && (
        <div className="space-y-3">
          <div className="flex h-6 w-full overflow-hidden rounded-md border">
            {partVolumes.map((v, i) => (
              <div
                key={i}
                className={i === 0 ? 'bg-blue-500' : i === 1 ? 'bg-amber-500' : 'bg-emerald-500'}
                style={{ width: `${barWidths[i]}%` }}
                title={`Part ${String.fromCharCode(65 + i)}: ${v.toFixed(2)} ${settings.unit}`}
              />
            ))}
            {extraAmt > 0 && (
              <div
                className="bg-gray-400"
                style={{ width: `${barWidths[barWidths.length - 1]}%` }}
                title={`${settings.extraType}: ${extraAmt.toFixed(2)} ${settings.unit}`}
              />
            )}
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {partVolumes.map((v, i) => (
              <span key={i} className="flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${i === 0 ? 'bg-blue-500' : i === 1 ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                Part {String.fromCharCode(65 + i)}: {v.toFixed(2)} {settings.unit}
              </span>
            ))}
            {extraAmt > 0 && (
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-gray-400" />
                {settings.extraType}: {extraAmt.toFixed(2)} {settings.unit}
              </span>
            )}
          </div>
        </div>
      )}

      {resultText && (
        <div className="space-y-2">
          <Label>Results</Label>
          <div className="flex items-start gap-2">
            <pre className="flex-1 whitespace-pre-wrap rounded-md border bg-background p-3 text-sm">{resultText}</pre>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResults}>
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

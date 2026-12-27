'use client'

// Golden Ratio Calculator — computes golden ratio proportions and a Fibonacci
// typographic scale entirely in the browser. No data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PHI = (1 + Math.sqrt(5)) / 2

const DEFAULTS = { mode: 'larger' as 'larger' | 'smaller' }

export function GoldenRatioCalcTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('golden-ratio-calc', DEFAULTS)

  const num = parseFloat(value)
  const valid = value.trim() !== '' && Number.isFinite(num) && num > 0

  const result = useMemo(() => {
    if (!valid) return null
    const base = settings.mode === 'larger' ? num * PHI : num / PHI
    const pair = settings.mode === 'larger' ? num / PHI : num * PHI
    return { base, pair }
  }, [valid, num, settings.mode])

  const scale = useMemo(() => {
    if (!valid) return []
    const seq = [8, 13, 21, 34, 55, 89, 144, 233, 377, 610]
    const base = settings.mode === 'larger' ? num : num / PHI
    return seq.map((n, i) => ({ step: i + 1, fibonacci: n, size: parseFloat((base * n / 8).toFixed(2)) }))
  }, [valid, num, settings.mode])

  const run = useCallback(() => {
    if (!valid) {
      toast.error('Enter a positive number first.')
      return
    }
    if (result) {
      copyWithFeedback(result.base.toFixed(2))
    }
  }, [valid, result])

  const downloadCsv = useCallback(() => {
    if (!valid || !result) {
      toast.error('Nothing to download yet.')
      return
    }
    const lines = [
      'golden ratio calculator',
      'input,' + num,
      'mode,' + settings.mode,
      '',
      'golden result,' + result.base.toFixed(2),
      'complementary,' + result.pair.toFixed(2),
      '',
      'typographic scale (px)',
      'step,fibonacci,size'
    ]
    scale.forEach(row => lines.push(`${row.step},${row.fibonacci},${row.size.toFixed(2)}`))
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    downloadBlob(blob, 'golden-ratio.csv')
  }, [valid, result, num, settings.mode, scale])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab — your numbers never leave this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="golden-input">Base value (px)</Label>
          <Input
            id="golden-input"
            type="number"
            min="0"
            step="any"
            placeholder="e.g. 320"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="golden-mode">Calculation mode</Label>
          <Select
            value={settings.mode}
            onValueChange={(v) => set({ mode: v as 'larger' | 'smaller' })}
          >
            <SelectTrigger id="golden-mode" className="min-h-11 w-full">
              <SelectValue placeholder="Mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="larger">Larger proportion</SelectItem>
              <SelectItem value="smaller">Smaller proportion</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={run} disabled={!valid} className="min-h-11 w-full sm:w-auto">
        Copy golden value
      </Button>

      {result && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border bg-card p-4">
            <p className="text-sm text-muted-foreground">Golden result</p>
            <p className="mt-1 text-2xl font-semibold">{result.base.toFixed(2)}px</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 min-h-11"
              onClick={() => copyWithFeedback(result.base.toFixed(2))}
            >
              Copy
            </Button>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-sm text-muted-foreground">Complementary</p>
            <p className="mt-1 text-2xl font-semibold">{result.pair.toFixed(2)}px</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 min-h-11"
              onClick={() => copyWithFeedback(result.pair.toFixed(2))}
            >
              Copy
            </Button>
          </div>
        </div>
      )}

      {valid && scale.length > 0 && (
        <div className="rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h3 className="font-medium">Typographic scale</h3>
            <p className="text-sm text-muted-foreground">Fibonacci-based sizes from your base value</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="px-4 py-2 text-left font-medium">Step</th>
                  <th className="px-4 py-2 text-left font-medium">Fibonacci</th>
                  <th className="px-4 py-2 text-left font-medium">Size (px)</th>
                  <th className="px-4 py-2 text-left font-medium">Copy</th>
                </tr>
              </thead>
              <tbody>
                {scale.map((row) => (
                  <tr key={row.step} className="border-b last:border-0">
                    <td className="px-4 py-2">{row.step}</td>
                    <td className="px-4 py-2">{row.fibonacci}</td>
                    <td className="px-4 py-2 font-mono">{row.size.toFixed(2)}</td>
                    <td className="px-4 py-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => copyWithFeedback(row.size.toFixed(2))}
                      >
                        Copy
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Button variant="outline" onClick={downloadCsv} disabled={!valid} className="min-h-11 w-full sm:w-auto">
        Download CSV
      </Button>
    </div>
  )
}

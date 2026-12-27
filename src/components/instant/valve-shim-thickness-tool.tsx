'use client'

// Valve Shim Thickness — calculates the replacement shim size from measured
// valve clearance and target gap. Runs entirely on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: '0.20' }

const TARGETS = [
  { label: '0.15 mm', value: '0.15' },
  { label: '0.18 mm', value: '0.18' },
  { label: '0.20 mm', value: '0.20' },
  { label: '0.25 mm', value: '0.25' },
  { label: '0.30 mm', value: '0.30' },
]

const COMMON_SERIES = ['1.20', '1.25', '1.30', '1.35', '1.40', '1.45', '1.50', '1.55', '1.60', '1.65', '1.70', '1.75', '1.80', '1.85', '1.90', '1.95', '2.00', '2.05', '2.10', '2.15', '2.20', '2.25', '2.30', '2.35', '2.40', '2.45', '2.50', '2.55', '2.60', '2.65', '2.70', '2.75', '2.80', '2.85', '2.90', '2.95', '3.00']

export function ValveShimThicknessTool() {
  const [shim, setShim] = useState('')
  const [clearance, setClearance] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [settings, set] = useToolSettings('valve-shim-thickness', DEFAULTS)

  const nearestShim = useCallback((target: number) => {
    return COMMON_SERIES.reduce((prev, curr) => {
      return Math.abs(parseFloat(curr) - target) < Math.abs(parseFloat(prev) - target) ? curr : prev
    }, COMMON_SERIES[0])
  }, [])

  const run = useCallback(() => {
    const shimNum = parseFloat(shim)
    const clearanceNum = parseFloat(clearance)
    const targetNum = parseFloat(settings.target)

    if (isNaN(shimNum) || shimNum <= 0) {
      toast.error('Enter a valid current shim size.')
      return
    }
    if (isNaN(clearanceNum) || clearanceNum < 0) {
      toast.error('Enter a valid measured clearance.')
      return
    }
    if (isNaN(targetNum) || targetNum <= 0) {
      toast.error('Pick a valid target clearance.')
      return
    }

    const diff = clearanceNum - targetNum
    const required = shimNum - diff
    const nearest = nearestShim(required)
    setResult(nearest)
  }, [shim, clearance, settings.target, nearestShim])

  const resultNote = useMemo(() => {
    if (!result) return ''
    const req = parseFloat(result)
    const target = parseFloat(settings.target)
    if (Math.abs(req - target) < 0.01) return 'Exact match in common series.'
    return 'Closest size in the common shim series.'
  }, [result, settings.target])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations run in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shim">Current shim size (mm)</Label>
          <Input
            id="shim"
            type="number"
            step="0.01"
            min="0"
            placeholder="e.g. 1.50"
            value={shim}
            onChange={(e) => setShim(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="clearance">Measured clearance (mm)</Label>
          <Input
            id="clearance"
            type="number"
            step="0.01"
            min="0"
            placeholder="e.g. 0.30"
            value={clearance}
            onChange={(e) => setClearance(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label id="target-label">Target clearance</Label>
        <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
          <SelectTrigger id="target" aria-labelledby="target-label" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select target" />
          </SelectTrigger>
          <SelectContent>
            {TARGETS.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate replacement shim
      </Button>

      {result && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Replacement shim</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl font-bold">{result} mm</span>
              <Badge variant="outline">{resultNote}</Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(`${result} mm`)}
            >
              Copy result
            </Button>
          </CardContent>
        </Card>
      )}

      <Separator />

      <div>
        <h2 className="text-sm font-semibold mb-2">Common shim series (mm)</h2>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_SERIES.map((s) => (
            <Badge key={s} variant="secondary" className="font-mono text-xs">{s}</Badge>
          ))}
        </div>
      </div>
    </div>
  )
}

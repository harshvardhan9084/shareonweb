'use client'

// Spark Plug Gap Gauge — converts gap readings between mm and thou, compares to
// a spec table by ignition type, and gives an over/under/ok verdict. All math
// happens in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { ignition: 'points' }

const SPECS = {
  points: { min: 0.018, max: 0.028 },
  electronic: { min: 0.028, max: 0.045 },
  aftermarket: { min: 0.035, max: 0.050 },
} as const

const IGNITION_LABELS: Record<string, string> = {
  points: 'Points ignition',
  electronic: 'Electronic ignition',
  aftermarket: 'Aftermarket performance',
}

export function ClassicCarGapVernierEyeballTool() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState('mm')
  const [settings, set] = useToolSettings('classic-car-gap-vernier-eyeball', DEFAULTS)

  const parseGap = useCallback(() => {
    const raw = value.trim().replace(',', '.')
    const num = Number(raw)
    if (!raw || Number.isNaN(num)) {
      toast.error('Enter a number for the gap.')
      return null
    }
    const inches = unit === 'mm' ? num / 25.4 : num / 1000
    if (inches < 0.010 || inches > 0.100) {
      toast.warning('That gap is outside the usual 0.010–0.100 in range — double-check your reading.')
    }
    return inches
  }, [value, unit])

  const result = useMemo(() => {
    const inches = parseGap()
    if (inches === null) return null
    const spec = SPECS[settings.ignition as keyof typeof SPECS]
    const minIn = spec.min
    const maxIn = spec.max
    const minMm = minIn * 25.4
    const maxMm = maxIn * 25.4
    const minThou = minIn * 1000
    const maxThou = maxIn * 1000
    const status = inches < minIn ? 'under' : inches > maxIn ? 'over' : 'ok'
    const deviation = inches < minIn ? minIn - inches : inches > maxIn ? inches - maxIn : 0
    const deviationPct = Math.min(100, Math.round((deviation / maxIn) * 100))
    return { inches, minIn, maxIn, minMm, maxMm, minThou, maxThou, status, deviation, deviationPct }
  }, [value, unit, settings.ignition, parseGap])

  const note = useCallback(() => {
    if (!result) return
    const label = IGNITION_LABELS[settings.ignition]
    const lines = [
      `Spark plug gap check (${label}):`,
      `Current: ${(result.inches * 1000).toFixed(1)} thou (${(result.inches * 25.4).toFixed(2)} mm)`,
      `Spec: ${result.minThou.toFixed(1)}–${result.maxThou.toFixed(1)} thou (${result.minMm.toFixed(2)}–${result.maxMm.toFixed(2)} mm)`,
    ]
    if (result.status === 'ok') {
      lines.push('Verdict: within spec — no adjustment needed.')
    } else if (result.status === 'under') {
      lines.push(`Verdict: too small by ${(result.deviation * 1000).toFixed(1)} thou. Open the gap gently with a feeler gauge or gap tool.`)
    } else {
      lines.push(`Verdict: too large by ${(result.deviation * 1000).toFixed(1)} thou. Tap the ground electrode on a hard surface to close it slightly.`)
    }
    copyWithFeedback(lines.join('\n'))
  }, [result, settings.ignition])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversion and comparison math happens in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ignition">Ignition type</Label>
        <Select value={settings.ignition} onValueChange={(v) => set({ ignition: v })}>
          <SelectTrigger id="ignition" className="min-h-11">
            <SelectValue placeholder="Select ignition type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="points">Points ignition</SelectItem>
            <SelectItem value="electronic">Electronic ignition</SelectItem>
            <SelectItem value="aftermarket">Aftermarket performance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="gap">Current gap</Label>
        <div className="flex gap-2">
          <Input
            id="gap"
            type="text"
            inputMode="decimal"
            placeholder={unit === 'mm' ? 'e.g. 0.70' : 'e.g. 28'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mm">mm</SelectItem>
              <SelectItem value="thou">thou</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {result && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Verdict</span>
            <span
              className={
                result.status === 'ok'
                  ? 'inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800'
                  : result.status === 'under'
                    ? 'inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800'
                    : 'inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-800'
              }
            >
              {result.status === 'ok' ? 'In spec' : result.status === 'under' ? 'Under spec' : 'Over spec'}
            </span>
          </div>

          <div className="space-y-1 text-sm text-muted-foreground">
            <p>
              Current: {(result.inches * 1000).toFixed(1)} thou ({(result.inches * 25.4).toFixed(2)} mm)
            </p>
            <p>
              Spec: {result.minThou.toFixed(1)}–{result.maxThou.toFixed(1)} thou ({result.minMm.toFixed(2)}–{result.maxMm.toFixed(2)} mm)
            </p>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-foreground transition-all"
              style={{ width: `${Math.max(2, 100 - result.deviationPct)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {result.status === 'ok'
              ? 'Your gap is within the recommended range.'
              : `Deviation: ${(result.deviation * 1000).toFixed(1)} thou ${result.status === 'under' ? 'under' : 'over'} spec.`}
          </p>

          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={note}>
            Copy fix-it note
          </Button>
        </div>
      )}
    </div>
  )
}

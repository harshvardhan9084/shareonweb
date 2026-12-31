'use client'

// Alternator Ripple Meter — rates alternator diodes from AC ripple voltage
// measured across the battery. All math runs in this tab; no data is sent
// anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { systemVoltage: '12' }

const PASS_VOLTAGE: Record<string, number> = { '12': 0.15, '6': 0.075 }
const CAUTION_VOLTAGE: Record<string, number> = { '12': 0.35, '6': 0.175 }

export function ClassicCarAlternatorRippleTesterTool() {
  const [rippleMv, setRippleMv] = useState('')
  const [result, setResult] = useState<{ rating: string; note: string } | null>(null)
  const [settings, set] = useToolSettings('classic-car-alternator-ripple-tester', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = rippleMv.trim()
    if (!trimmed) {
      toast.error('Enter the AC millivolts you measured.')
      return
    }
    const mv = Number(trimmed)
    if (!Number.isFinite(mv) || mv < 0) {
      toast.error('Enter a positive number for millivolts.')
      return
    }

    const volts = mv / 1000
    if (volts > 5) {
      setResult({ rating: 'warning', note: `Warning: ${volts.toFixed(2)}V ripple is unrealistically high — check your multimeter leads and connections.` })
      return
    }

    const pass = PASS_VOLTAGE[settings.systemVoltage]
    const caution = CAUTION_VOLTAGE[settings.systemVoltage]

    if (volts < pass) {
      setResult({ rating: 'pass', note: `Ripple ${volts.toFixed(3)}V is under ${pass.toFixed(3)}V — diodes are healthy.` })
    } else if (volts <= caution) {
      setResult({ rating: 'caution', note: `Ripple ${volts.toFixed(3)}V is between ${pass.toFixed(3)}V and ${caution.toFixed(3)}V — diodes are weak, monitor closely.` })
    } else {
      setResult({ rating: 'fail', note: `Ripple ${volts.toFixed(3)}V exceeds ${caution.toFixed(3)}V — a diode is failing; replace the rectifier or alternator.` })
    }
  }, [rippleMv, settings.systemVoltage])

  const clear = useCallback(() => {
    setRippleMv('')
    setResult(null)
  }, [])

  const ratingColor =
    result?.rating === 'pass'
      ? 'bg-green-500'
      : result?.rating === 'caution'
        ? 'bg-yellow-500'
        : result?.rating === 'fail'
          ? 'bg-red-500'
          : 'bg-muted'

  const ratingLabel =
    result?.rating === 'pass'
      ? 'Pass'
      : result?.rating === 'caution'
        ? 'Caution'
        : result?.rating === 'fail'
          ? 'Fail'
          : 'Ready'

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements are processed in this tab. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="ripple-mv">AC ripple (millivolts)</Label>
        <Input
          id="ripple-mv"
          type="number"
          min="0"
          step="0.1"
          placeholder="e.g. 120"
          value={rippleMv}
          onChange={(e) => setRippleMv(e.target.value)}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">Measure across the battery terminals with the engine running.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="system-voltage">System voltage</Label>
        <Select
          value={settings.systemVoltage}
          onValueChange={(v) => set({ systemVoltage: v })}
        >
          <SelectTrigger id="system-voltage" className="min-h-11 w-full">
            <SelectValue placeholder="Select system voltage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="12">12V</SelectItem>
            <SelectItem value="6">6V</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Test diodes
        </Button>
        <TwoStepClear
          question="Clear the ripple reading and result?"
          onErase={clear}
          className="min-h-11 w-full sm:w-auto"
        />
      </div>

      {result && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="flex items-center gap-3">
            <span className={`h-4 w-4 rounded-full ${ratingColor}`} aria-hidden="true" />
            <span className="text-lg font-semibold">{ratingLabel}</span>
          </div>
          {result.rating === 'warning' ? (
            <p className="font-bold text-red-600">{result.note}</p>
          ) : (
            <p className="text-sm">{result.note}</p>
          )}
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(`${ratingLabel}: ${result.note} (${settings.systemVoltage}V system)`)}
          >
            Copy service note
          </Button>
        </div>
      )}
    </div>
  )
}

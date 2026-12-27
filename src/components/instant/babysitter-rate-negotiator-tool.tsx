'use client'

// Babysitter Rate Negotiator — computes a fair hourly rate range and tip
// suggestions based on local average, number of kids, hours, certifications,
// driving, and optional responsibility premiums. Everything stays on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  avgRate: '22',
  kids: '1',
  hours: '4',
  certified: false,
  drives: false,
  responsibility: false,
  bedtime: false,
  cooking: false,
  homework: false,
}

export function BabysitterRateNegotiatorTool() {
  const [settings, set] = useToolSettings('babysitter-rate-negotiator', DEFAULTS)
  const [result, setResult] = useState('')

  const compute = useCallback(() => {
    const avg = parseFloat(settings.avgRate)
    const kids = parseInt(settings.kids, 10)
    const hours = parseFloat(settings.hours)
    if (!avg || avg <= 0 || !kids || kids <= 0 || !hours || hours <= 0) {
      toast.error('Enter a positive local rate, number of kids, and hours.')
      return
    }

    let low = avg * (1 + (kids - 1) * 0.15)
    let high = avg * (1 + (kids - 1) * 0.25)

    if (settings.certified) {
      low += 2
      high += 3
    }
    if (settings.drives) {
      low += 1
      high += 2
    }
    if (settings.responsibility) {
      if (settings.bedtime) {
        low += 1.5
        high += 2.5
      }
      if (settings.cooking) {
        low += 1.5
        high += 2.5
      }
      if (settings.homework) {
        low += 1
        high += 2
      }
    }

    low = Math.round(low * 100) / 100
    high = Math.round(high * 100) / 100
    const totalLow = Math.round(low * hours * 100) / 100
    const totalHigh = Math.round(high * hours * 100) / 100
    const tip10 = Math.round(totalLow * 0.1 * 100) / 100
    const tip15 = Math.round(totalHigh * 0.15 * 100) / 100
    const tip20 = Math.round(totalHigh * 0.2 * 100) / 100

    const blurb =
      `Suggested rate: $${low.toFixed(2)}–$${high.toFixed(2)} per hour for ${kids} kid(s) over ${hours} hr(s). ` +
      `Total: $${totalLow.toFixed(2)}–$${totalHigh.toFixed(2)}. ` +
      `Tip: $${tip10.toFixed(2)} (10%), $${tip15.toFixed(2)} (15%), or $${tip20.toFixed(2)} (20%).`
    setResult(blurb)
  }, [settings])

  const clearAll = useCallback(() => {
    set(DEFAULTS)
    setResult('')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All rate math happens in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="avg-rate">Local average hourly rate ($)</Label>
          <Input
            id="avg-rate"
            type="number"
            min="0"
            step="0.5"
            value={settings.avgRate}
            onChange={(e) => set({ avgRate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="kids">Number of kids</Label>
          <Input
            id="kids"
            type="number"
            min="1"
            step="1"
            value={settings.kids}
            onChange={(e) => set({ kids: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Number of hours</Label>
          <Input
            id="hours"
            type="number"
            min="0.5"
            step="0.5"
            value={settings.hours}
            onChange={(e) => set({ hours: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="certified"
            checked={settings.certified}
            onCheckedChange={(v) => set({ certified: v })}
          />
          <Label htmlFor="certified">Has certifications</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="drives"
            checked={settings.drives}
            onCheckedChange={(v) => set({ drives: v })}
          />
          <Label htmlFor="drives">Can drive</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="responsibility"
            checked={settings.responsibility}
            onCheckedChange={(v) => set({ responsibility: v })}
          />
          <Label htmlFor="responsibility">Rate by responsibility</Label>
        </div>
      </div>

      {settings.responsibility && (
        <div className="grid gap-3 rounded-md border p-4 sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <Switch
              id="bedtime"
              checked={settings.bedtime}
              onCheckedChange={(v) => set({ bedtime: v })}
            />
            <Label htmlFor="bedtime">Bedtime</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="cooking"
              checked={settings.cooking}
              onCheckedChange={(v) => set({ cooking: v })}
            />
            <Label htmlFor="cooking">Cooking</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="homework"
              checked={settings.homework}
              onCheckedChange={(v) => set({ homework: v })}
            />
            <Label htmlFor="homework">Homework help</Label>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={compute} className="min-h-11 w-full sm:w-auto">
          Calculate rate
        </Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={clearAll}
          trigger="Clear"
          confirmLabel="Yes, clear"
          keepLabel="Keep"
        />
      </div>

      {result && (
        <div className="flex flex-col gap-2 rounded-md border bg-background p-4">
          <p className="text-sm">{result}</p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy message
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
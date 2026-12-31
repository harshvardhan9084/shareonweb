'use client'

// Energy Cost Estimator — estimates monthly electricity costs from wattage,
// daily usage hours, and a per-kWh rate. All math happens in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rate: 0.15,
  devices: [{ name: '', watts: 100, hours: 4 }],
}

interface Device {
  name: string
  watts: number
  hours: number
}

export function EnergyCostTool() {
  const [settings, set] = useToolSettings('energy-cost', DEFAULTS)
  const [rateInput, setRateInput] = useState(String(settings.rate))
  const [result, setResult] = useState<{ daily: number; monthly: number } | null>(null)

  const updateDevice = useCallback(
    (index: number, patch: Partial<Device>) => {
      set({
        devices: settings.devices.map((d, i) =>
          i === index ? { ...d, ...patch } : d
        ),
      })
    },
    [settings.devices, set]
  )

  const addDevice = useCallback(() => {
    set({ devices: [...settings.devices, { name: '', watts: 100, hours: 4 }] })
  }, [settings.devices, set])

  const removeDevice = useCallback(
    (index: number) => {
      set({ devices: settings.devices.filter((_, i) => i !== index) })
    },
    [settings.devices, set]
  )

  const run = useCallback(() => {
    const rate = parseFloat(rateInput)
    if (isNaN(rate) || rate < 0) {
      toast.error('Enter a valid electricity rate.')
      return
    }

    let totalDaily = 0
    let valid = false

    for (const d of settings.devices) {
      const watts = d.watts
      const hours = d.hours
      if (isNaN(watts) || watts < 0 || isNaN(hours) || hours < 0) {
        toast.error('Check your device wattage and hours.')
        return
      }
      if (watts > 0 && hours > 0) {
        totalDaily += (watts / 1000) * hours
        valid = true
      }
    }

    if (!valid) {
      toast.error('Add at least one device with wattage and hours.')
      return
    }

    const daily = totalDaily * rate
    const monthly = daily * 30
    set({ rate })
    setResult({ daily, monthly })
  }, [rateInput, settings.devices, set])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Estimated cost: $${result.daily.toFixed(2)}/day, $${result.monthly.toFixed(2)}/month`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab with plain math. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="rate">Electricity rate ($/kWh)</Label>
        <Input
          id="rate"
          type="number"
          min="0"
          step="0.01"
          value={rateInput}
          onChange={(e) => setRateInput(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-3">
        {settings.devices.map((device, i) => (
          <Card key={i}>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`device-name-${i}`}>Device {i + 1}</Label>
                {settings.devices.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11"
                    onClick={() => removeDevice(i)}
                    aria-label={`Remove device ${i + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <Input
                id={`device-name-${i}`}
                placeholder="Device name (optional)"
                value={device.name}
                onChange={(e) => updateDevice(i, { name: e.target.value })}
                className="min-h-11"
              />
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor={`watts-${i}`}>Wattage (W)</Label>
                  <Input
                    id={`watts-${i}`}
                    type="number"
                    min="0"
                    step="1"
                    value={device.watts}
                    onChange={(e) => updateDevice(i, { watts: parseFloat(e.target.value) || 0 })}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`hours-${i}`}>Hours/day</Label>
                  <Input
                    id={`hours-${i}`}
                    type="number"
                    min="0"
                    max="24"
                    step="0.5"
                    value={device.hours}
                    onChange={(e) => updateDevice(i, { hours: parseFloat(e.target.value) || 0 })}
                    className="min-h-11"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Button
        variant="outline"
        className="min-h-11 w-full"
        onClick={addDevice}
      >
        <Plus className="mr-2 h-4 w-4" />
        Add device
      </Button>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Estimate cost
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border bg-background p-4">
              <p className="text-sm text-muted-foreground">Per day</p>
              <p className="text-2xl font-semibold">${result.daily.toFixed(2)}</p>
            </div>
            <div className="rounded-md border bg-background p-4">
              <p className="text-sm text-muted-foreground">Per month (30 days)</p>
              <p className="text-2xl font-semibold">${result.monthly.toFixed(2)}</p>
            </div>
          </div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={copyResult}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}

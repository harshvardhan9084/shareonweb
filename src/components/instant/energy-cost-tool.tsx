'use client'

// Energy Cost Estimator — estimates electricity costs from device wattage
// and usage hours. All math happens locally in the browser; nothing is sent
// anywhere.

import { useCallback, useMemo } from 'react'
import { Copy, Download, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = [
  { label: 'LED light bulb', watts: 10 },
  { label: 'Laptop', watts: 60 },
  { label: 'Desktop PC', watts: 300 },
  { label: 'Refrigerator', watts: 150 },
  { label: 'Air conditioner', watts: 1500 },
  { label: 'Electric heater', watts: 1500 },
]

export function EnergyCostTool() {
  const [settings, setSettings] = useToolSettings('energy-cost-settings-v1', {
    watts: '100',
    hours: '4',
    rate: '0.15',
    preset: '',
  })

  const watts = parseFloat(settings.watts)
  const hours = parseFloat(settings.hours)
  const rate = parseFloat(settings.rate)

  const result = useMemo(() => {
    if (!isFinite(watts) || watts <= 0 || !isFinite(hours) || hours < 0 || !isFinite(rate) || rate < 0) {
      return null
    }
    const kwhPerDay = (watts * hours) / 1000
    const daily = kwhPerDay * rate
    const monthly = daily * 30.44
    const yearly = daily * 365.25
    return { kwhPerDay, daily, monthly, yearly }
  }, [watts, hours, rate])

  const handlePreset = useCallback((value: string) => {
    const preset = PRESETS.find((p) => p.label === value)
    if (preset) {
      setSettings({ ...settings, preset: preset.label, watts: String(preset.watts) })
    }
  }, [settings, setSettings])

  const copyResult = useCallback(() => {
    if (!result) {
      toast.error('Enter valid wattage, hours, and rate first.')
      return
    }
    const text = `Daily: $${result.daily.toFixed(2)}\nMonthly: $${result.monthly.toFixed(2)}\nYearly: $${result.yearly.toFixed(2)}`
    copyWithFeedback(text)
  }, [result])

  const downloadResult = useCallback(() => {
    if (!result) {
      toast.error('Enter valid wattage, hours, and rate first.')
      return
    }
    const date = new Date().toISOString().slice(0, 10)
    const content = `Energy Cost Estimate (${date})\nWattage: ${watts} W\nDaily usage: ${hours} h\nRate: $${rate} / kWh\n\nEnergy per day: ${result.kwhPerDay.toFixed(3)} kWh\nDaily cost: $${result.daily.toFixed(2)}\nMonthly cost: $${result.monthly.toFixed(2)}\nYearly cost: $${result.yearly.toFixed(2)}`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('energy-cost-estimate.txt'))
  }, [result, watts, hours, rate])

  const inputClass = 'min-h-11'

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="preset">Device preset (optional)</Label>
        <Select value={settings.preset} onValueChange={handlePreset}>
          <SelectTrigger id="preset" className={inputClass}>
            <SelectValue placeholder="Choose a common device…" />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.label} value={p.label}>{p.label} — {p.watts} W</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="watts">Wattage (W)</Label>
          <Input
            id="watts"
            type="number"
            min="1"
            step="1"
            inputMode="decimal"
            value={settings.watts}
            onChange={(e) => setSettings({ ...settings, watts: e.target.value })}
            className={inputClass}
            placeholder="e.g. 100"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Hours per day</Label>
          <Input
            id="hours"
            type="number"
            min="0"
            step="0.5"
            inputMode="decimal"
            value={settings.hours}
            onChange={(e) => setSettings({ ...settings, hours: e.target.value })}
            className={inputClass}
            placeholder="e.g. 4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Rate ($ / kWh)</Label>
          <Input
            id="rate"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={settings.rate}
            onChange={(e) => setSettings({ ...settings, rate: e.target.value })}
            className={inputClass}
            placeholder="e.g. 0.15"
          />
        </div>
      </div>

      {result ? (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          <div className="flex items-center gap-2 font-medium">
            <Zap className="h-4 w-4 text-yellow-500" />
            Estimated cost
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xs text-muted-foreground">Daily</div>
              <div className="text-lg font-semibold">${result.daily.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Monthly</div>
              <div className="text-lg font-semibold">${result.monthly.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Yearly</div>
              <div className="text-lg font-semibold">${result.yearly.toFixed(2)}</div>
            </div>
          </div>
          <div className="text-xs text-muted-foreground text-center pt-1">
            {result.kwhPerDay.toFixed(3)} kWh per day
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Enter wattage, hours, and rate to see your estimate.
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <Button onClick={copyResult} className="min-h-11 flex-1" disabled={!result}>
          <Copy className="mr-2 h-4 w-4" /> Copy results
        </Button>
        <Button onClick={downloadResult} variant="outline" className="min-h-11 flex-1" disabled={!result}>
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
'use client'

// Power Cost Calculator — estimates appliance energy cost from wattage, hours,
// and electricity rate. All math is done locally in this tab; nothing is sent
// anywhere. Uses browser-native number parsing and formatting.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = [
  { name: 'LED TV (55 in)', watts: 100 },
  { name: 'Refrigerator', watts: 150 },
  { name: 'Washing Machine', watts: 500 },
  { name: 'Microwave Oven', watts: 1000 },
  { name: 'Air Conditioner (1.5 ton)', watts: 1500 },
  { name: 'Laptop Charger', watts: 65 },
  { name: 'Desktop Computer', watts: 300 },
  { name: 'Ceiling Fan', watts: 75 },
  { name: 'Electric Kettle', watts: 1500 },
  { name: 'Hair Dryer', watts: 1800 },
  { name: 'Space Heater', watts: 1500 },
]

const DEFAULT_RATE = 0.15
const DEFAULT_HOURS = 4

interface Result {
  dailyKwh: number
  monthlyKwh: number
  dailyCost: number
  monthlyCost: number
  yearlyCost: number
}

export function PowerCalcTool() {
  const settings = useToolSettings('sow-power-calc-settings-v1', {
    rate: DEFAULT_RATE,
    hours: DEFAULT_HOURS,
    preset: 'LED TV (55 in)',
    customWatts: '',
  })

  const [watts, setWatts] = useState(100)
  const [hours, setHours] = useState(settings.hours.toString())
  const [rate, setRate] = useState(settings.rate.toString())
  const [preset, setPreset] = useState(settings.preset)
  const [customWatts, setCustomWatts] = useState(settings.customWatts)

  const selectedPreset = PRESETS.find((p) => p.name === preset)

  const handlePresetChange = useCallback(
    (value: string) => {
      setPreset(value)
      const p = PRESETS.find((item) => item.name === value)
      if (p) {
        setWatts(p.watts)
        setCustomWatts('')
      }
    },
    []
  )

  const handleCustomWatts = useCallback(
    (value: string) => {
      setCustomWatts(value)
      const n = parseFloat(value)
      if (!Number.isNaN(n) && n > 0) setWatts(n)
    },
    []
  )

  const result = useMemo<Result | null>(() => {
    const h = parseFloat(hours)
    const r = parseFloat(rate)
    if (Number.isNaN(watts) || watts <= 0) return null
    if (Number.isNaN(h) || h <= 0 || h > 24) return null
    if (Number.isNaN(r) || r <= 0) return null
    const dailyKwh = (watts / 1000) * h
    const monthlyKwh = dailyKwh * 30
    const dailyCost = dailyKwh * r
    const monthlyCost = monthlyKwh * r
    const yearlyCost = monthlyCost * 12
    return { dailyKwh, monthlyKwh, dailyCost, monthlyCost, yearlyCost }
  }, [watts, hours, rate])

  const handleCalculate = useCallback(() => {
    if (!result) {
      toast.error('Check your numbers — wattage, hours, and rate must be positive.')
      return
    }
    settings.rate = parseFloat(rate)
    settings.hours = parseFloat(hours)
    settings.preset = preset
    settings.customWatts = customWatts
    toast.success('Cost estimate updated.')
  }, [result, rate, hours, preset, customWatts, settings])

  const handleCopy = useCallback(() => {
    if (!result) return
    const lines = [
      'Power Cost Estimate',
      '─────────────────',
      `Appliance: ${preset}`,
      `Wattage: ${watts} W`,
      `Daily use: ${hours} hours`,
      `Rate: $${rate} per kWh`,
      '',
      `Daily energy: ${result.dailyKwh.toFixed(2)} kWh`,
      `Monthly energy: ${result.monthlyKwh.toFixed(2)} kWh`,
      `Daily cost: $${result.dailyCost.toFixed(2)}`,
      `Monthly cost: $${result.monthlyCost.toFixed(2)}`,
      `Yearly cost: $${result.yearlyCost.toFixed(2)}`,
    ]
    copyWithFeedback(lines.join('\n'))
  }, [result, preset, watts, hours, rate])

  const handleDownload = useCallback(() => {
    if (!result) return
    const lines = [
      'Power Cost Estimate',
      '─────────────────',
      `Appliance: ${preset}`,
      `Wattage: ${watts} W`,
      `Daily use: ${hours} hours`,
      `Rate: $${rate} per kWh`,
      '',
      `Daily energy: ${result.dailyKwh.toFixed(2)} kWh`,
      `Monthly energy: ${result.monthlyKwh.toFixed(2)} kWh`,
      `Daily cost: $${result.dailyCost.toFixed(2)}`,
      `Monthly cost: $${result.monthlyCost.toFixed(2)}`,
      `Yearly cost: $${result.yearlyCost.toFixed(2)}`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('power-cost-estimate.txt'))
  }, [result, preset, watts, hours, rate])

  const handleReset = useCallback(() => {
    setPreset('LED TV (55 in)')
    setWatts(100)
    setHours(DEFAULT_HOURS.toString())
    setRate(DEFAULT_RATE.toString())
    setCustomWatts('')
  }, [])

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3">
        <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <p className="text-sm text-muted-foreground">
          Everything runs in this tab. Your usage and rates never leave your device.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="preset">Appliance preset</Label>
        <Select value={preset} onValueChange={handlePresetChange}>
          <SelectTrigger id="preset" className="min-h-11 w-full">
            <SelectValue placeholder="Choose an appliance" />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.name} value={p.name}>
                {p.name} ({p.watts} W)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="custom-watts">Or custom wattage (W)</Label>
        <Input
          id="custom-watts"
          type="number"
          min="1"
          step="1"
          placeholder="e.g. 800"
          value={customWatts}
          onChange={(e) => handleCustomWatts(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="hours">Hours per day</Label>
          <Input
            id="hours"
            type="number"
            min="0.5"
            max="24"
            step="0.5"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Electricity rate ($/kWh)</Label>
          <Input
            id="rate"
            type="number"
            min="0.01"
            step="0.01"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCalculate} className="min-h-11 flex-1 sm:flex-none">
          Calculate
        </Button>
        <Button
          variant="outline"
          onClick={handleReset}
          className="min-h-11"
          aria-label="Reset all inputs"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>

      {result && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-md bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Daily energy</p>
              <p className="mt-1 text-lg font-semibold">{result.dailyKwh.toFixed(2)} kWh</p>
            </div>
            <div className="rounded-md bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Monthly energy</p>
              <p className="mt-1 text-lg font-semibold">{result.monthlyKwh.toFixed(2)} kWh</p>
            </div>
            <div className="col-span-2 rounded-md bg-muted/40 p-3 sm:col-span-1">
              <p className="text-xs text-muted-foreground">Daily cost</p>
              <p className="mt-1 text-lg font-semibold">${result.dailyCost.toFixed(2)}</p>
            </div>
            <div className="rounded-md bg-amber-50 p-3 dark:bg-amber-950/30">
              <p className="text-xs text-muted-foreground">Monthly cost</p>
              <p className="mt-1 text-xl font-bold text-amber-700 dark:text-amber-400">
                ${result.monthlyCost.toFixed(2)}
              </p>
            </div>
            <div className="rounded-md bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Yearly cost</p>
              <p className="mt-1 text-lg font-semibold">${result.yearlyCost.toFixed(2)}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

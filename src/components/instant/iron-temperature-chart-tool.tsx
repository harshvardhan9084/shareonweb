'use client'

// Iron Temperature Guide — the fabric care symbol to iron dial setting reference
// chart and calculator. Everything stays on this device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const DEFAULTS = { fiber: 'cotton', mode: 'steam' }

const FIBER_DATA = {
  cotton: { celsius: 200, warning: 'Safe for cotton. Use high heat, but avoid scorching.' },
  silk: { celsius: 148, warning: 'No steam on silk — it can leave water spots. Iron inside out.' },
  polyester: { celsius: 148, warning: 'Use low heat. Polyester can melt if too hot.' },
}

function toFahrenheit(celsius: number): number {
  return Math.round((celsius * 9) / 5 + 32)
}

export function IronTemperatureChartTool() {
  const [settings, set] = useToolSettings('iron-temperature-chart', DEFAULTS)
  const fiber = FIBER_DATA[settings.fiber as keyof typeof FIBER_DATA]

  const result = useMemo(() => {
    const celsius = fiber.celsius
    const fahrenheit = toFahrenheit(celsius)
    const modeNote = settings.mode === 'steam' ? 'Steam recommended for this fiber.' : 'Dry iron with a light touch.'
    return { celsius, fahrenheit, modeNote, warning: fiber.warning }
  }, [settings.fiber, settings.mode, fiber])

  const printCheatSheet = useCallback(() => {
    const sheet = [
      'IRON TEMPERATURE CHEAT SHEET',
      '==============================',
      '',
      `Fiber: ${settings.fiber.toUpperCase()}`,
      `Mode: ${settings.mode.toUpperCase()}`,
      `Temperature: ${result.celsius}°C / ${result.fahrenheit}°F`,
      '',
      `Warning: ${result.warning}`,
      `Note: ${result.modeNote}`,
      '',
      'Runs entirely on your device.',
    ].join('\n')
    const blob = new Blob([sheet], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'iron-temperature-cheat-sheet.txt')
    toast.success('Cheat sheet downloaded.')
  }, [settings, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your fabric selection and settings stay on this device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fiber-select">Fiber type</Label>
          <Select value={settings.fiber} onValueChange={(v) => set({ fiber: v })}>
            <SelectTrigger id="fiber-select" className="min-h-11">
              <span>{settings.fiber}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="mode-select">Finishing style</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
            <SelectTrigger id="mode-select" className="min-h-11">
              <span>{settings.mode}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Recommended temperature</p>
            <p className="text-2xl font-semibold">
              {result.celsius}°C / {result.fahrenheit}°F
            </p>
          </div>
          <Badge variant="secondary" className="min-h-8">
            {settings.fiber}
          </Badge>
        </div>
        <Separator className="my-3" />
        <p className="text-sm">{result.modeNote}</p>
        <p className="mt-2 text-sm font-medium text-amber-600">{result.warning}</p>
      </div>

      <Button onClick={printCheatSheet} className="min-h-11 w-full sm:w-auto">
        Download cheat sheet
      </Button>
    </div>
  )
}

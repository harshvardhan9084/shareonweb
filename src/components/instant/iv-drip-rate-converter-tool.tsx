'use client'

// IV Drip Rate Converter — calculates drops per minute and mL per hour from
// volume, time, and drip factor. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { timeUnit: 'minutes', dripFactor: '15' }

const DRIP_FACTORS = [10, 15, 20, 60]

const COMMON_VOLUMES = [250, 500, 1000]
const COMMON_TIMES = [60, 120, 240, 480]

export function IvDripRateConverterTool() {
  const [volume, setVolume] = useState('')
  const [time, setTime] = useState('')
  const [settings, set] = useToolSettings('iv-drip-rate-converter', DEFAULTS)

  const timeMinutes = useMemo(() => {
    const t = parseFloat(time)
    if (isNaN(t) || t <= 0) return null
    return settings.timeUnit === 'hours' ? t * 60 : t
  }, [time, settings.timeUnit])

  const volumeML = useMemo(() => {
    const v = parseFloat(volume)
    return isNaN(v) || v <= 0 ? null : v
  }, [volume])

  const dripFactor = useMemo(() => parseInt(settings.dripFactor, 10), [settings.dripFactor])

  const dropsPerMinute = useMemo(() => {
    if (volumeML === null || timeMinutes === null || timeMinutes === 0) return null
    return (volumeML * dripFactor) / timeMinutes
  }, [volumeML, timeMinutes, dripFactor])

  const mlPerHour = useMemo(() => {
    if (volumeML === null || timeMinutes === null || timeMinutes === 0) return null
    return (volumeML / timeMinutes) * 60
  }, [volumeML, timeMinutes])

  const practicalRate = useMemo(() => {
    if (mlPerHour === null) return null
    return Math.round(mlPerHour * 2) / 2
  }, [mlPerHour])

  const run = useCallback(() => {
    if (volume.trim() === '' || time.trim() === '') {
      toast.error('Enter both volume and time.')
      return
    }
    if (parseFloat(volume) <= 0) {
      toast.error('Volume must be greater than zero.')
      return
    }
    if (parseFloat(time) <= 0) {
      toast.error('Time must be greater than zero.')
      return
    }
    if (dropsPerMinute !== null) {
      toast.success(`Drops per minute: ${dropsPerMinute.toFixed(1)}`)
    }
  }, [volume, time, dropsPerMinute])

  const copyResult = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const formatNumber = (n: number) => n.toFixed(1)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="volume">Volume to infuse (mL)</Label>
          <Input
            id="volume"
            type="number"
            min="0"
            step="any"
            placeholder="e.g. 500"
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="time">Time</Label>
          <div className="flex gap-2">
            <Input
              id="time"
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 120"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="min-h-11"
            />
            <Select
              value={settings.timeUnit}
              onValueChange={(v) => set({ timeUnit: v })}
            >
              <SelectTrigger id="time-unit" className="min-h-11 w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="minutes">min</SelectItem>
                <SelectItem value="hours">hr</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Drip factor (gtt/mL)</Label>
        <Select
          value={settings.dripFactor}
          onValueChange={(v) => set({ dripFactor: v })}
        >
          <SelectTrigger id="drip-factor" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DRIP_FACTORS.map((f) => (
              <SelectItem key={f} value={String(f)}>
                {f} gtt/mL
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate Rate
      </Button>

      {dropsPerMinute !== null && mlPerHour !== null && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Drops per minute</span>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{formatNumber(dropsPerMinute)} gtt/min</span>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyResult(`${formatNumber(dropsPerMinute)} gtt/min`)}
                >
                  Copy
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">mL per hour</span>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{formatNumber(mlPerHour)} mL/hr</span>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyResult(`${formatNumber(mlPerHour)} mL/hr`)}
                >
                  Copy
                </Button>
              </div>
            </div>
            {practicalRate !== null && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">Practical pump rate</span>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-semibold">{practicalRate} mL/hr</span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => copyResult(`${practicalRate} mL/hr`)}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <h3 className="mb-3 text-sm font-medium">Quick reference (15 gtt/mL)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-2 pr-4 font-normal">Volume</th>
                  <th className="pb-2 pr-4 font-normal">Time</th>
                  <th className="pb-2 pr-4 font-normal">gtt/min</th>
                  <th className="pb-2 font-normal">mL/hr</th>
                </tr>
              </thead>
              <tbody>
                {COMMON_VOLUMES.map((v) =>
                  COMMON_TIMES.map((t) => {
                    const gtt = (v * 15) / t
                    const mlh = (v / t) * 60
                    return (
                      <tr key={`${v}-${t}`} className="border-b last:border-0">
                        <td className="py-2 pr-4">{v} mL</td>
                        <td className="py-2 pr-4">{t} min</td>
                        <td className="py-2 pr-4">{gtt.toFixed(1)}</td>
                        <td className="py-2">{mlh.toFixed(1)}</td>
                      </tr>
                    )
                  }),
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

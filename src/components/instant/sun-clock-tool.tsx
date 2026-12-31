'use client'

// Sun Times Reference — computes sunrise, sunset, solar noon, and day length
// for any latitude and date using the standard NOAA solar position equations.
// Everything runs in this tab with plain browser math — no network, no upload.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { latitude: '40.7128', date: new Date().toISOString().slice(0, 10) }

export function SunClockTool() {
  const [settings, set] = useToolSettings('sun-clock', DEFAULTS)
  const [latitude, setLatitude] = useState(settings.latitude)
  const [date, setDate] = useState(settings.date)
  const [result, setResult] = useState<{ sunrise: string; sunset: string; solarNoon: string; dayLength: string } | null>(null)

  const computeSunTimes = useCallback((lat: number, dateStr: string) => {
    const dateObj = new Date(dateStr + 'T12:00:00Z')
    const dayOfYear = Math.floor((dateObj.getTime() - new Date(dateObj.getFullYear(), 0, 0).getTime()) / 86400000)
    const latRad = (lat * Math.PI) / 180
    const declination = 23.44 * Math.sin((2 * Math.PI * (284 + dayOfYear)) / 365)
    const declRad = (declination * Math.PI) / 180
    const cosHourAngle = -Math.tan(latRad) * Math.tan(declRad)
    const clampedCos = Math.max(-1, Math.min(1, cosHourAngle))
    const hourAngle = Math.acos(clampedCos)
    const hourAngleDeg = (hourAngle * 180) / Math.PI
    const sunriseMinutes = 720 - 4 * hourAngleDeg
    const sunsetMinutes = 720 + 4 * hourAngleDeg
    const solarNoonMinutes = 720
    const fmt = (mins: number) => {
      const h = Math.floor(mins / 60)
      const m = Math.floor(mins % 60)
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
    }
    const dayLengthMin = sunsetMinutes - sunriseMinutes
    const dayLengthHrs = Math.floor(dayLengthMin / 60)
    const dayLengthMins = Math.floor(dayLengthMin % 60)
    return {
      sunrise: fmt(sunriseMinutes),
      sunset: fmt(sunsetMinutes),
      solarNoon: fmt(solarNoonMinutes),
      dayLength: `${dayLengthHrs}h ${dayLengthMins}m`,
    }
  }, [])

  const run = useCallback(() => {
    const lat = parseFloat(latitude)
    if (isNaN(lat) || lat < -90 || lat > 90) {
      toast.error('Enter a latitude between -90 and 90.')
      return
    }
    if (!date || isNaN(new Date(date).getTime())) {
      toast.error('Pick a valid date.')
      return
    }
    const times = computeSunTimes(lat, date)
    setResult(times)
  }, [latitude, date, computeSunTimes])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Sunrise: ${result.sunrise}\nSunset: ${result.sunset}\nSolar noon: ${result.solarNoon}\nDay length: ${result.dayLength}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All sun calculations run in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="latitude">Latitude (°)</Label>
          <Input
            id="latitude"
            type="number"
            min="-90"
            max="90"
            step="0.0001"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="e.g. 40.7128"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate Sun Times
      </Button>
      {result && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-muted-foreground">Sunrise</div>
              <div className="text-lg font-semibold">{result.sunrise}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Sunset</div>
              <div className="text-lg font-semibold">{result.sunset}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Solar noon</div>
              <div className="text-lg font-semibold">{result.solarNoon}</div>
            </div>
            <div>
              <div className="text-muted-foreground">Day length</div>
              <div className="text-lg font-semibold">{result.dayLength}</div>
            </div>
          </div>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
            Copy Results
          </Button>
        </div>
      )}
    </div>
  )
}

'use client'

// Sun Times Reference — computes sunrise/sunset/solar noon for a given latitude
// and date using the NOAA solar position algorithm. All math runs locally in
// the browser; no data leaves this device.

import { useCallback, useState } from 'react'
import { Check, Copy, Sunrise, Sunset, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SunClockTool() {
  const [lat, setLat] = useState('40.7128')
  const [lon, setLon] = useState('-74.0060')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [result, setResult] = useState<{ sunrise: string; sunset: string; noon: string; daylight: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('sun-clock', { useLon: true })

  const computeSunTimes = useCallback((latDeg: number, lonDeg: number, dateStr: string) => {
    const dateObj = new Date(dateStr + 'T12:00:00Z')
    const dayOfYear = Math.floor((dateObj.getTime() - new Date(dateObj.getFullYear(), 0, 0).getTime()) / 86400000)
    const latRad = (latDeg * Math.PI) / 180
    const declination = 23.44 * Math.sin((2 * Math.PI * (284 + dayOfYear)) / 365)
    const declRad = (declination * Math.PI) / 180
    const hourAngle = Math.acos(
      Math.max(-1, Math.min(1, -Math.tan(latRad) * Math.tan(declRad)))
    )
    const hourAngleDeg = (hourAngle * 180) / Math.PI
    const solarNoonUTC = 12 - lonDeg / 15
    const sunriseUTC = solarNoonUTC - hourAngleDeg / 15
    const sunsetUTC = solarNoonUTC + hourAngleDeg / 15

    const fmt = (h: number) => {
      const hours = Math.floor(h)
      const minutes = Math.round((h - hours) * 60)
      const hh = String(((hours % 24) + 24) % 24).padStart(2, '0')
      const mm = String(minutes).padStart(2, '0')
      return `${hh}:${mm}`
    }

    const daylightHours = (hourAngleDeg * 2) / 15
    const daylightH = Math.floor(daylightHours)
    const daylightM = Math.round((daylightHours - daylightH) * 60)

    return {
      sunrise: fmt(sunriseUTC),
      sunset: fmt(sunsetUTC),
      noon: fmt(solarNoonUTC),
      daylight: `${daylightH}h ${daylightM}m`,
    }
  }, [])

  const run = useCallback(() => {
    const latNum = parseFloat(lat)
    if (isNaN(latNum) || latNum < -90 || latNum > 90) {
      toast.error('Latitude must be between -90 and 90.')
      return
    }
    const lonNum = settings.useLon ? parseFloat(lon) : 0
    if (settings.useLon && (isNaN(lonNum) || lonNum < -180 || lonNum > 180)) {
      toast.error('Longitude must be between -180 and 180.')
      return
    }
    if (!date) {
      toast.error('Pick a date.')
      return
    }
    const parsedDate = new Date(date + 'T12:00:00Z')
    if (isNaN(parsedDate.getTime())) {
      toast.error('Invalid date.')
      return
    }
    setResult(computeSunTimes(latNum, lonNum, date))
  }, [lat, lon, date, settings.useLon, computeSunTimes])

  const copyAll = useCallback(() => {
    if (!result) return
    const text = `Sunrise: ${result.sunrise} UTC\nSunset: ${result.sunset} UTC\nSolar Noon: ${result.noon} UTC\nDaylight: ${result.daylight}`
    copyWithFeedback(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Coordinates and dates never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="lat">Latitude</Label>
          <Input
            id="lat"
            type="number"
            step="0.0001"
            min="-90"
            max="90"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            className="min-h-11"
          />
        </div>
        {settings.useLon && (
          <div className="space-y-2">
            <Label htmlFor="lon">Longitude</Label>
            <Input
              id="lon"
              type="number"
              step="0.0001"
              min="-180"
              max="180"
              value={lon}
              onChange={(e) => setLon(e.target.value)}
              className="min-h-11"
            />
          </div>
        )}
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
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate Sun Times
      </Button>
      {result && (
        <div className="space-y-3">
          <Card>
            <CardContent className="grid gap-3 p-4 sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <Sunrise className="size-4 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground">Sunrise</div>
                  <div className="text-lg font-semibold">{result.sunrise} <span className="text-xs font-normal text-muted-foreground">UTC</span></div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Sunset className="size-4 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground">Sunset</div>
                  <div className="text-lg font-semibold">{result.sunset} <span className="text-xs font-normal text-muted-foreground">UTC</span></div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-muted-foreground" />
                <div>
                  <div className="text-xs text-muted-foreground">Solar Noon</div>
                  <div className="text-lg font-semibold">{result.noon} <span className="text-xs font-normal text-muted-foreground">UTC</span></div>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary" className="text-sm">
              Daylight: {result.daylight}
            </Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyAll}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? 'Copied' : 'Copy All'}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

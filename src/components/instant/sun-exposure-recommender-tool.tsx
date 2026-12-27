'use client'

// UV Exposure Recommender — calculates SPF, safe exposure time, vitamin D
// synthesis window, and reapplication intervals from skin type and UV index.
// Runs entirely in the browser; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { AlertTriangle, Download, Copy, Clock, Sun, ShieldCheck } from 'lucide-react'

const DEFAULTS = { skinType: 2, uvIndex: 5, timeOutdoors: 60 }

const SKIN_TYPES = [
  { value: '1', label: 'I — Always burns, never tans', burnFactor: 10, spf: 50, reapply: 80, vitD: 10 },
  { value: '2', label: 'II — Burns easily, tans minimally', burnFactor: 20, spf: 50, reapply: 80, vitD: 15 },
  { value: '3', label: 'III — Burns moderately, tans gradually', burnFactor: 30, spf: 30, reapply: 120, vitD: 20 },
  { value: '4', label: 'IV — Burns minimally, tans well', burnFactor: 45, spf: 30, reapply: 120, vitD: 25 },
  { value: '5', label: 'V — Rarely burns, tans deeply', burnFactor: 60, spf: 15, reapply: 180, vitD: 30 },
  { value: '6', label: 'VI — Never burns, darkest skin', burnFactor: 90, spf: 15, reapply: 180, vitD: 35 },
]

const UV_LEVELS = [
  { min: 0, max: 2, label: 'Low', color: 'text-green-600' },
  { min: 3, max: 5, label: 'Moderate', color: 'text-yellow-600' },
  { min: 6, max: 7, label: 'High', color: 'text-orange-600' },
  { min: 8, max: 10, label: 'Very High', color: 'text-red-600' },
  { min: 11, max: 99, label: 'Extreme', color: 'text-purple-600' },
]

export function SunExposureRecommenderTool() {
  const [settings, set] = useToolSettings('sun-exposure-recommender', DEFAULTS)
  const [timeOutdoors, setTimeOutdoors] = useState(settings.timeOutdoors)
  const [skinType, setSkinType] = useState(String(settings.skinType))
  const [uvIndex, setUvIndex] = useState(String(settings.uvIndex))

  const skin = SKIN_TYPES.find((s) => s.value === skinType) ?? SKIN_TYPES[1]
  const uv = Number(uvIndex)

  const result = useMemo(() => {
    if (!uv || uv < 0 || uv > 15) return null
    const burnMinutes = Math.round(skin.burnFactor / Math.max(uv, 1))
    const vitDMinutes = Math.round((skin.vitD / Math.max(uv, 1)) * 10)
    const reapplyMinutes = Math.round((skin.reapply / Math.max(uv, 1)) * 10)
    const overExposed = timeOutdoors > burnMinutes
    const uvLevel = UV_LEVELS.find((l) => uv >= l.min && uv <= l.max) ?? UV_LEVELS[3]
    return { burnMinutes, vitDMinutes, reapplyMinutes, overExposed, uvLevel }
  }, [uv, skin, timeOutdoors])

  const run = useCallback(() => {
    if (!uv || uv < 0 || uv > 15) {
      toast.error('Enter a valid UV index between 0 and 15.')
      return
    }
    if (!timeOutdoors || timeOutdoors < 1) {
      toast.error('Enter your planned time outdoors in minutes.')
      return
    }
    set({ skinType: Number(skinType), uvIndex: uv, timeOutdoors })
  }, [uv, skinType, timeOutdoors, set])

  const downloadCard = useCallback(() => {
    if (!result) return
    const text = `UV Safety Card\nSkin type: ${skin.label}\nUV index: ${uv} (${result.uvLevel.label})\nRecommended SPF: ${skin.spf}\nSafe exposure: ${result.burnMinutes} min\nReapply every: ${result.reapplyMinutes} min\nVitamin D window: ${result.vitDMinutes} min\nStatus: ${result.overExposed ? 'OVER-EXPOSED' : 'Within safe limits'}`
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'uv-safety-card.txt')
  }, [result, skin, uv])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your skin type and UV data are processed locally in this tab." />

      <div className="space-y-2">
        <Label htmlFor="skin-type">Skin type (Fitzpatrick)</Label>
        <Select value={skinType} onValueChange={setSkinType}>
          <SelectTrigger id="skin-type" className="min-h-11 w-full">
            <span>{skin.label}</span>
          </SelectTrigger>
          <SelectContent>
            {SKIN_TYPES.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="uv-index">UV index (0–15)</Label>
          <Input
            id="uv-index"
            type="number"
            min="0"
            max="15"
            step="1"
            value={uvIndex}
            onChange={(e) => setUvIndex(e.target.value)}
            className="min-h-11"
            placeholder="e.g. 5"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="time-outdoors">Time outdoors (minutes)</Label>
          <Input
            id="time-outdoors"
            type="number"
            min="1"
            step="5"
            value={timeOutdoors}
            onChange={(e) => setTimeOutdoors(Number(e.target.value))}
            className="min-h-11"
            placeholder="e.g. 60"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>

      {result && (
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sun className="h-4 w-4" />
              <span className="font-medium">UV {uv} — {result.uvLevel.label}</span>
            </div>
            <Badge variant={result.overExposed ? 'destructive' : 'default'}>
              {result.overExposed ? 'Over-exposed' : 'Safe'}
            </Badge>
          </div>

          <Separator />

          <div className="grid gap-2 text-sm">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-green-600" />
              <span>Recommended SPF: <strong>{skin.spf}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-600" />
              <span>Safe exposure: <strong>{result.burnMinutes} min</strong> before burning</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              <span>Reapply every: <strong>{result.reapplyMinutes} min</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <Sun className="h-4 w-4 text-orange-600" />
              <span>Vitamin D window: <strong>{result.vitDMinutes} min</strong> (face + arms)</span>
            </div>
          </div>

          {result.overExposed && (
            <div className="flex items-start gap-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>You plan to stay out longer than your safe limit. Use SPF {skin.spf} and seek shade after {result.burnMinutes} minutes.</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`SPF ${skin.spf}, safe ${result.burnMinutes} min, reapply ${result.reapplyMinutes} min, vitD ${result.vitDMinutes} min`)}>
              <Copy className="mr-2 h-4 w-4" /> Copy summary
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCard}>
              <Download className="mr-2 h-4 w-4" /> Card
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}

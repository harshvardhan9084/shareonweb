'use client'

// Flashbulb Lighting Calculator — computes manual flash distance from guide
// number, aperture, and ISO. Runs entirely in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { source: 'flashbulb', guideNumber: 56, aperture: '8', iso: '100', targetDistance: 0 }

const APERTURES = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16', '22']
const ISOS = ['100', '200', '400', '800', '1600', '3200']

const ISO_FACTOR: Record<string, number> = {
  '100': 1,
  '200': Math.SQRT2,
  '400': 2,
  '800': 2 * Math.SQRT2,
  '1600': 4,
  '3200': 4 * Math.SQRT2,
}

export function FlashbulbLightingTool() {
  const [settings, set] = useToolSettings('flashbulb-lighting', DEFAULTS)
  const [feet, setFeet] = useState<number | null>(null)
  const [meters, setMeters] = useState<number | null>(null)
  const [recommendedAperture, setRecommendedAperture] = useState<string | null>(null)

  const run = useCallback(() => {
    const gn = Number(settings.guideNumber)
    const f = Number(settings.aperture)
    const isoFactor = ISO_FACTOR[settings.iso] ?? 1

    if (!Number.isFinite(gn) || gn <= 0) {
      toast.error('Enter a valid guide number.')
      setFeet(null)
      setMeters(null)
      setRecommendedAperture(null)
      return
    }
    if (!Number.isFinite(f) || f <= 0) {
      toast.error('Pick a valid aperture.')
      setFeet(null)
      setMeters(null)
      setRecommendedAperture(null)
      return
    }

    const adjustedGN = gn * isoFactor
    const distFeet = adjustedGN / f
    setFeet(distFeet)
    setMeters(distFeet * 0.3048)

    const target = Number(settings.targetDistance)
    if (Number.isFinite(target) && target > 0) {
      const needed = adjustedGN / target
      const closest = APERTURES.reduce((prev, cur) =>
        Math.abs(Number(cur) - needed) < Math.abs(Number(prev) - needed) ? cur : prev
      )
      setRecommendedAperture(closest)
    } else {
      setRecommendedAperture(null)
    }
  }, [settings])

  const resultText = feet !== null && meters !== null
    ? `Distance: ${feet.toFixed(1)} ft (${meters.toFixed(1)} m)`
    : ''

  const isCoLocated = feet !== null && feet === 0

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="source">Source type</Label>
        <Select value={settings.source} onValueChange={(v) => set({ source: v })}>
          <SelectTrigger id="source" className="min-h-11">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="flashbulb">Flashbulb (old)</SelectItem>
            <SelectItem value="speedlight">Modern speedlight</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="guide">Guide number (GN)</Label>
        <Input
          id="guide"
          type="number"
          min="1"
          step="1"
          value={settings.guideNumber}
          onChange={(e) => set({ guideNumber: Number(e.target.value) })}
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="aperture">Aperture (f-stop)</Label>
          <Select value={settings.aperture} onValueChange={(v) => set({ aperture: v })}>
            <SelectTrigger id="aperture" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {APERTURES.map((a) => (
                <SelectItem key={a} value={a}>f/{a}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="iso">ISO</Label>
          <Select value={settings.iso} onValueChange={(v) => set({ iso: v })}>
            <SelectTrigger id="iso" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ISOS.map((i) => (
                <SelectItem key={i} value={i}>{i}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="target">Target distance (ft, optional)</Label>
        <Input
          id="target"
          type="number"
          min="0"
          step="0.5"
          value={settings.targetDistance}
          onChange={(e) => set({ targetDistance: Number(e.target.value) })}
          className="min-h-11"
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {resultText && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {isCoLocated ? 'Co-located (distance is 0)' : resultText}
            </code>
            {!isCoLocated && (
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(resultText)}
              >
                Copy
              </Button>
            )}
          </div>
          {recommendedAperture && (
            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              For {settings.targetDistance} ft, use <strong>f/{recommendedAperture}</strong>.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
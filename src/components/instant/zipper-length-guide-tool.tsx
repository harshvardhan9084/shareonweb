'use client'

// Zipper Length Guide — recommends the closest standard zipper length for a
// garment side seam or opening measurement. Runs entirely on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'cm' }

const STANDARD_SIZES = [15, 18, 20, 22, 25, 30, 35, 40]
const SEAM_ALLOWANCE = 2

export function ZipperLengthGuideTool() {
  const [opening, setOpening] = useState('')
  const [settings, set] = useToolSettings('zipper-length-guide', DEFAULTS)

  const openingCm = useMemo(() => {
    const v = parseFloat(opening)
    if (isNaN(v) || v <= 0 || v > 500) return null
    return settings.unit === 'in' ? v * 2.54 : v
  }, [opening, settings.unit])

  const result = useMemo(() => {
    if (!openingCm) return null
    let closest = STANDARD_SIZES[0]
    let closestDiff = Math.abs(openingCm - closest)
    for (const size of STANDARD_SIZES) {
      const diff = Math.abs(openingCm - size)
      if (diff < closestDiff) {
        closestDiff = diff
        closest = size
      }
    }
    const ratio = (openingCm / closest).toFixed(2)
    const adjustment = openingCm < closest - 0.5
      ? 'Opening is smaller than the closest standard — take in the seam or choose a shorter zipper.'
      : openingCm > closest + 0.5
        ? 'Opening is larger than the closest standard — let out the seam or choose a longer zipper.'
        : 'Opening aligns with the standard size — no adjustment needed.'
    const invisible = openingCm < 15
    return { closest, ratio, adjustment, invisible }
  }, [openingCm])

  const run = useCallback(() => {
    if (!opening.trim()) {
      toast.error('Enter your opening measurement first.')
      return
    }
    if (!openingCm) {
      toast.error('Enter a valid number between 1 and 500.')
      return
    }
    if (result) {
      toast.success(`Recommended: ${result.closest} cm zipper`)
    }
  }, [opening, openingCm, result])

  const copyResult = useCallback(() => {
    if (!result || openingCm === null) return
    const text = `Zipper length guide — Opening: ${openingCm.toFixed(1)} cm\nRecommended zipper: ${result.closest} cm\nFitting ratio: ${result.ratio}\n${result.adjustment}${result.invisible ? '\nTip: Opening under 15cm — consider an invisible zipper method.' : ''}`
    copyWithFeedback(text)
  }, [result, openingCm])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your measurement is calculated right here in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="opening">Opening / side seam length</Label>
          <div className="flex gap-2">
            <Input
              id="opening"
              type="number"
              min="1"
              max="500"
              step="0.5"
              placeholder="e.g. 24"
              value={opening}
              onChange={(e) => setOpening(e.target.value)}
              className="min-h-11"
            />
            <Select
              value={settings.unit}
              onValueChange={(v) => set({ unit: v })}
            >
              <SelectTrigger className="min-h-11 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cm">cm</SelectItem>
                <SelectItem value="in">in</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Recommend zipper length
      </Button>

      {result && (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Recommended size</p>
              <p className="text-2xl font-semibold">{result.closest} cm</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Fitting ratio</p>
              <p className="text-xl font-medium">{result.ratio}</p>
            </div>
          </div>

          <p className="text-sm">{result.adjustment}</p>

          {result.invisible && (
            <div className="rounded-md bg-muted p-3 text-sm">
              <strong>Tip:</strong> Your opening is under 15cm — consider an invisible zipper method for a cleaner finish.
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium">Placement diagram (with seam allowance)</p>
            <div className="relative mx-auto h-40 w-full max-w-xs rounded-md border border-border bg-muted/40">
              <div className="absolute left-1/2 top-2 h-36 w-1 -translate-x-1/2 rounded bg-foreground/70" aria-hidden />
              <div className="absolute left-1/2 top-2 h-36 w-3 -translate-x-1/2 border-x border-dashed border-foreground/30" aria-hidden />
              <div className="absolute left-1/2 top-2 -translate-x-1/2 text-[10px] text-muted-foreground">
                {result.closest} cm
              </div>
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[10px] text-muted-foreground">
                seam allowance {SEAM_ALLOWANCE} cm
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
              Copy result
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
'use client'

// PPI Calculator — computes pixels per inch from resolution and diagonal.
// All math happens locally in this tab; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

export function ScreenDpiTool() {
  const [width, setWidth] = useState('1920')
  const [height, setHeight] = useState('1080')
  const [diagonal, setDiagonal] = useState('24')

  const parsed = useMemo(() => {
    const w = parseFloat(width)
    const h = parseFloat(height)
    const d = parseFloat(diagonal)
    if (!Number.isFinite(w) || !Number.isFinite(h) || !Number.isFinite(d)) return null
    if (w <= 0 || h <= 0 || d <= 0) return null
    return { w, h, d }
  }, [width, height, diagonal])

  const result = useMemo(() => {
    if (!parsed) return null
    const { w, h, d } = parsed
    const diagPx = Math.sqrt(w * w + h * h)
    const ppi = diagPx / d
    const dotPitch = 25.4 / ppi
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
    const g = gcd(Math.round(w), Math.round(h))
    const arW = Math.round(w) / g
    const arH = Math.round(h) / g
    return {
      ppi,
      dotPitch,
      aspect: `${arW}:${arH}`,
      diagPx,
    }
  }, [parsed])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter valid width, height, and diagonal first.')
      return
    }
    const text = `PPI: ${result.ppi.toFixed(2)}\nDot pitch: ${result.dotPitch.toFixed(3)} mm\nAspect ratio: ${result.aspect}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="ppi-width">Width (px)</Label>
          <Input
            id="ppi-width"
            type="number"
            min="1"
            inputMode="decimal"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ppi-height">Height (px)</Label>
          <Input
            id="ppi-height"
            type="number"
            min="1"
            inputMode="decimal"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ppi-diagonal">Diagonal (in)</Label>
          <Input
            id="ppi-diagonal"
            type="number"
            min="0.1"
            step="0.1"
            inputMode="decimal"
            value={diagonal}
            onChange={(e) => setDiagonal(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {result ? (
        <div className="rounded-lg border border-border bg-background p-4 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Pixel density</p>
              <p className="text-3xl font-bold">{result.ppi.toFixed(2)} <span className="text-base font-normal text-muted-foreground">PPI</span></p>
            </div>
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
            <div>
              <p className="text-sm text-muted-foreground">Dot pitch</p>
              <p className="font-medium">{result.dotPitch.toFixed(3)} mm</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Aspect ratio</p>
              <p className="font-medium">{result.aspect}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Diagonal (px)</p>
              <p className="font-medium">{result.diagPx.toFixed(0)} px</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total pixels</p>
              <p className="font-medium">{Math.round(parsed!.w * parsed!.h).toLocaleString()}</p>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter positive numbers for width, height, and diagonal to see your PPI.</p>
      )}
    </div>
  )
}

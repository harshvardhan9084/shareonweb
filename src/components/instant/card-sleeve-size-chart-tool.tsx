'use client'

// Card Sleeve Size Chart — compares card dimensions against common sleeve sizes
// and draws a visual comparison on canvas. All calculations happen in this tab.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'mm' }

const COMMON_CARDS = [
  { name: 'Standard', w: 63.5, h: 88.9 },
  { name: 'Mini', w: 40.9, h: 63.5 },
  { name: 'Tarot', w: 70, h: 120 },
]

const SLEEVES = [
  { name: 'Penny', w: 66, h: 91 },
  { name: 'Standard', w: 66, h: 92 },
  { name: 'Mini', w: 44, h: 68 },
  { name: 'Tarot', w: 73, h: 123 },
]

const TOLERANCE = 1.5

function toMm(value: number, unit: string) {
  return unit === 'in' ? value * 25.4 : value
}

function toUnit(value: number, unit: string) {
  return unit === 'in' ? value / 25.4 : value
}

function formatVal(value: number, unit: string) {
  return `${toUnit(value, unit).toFixed(2)} ${unit}`
}

export function CardSleeveSizeChartTool() {
  const [settings, set] = useToolSettings('card-sleeve-size-chart', DEFAULTS)
  const [cardW, setCardW] = useState('63.5')
  const [cardH, setCardH] = useState('88.9')
  const [customSleeve, setCustomSleeve] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const cardWidthMm = useMemo(() => {
    const n = parseFloat(cardW)
    return isNaN(n) || n <= 0 ? null : toMm(n, settings.unit)
  }, [cardW, settings.unit])

  const cardHeightMm = useMemo(() => {
    const n = parseFloat(cardH)
    return isNaN(n) || n <= 0 ? null : toMm(n, settings.unit)
  }, [cardH, settings.unit])

  const sleeveResults = useMemo(() => {
    if (!cardWidthMm || !cardHeightMm) return []
    return SLEEVES.map((s) => ({
      ...s,
      fits:
        cardWidthMm <= s.w + TOLERANCE &&
        cardHeightMm <= s.h + TOLERANCE &&
        cardWidthMm >= s.w - TOLERANCE - 10 &&
        cardHeightMm >= s.h - TOLERANCE - 10,
      tolerance: `${TOLERANCE} mm`,
    }))
  }, [cardWidthMm, cardHeightMm])

  const customFit = useMemo(() => {
    const n = parseFloat(customSleeve)
    if (!n || !cardWidthMm || !cardHeightMm) return null
    const sleeveMm = toMm(n, settings.unit)
    return {
      fits:
        cardWidthMm <= sleeveMm + TOLERANCE &&
        cardHeightMm <= sleeveMm + TOLERANCE,
      sleeveMm,
    }
  }, [customSleeve, cardWidthMm, cardHeightMm, settings.unit])

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !cardWidthMm || !cardHeightMm) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const scale = Math.min(
      (canvas.width - 30) / Math.max(cardWidthMm, Math.max(...SLEEVES.map((s) => s.w))),
      (canvas.height - 60) / Math.max(cardHeightMm, Math.max(...SLEEVES.map((s) => s.h))),
    )

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw sleeves first
    SLEEVES.forEach((s, i) => {
      const x = 15 + (canvas.width - 30 - s.w * scale) / 2
      const y = 20 + i * 28
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 1
      ctx.strokeRect(x, y, s.w * scale, s.h * scale * 0.2)
      ctx.fillStyle = '#64748b'
      ctx.font = '10px sans-serif'
      ctx.fillText(s.name, x, y + 12)
    })

    // Draw card
    const cardX = 15 + (canvas.width - 30 - cardWidthMm * scale) / 2
    const cardY = 20 + SLEEVES.length * 28 + 10
    ctx.fillStyle = 'rgba(59, 130, 246, 0.4)'
    ctx.fillRect(cardX, cardY, cardWidthMm * scale, cardHeightMm * scale)
    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 2
    ctx.strokeRect(cardX, cardY, cardWidthMm * scale, cardHeightMm * scale)
    ctx.fillStyle = '#1e3a8a'
    ctx.fillText('Your card', cardX, cardY - 4)
  }, [cardWidthMm, cardHeightMm])

  const copySummary = useCallback(() => {
    if (!cardWidthMm || !cardHeightMm) {
      toast.error('Enter valid card dimensions first.')
      return
    }
    const lines = [
      `Card: ${formatVal(cardWidthMm, settings.unit)} × ${formatVal(cardHeightMm, settings.unit)}`,
      'Compatible sleeves:',
      ...sleeveResults.filter((s) => s.fits).map((s) => `- ${s.name} (${s.tolerance} tolerance)`),
    ]
    if (sleeveResults.every((s) => !s.fits)) lines.push('- None in the common list')
    copyWithFeedback(lines.join('\n'))
  }, [cardWidthMm, cardHeightMm, sleeveResults, settings.unit])

  const run = useCallback(() => {
    if (!cardWidthMm || !cardHeightMm) {
      toast.error('Enter a valid card width and height.')
      return
    }
    drawCanvas()
  }, [cardWidthMm, cardHeightMm, drawCanvas])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements and comparisons happen on this device. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="card-w">Card width</Label>
          <div className="flex gap-2">
            <Input
              id="card-w"
              type="number"
              min="0"
              step="0.1"
              value={cardW}
              onChange={(e) => setCardW(e.target.value)}
              className="min-h-11"
            />
            <Select
              value={settings.unit}
              onValueChange={(v) => set({ unit: v })}
            >
              <SelectTrigger className="w-20 min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mm">mm</SelectItem>
                <SelectItem value="in">in</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="card-h">Card height</Label>
          <Input
            id="card-h"
            type="number"
            min="0"
            step="0.1"
            value={cardH}
            onChange={(e) => setCardH(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Compare sizes
      </Button>

      {cardWidthMm && cardHeightMm && (
        <>
          <Card>
            <CardContent className="space-y-3 p-4">
              <h3 className="text-sm font-medium">Sleeve compatibility</h3>
              <div className="space-y-2">
                {sleeveResults.map((s) => (
                  <div key={s.name} className="flex items-center justify-between text-sm">
                    <span>{s.name}</span>
                    <span className="text-muted-foreground">
                      {formatVal(s.w, settings.unit)} × {formatVal(s.h, settings.unit)}
                    </span>
                    <Badge variant={s.fits ? 'default' : 'secondary'}>
                      {s.fits ? 'Fits' : 'Too small'}
                    </Badge>
                  </div>
                ))}
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="custom-sleeve">Check custom sleeve size</Label>
                <div className="flex gap-2">
                  <Input
                    id="custom-sleeve"
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Sleeve width"
                    value={customSleeve}
                    onChange={(e) => setCustomSleeve(e.target.value)}
                    className="min-h-11"
                  />
                  <Button
                    variant="outline"
                    className="min-h-11"
                    onClick={() => {
                      if (!customFit) {
                        toast.error('Enter a valid sleeve width.')
                        return
                      }
                      toast.success(
                        customFit.fits
                          ? `Fits with ${TOLERANCE} mm tolerance.`
                          : 'Too small — card exceeds sleeve width.',
                      )
                    }}
                  >
                    Check
                  </Button>
                </div>
                {customFit && (
                  <p className="text-sm text-muted-foreground">
                    {customFit.fits
                      ? `Fits — sleeve width ${formatVal(customFit.sleeveMm, settings.unit)} is ≥ card width plus tolerance.`
                      : `Does not fit — sleeve width ${formatVal(customFit.sleeveMm, settings.unit)} is smaller than the card.`}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-4">
              <h3 className="text-sm font-medium">Visual comparison</h3>
              <canvas
                ref={canvasRef}
                width={560}
                height={220}
                className="w-full rounded-md border bg-background"
              />
              <Button variant="outline" className="min-h-11" onClick={copySummary}>
                Copy fit summary
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}

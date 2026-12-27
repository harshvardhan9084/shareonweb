'use client'

// Stitch Gauge Ruler — calculate stitches per cm/inch from a swatch and
// generate a printable ruler overlay. All math and rendering happens
// locally in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  width: '10',
  height: '10',
  stitchesW: '30',
  stitchesH: '25',
}

export function StitchGaugeRulerTool() {
  const [settings, set] = useToolSettings('stitch-gauge-ruler', DEFAULTS)
  const [rulerUrl, setRulerUrl] = useState<string | null>(null)

  const width = parseFloat(settings.width)
  const height = parseFloat(settings.height)
  const sw = parseInt(settings.stitchesW, 10)
  const sh = parseInt(settings.stitchesH, 10)

  const valid = useMemo(
    () =>
      width > 0 &&
      height > 0 &&
      sw > 0 &&
      sh > 0 &&
      Number.isFinite(width) &&
      Number.isFinite(height) &&
      Number.isFinite(sw) &&
      Number.isFinite(sh),
    [width, height, sw, sh],
  )

  const results = useMemo(() => {
    if (!valid) return null
    const spcmW = sw / width
    const spcmH = sh / height
    const spinW = spcmW * 2.54
    const spinH = spcmH * 2.54
    return { spcmW, spcmH, spinW, spinH }
  }, [valid, sw, width, sh, height])

  const buildRuler = useCallback(() => {
    if (!valid) {
      toast.error('Enter positive numbers for all four fields.')
      return
    }
    const spcm = sw / width
    const mmPerStitch = 10 / spcm
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 200
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#000000'
    ctx.fillStyle = '#000000'
    ctx.font = '16px sans-serif'
    const startX = 60
    const endX = 1140
    const maxStitches = Math.floor((endX - startX) / mmPerStitch)
    ctx.beginPath()
    ctx.moveTo(startX, 30)
    ctx.lineTo(endX, 30)
    ctx.stroke()
    for (let i = 0; i <= maxStitches; i += 1) {
      const x = startX + i * mmPerStitch
      if (x > endX) break
      const isTen = i % 10 === 0
      const isFive = i % 5 === 0
      const tick = isTen ? 40 : isFive ? 25 : 12
      ctx.beginPath()
      ctx.moveTo(x, 30)
      ctx.lineTo(x, 30 + tick)
      ctx.stroke()
      if (isTen) {
        ctx.fillText(String(i), x - 10, 30 + tick + 18)
      }
    }
    ctx.fillText('0', startX - 10, 30 + 40 + 18)
    ctx.fillText('stitches', 20, 20)
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      setRulerUrl(url)
      downloadBlob(blob, 'stitch-gauge-ruler.png')
      toast.success('Ruler image downloaded.')
    }, 'image/png')
  }, [valid, sw, width])

  const setField = useCallback(
    (field: keyof typeof DEFAULTS, value: string) => {
      set({ [field]: value })
    },
    [set],
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your measurements are processed right here in this tab — nothing is sent anywhere." />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="swatch-width">Swatch width (cm)</Label>
          <Input
            id="swatch-width"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.width}
            onChange={(e) => setField('width', e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="swatch-height">Swatch height (cm)</Label>
          <Input
            id="swatch-height"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.height}
            onChange={(e) => setField('height', e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stitches-width">Width stitches</Label>
          <Input
            id="stitches-width"
            type="number"
            min="1"
            step="1"
            value={settings.stitchesW}
            onChange={(e) => setField('stitchesW', e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stitches-height">Height stitches</Label>
          <Input
            id="stitches-height"
            type="number"
            min="1"
            step="1"
            value={settings.stitchesH}
            onChange={(e) => setField('stitchesH', e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {!valid && (
        <p className="text-sm text-muted-foreground">
          Enter positive numbers for all fields to see results.
        </p>
      )}

      {results && (
        <div className="rounded-lg border border-border p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Stitches / cm (width)</p>
              <p className="text-lg font-semibold">{results.spcmW.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Stitches / cm (height)</p>
              <p className="text-lg font-semibold">{results.spcmH.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Stitches / inch (width)</p>
              <p className="text-lg font-semibold">{results.spinW.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Stitches / inch (height)</p>
              <p className="text-lg font-semibold">{results.spinH.toFixed(2)}</p>
            </div>
          </div>
          <Separator />
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() =>
                copyWithFeedback(
                  `Stitches/cm: ${results.spcmW.toFixed(2)} × ${results.spcmH.toFixed(2)} | Stitches/in: ${results.spinW.toFixed(2)} × ${results.spinH.toFixed(2)}`,
                )
              }
            >
              Copy results
            </Button>
            <Button className="min-h-11" onClick={buildRuler}>
              Download ruler
            </Button>
          </div>
        </div>
      )}

      {rulerUrl && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Ruler preview (10 cm shown):</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={rulerUrl}
            alt="Printable stitch gauge ruler preview"
            className="w-full rounded-md border border-border"
          />
        </div>
      )}
    </div>
  )
}

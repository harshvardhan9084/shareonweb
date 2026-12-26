'use client'

// 180 Degree Shutter — calculates the shutter speed for a given frame rate
// using the classic 180-degree shutter rule. All math happens locally in this
// tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function Shutter180Tool() {
  const [fps, setFps] = useState('24')
  const [angle, setAngle] = useState(180)
  const [settings, setSettings] = useToolSettings('shutter-180', { angle: 180 })

  const fpsNum = parseFloat(fps)
  const valid = Number.isFinite(fpsNum) && fpsNum > 0

  const shutter = valid ? Math.round((angle / 360) * (1 / fpsNum) * 1000) / 1000 : null
  const fraction = shutter && shutter < 1 ? `1/${Math.round(1 / shutter)}` : null

  const stdOptions = [1, 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000, 2000, 4000]
  const closest = shutter ? stdOptions.reduce((a, b) => Math.abs(b - shutter) < Math.abs(a - shutter) ? b : a, stdOptions[0]) : null

  const run = useCallback(() => {
    if (!valid) {
      toast.error('Enter a positive frame rate first.')
      return
    }
    if (!shutter || !closest) return
    const msg = fraction
      ? `${fps} fps at ${angle}° → ${fraction}s (≈ 1/${closest}s standard)`
      : `${fps} fps at ${angle}° → ${shutter}s (≈ 1/${closest}s standard)`
    copyWithFeedback(msg)
  }, [valid, fps, angle, shutter, closest, fraction])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="fps">Frame rate (fps)</Label>
        <Input
          id="fps"
          type="number"
          min="1"
          step="0.001"
          value={fps}
          onChange={(e) => setFps(e.target.value)}
          placeholder="e.g. 24"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="angle">Shutter angle</Label>
          <span className="text-sm text-muted-foreground">{angle}°</span>
        </div>
        <Slider
          id="angle"
          min={90}
          max={360}
          step={5}
          value={[angle]}
          onValueChange={(v) => { setAngle(v[0]); settings.angle = v[0] }}
          className="min-h-11"
        />
      </div>

      <div className="rounded-md border bg-background p-3">
        <div className="text-sm text-muted-foreground">Shutter speed</div>
        <div className="mt-1 text-2xl font-semibold">
          {valid && shutter
            ? fraction
              ? fraction
              : `${shutter}s`
            : '—'}
        </div>
        {valid && closest && (
          <div className="mt-1 text-sm text-muted-foreground">
            Nearest standard: 1/{closest}s
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button onClick={run} disabled={!valid} className="min-h-11 w-full sm:w-auto">
          <Copy className="mr-2 h-4 w-4" />
          Copy result
        </Button>
      </div>

      {valid && shutter && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {fps} fps @ {angle}° → {fraction ?? `${shutter}s`} (≈ 1/{closest}s)
          </code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(`${fps} fps @ ${angle}° → ${fraction ?? `${shutter}s`} (≈ 1/${closest}s)`)}
          >
            <Check className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}

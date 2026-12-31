'use client'

// Timelapse Planner — calculates shooting interval and frame count for any
// timelapse length. Runs entirely on this device with plain math.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  videoLength: '10',
  frameRate: '24',
  clipDuration: '5',
}

export function TimelapseIntervalTool() {
  const [settings, set] = useToolSettings('timelapse-interval', DEFAULTS)

  const videoLength = parseFloat(settings.videoLength) || 0
  const frameRate = parseFloat(settings.frameRate) || 0
  const clipDuration = parseFloat(settings.clipDuration) || 0

  const result = useMemo(() => {
    if (videoLength <= 0 || frameRate <= 0 || clipDuration <= 0) {
      return null
    }
    const totalFrames = Math.round(videoLength * frameRate)
    const captureDurationSec = clipDuration * 60
    const intervalSec = captureDurationSec / totalFrames
    return {
      totalFrames,
      intervalSec,
      totalShootTimeMin: captureDurationSec / 60,
    }
  }, [videoLength, frameRate, clipDuration])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter valid numbers first.')
      return
    }
    const text = `Timelapse plan: ${result.totalFrames} frames, one shot every ${result.intervalSec.toFixed(1)}s (${result.totalShootTimeMin.toFixed(1)} min of shooting).`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="video-length">Video length (sec)</Label>
          <Input
            id="video-length"
            type="number"
            min="1"
            step="1"
            value={settings.videoLength}
            onChange={(e) => set({ videoLength: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="frame-rate">Frame rate (fps)</Label>
          <Input
            id="frame-rate"
            type="number"
            min="1"
            step="1"
            value={settings.frameRate}
            onChange={(e) => set({ frameRate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="clip-duration">Clip duration (min)</Label>
          <Input
            id="clip-duration"
            type="number"
            min="1"
            step="0.5"
            value={settings.clipDuration}
            onChange={(e) => set({ clipDuration: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>
      {result && (
        <div className="rounded-md border bg-background p-4">
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Frames needed</p>
              <p className="text-lg font-semibold">{result.totalFrames}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Shooting interval</p>
              <p className="text-lg font-semibold">{result.intervalSec.toFixed(1)}s</p>
            </div>
            <div>
              <p className="text-muted-foreground">Total shoot time</p>
              <p className="text-lg font-semibold">{result.totalShootTimeMin.toFixed(1)} min</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="mt-3 min-h-11" onClick={handleCopy}>
            Copy plan
          </Button>
        </div>
      )}
      {!result && (
        <p className="text-sm text-muted-foreground">Enter positive numbers for all three fields to see the plan.</p>
      )}
    </div>
  )
}

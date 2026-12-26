'use client'

// GOP Calculator — computes keyframe intervals and GOP size for streaming
// configurations. All math happens locally in the browser; nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function GopCalcTool() {
  const [settings, setSettings] = useToolSettings('gop-calc', {
    fps: '30',
    interval: '2',
  })

  const [fps, setFps] = useState<string>(settings.fps)
  const [interval, setInterval] = useState<string>(settings.interval)

  const fpsNum = useMemo(() => parseFloat(fps), [fps])
  const intervalNum = useMemo(() => parseFloat(interval), [interval])

  const gopFrames = useMemo(() => {
    if (!fpsNum || !intervalNum || fpsNum <= 0 || intervalNum <= 0) return null
    if (!Number.isFinite(fpsNum) || !Number.isFinite(intervalNum)) return null
    return Math.round(fpsNum * intervalNum)
  }, [fpsNum, intervalNum])

  const keyframesPerMin = useMemo(() => {
    if (!intervalNum || intervalNum <= 0) return null
    if (!Number.isFinite(intervalNum)) return null
    return Math.round(60 / intervalNum)
  }, [intervalNum])

  const suggestion = useMemo(() => {
    if (!intervalNum) return null
    if (intervalNum <= 2) return 'Great for live streaming (YouTube, Twitch, OBS).'
    if (intervalNum <= 4) return 'Good for VOD or recorded content.'
    return 'Long interval — fine for storage, but seek times will be slower.'
  }, [intervalNum])

  const run = useCallback(() => {
    if (!fps.trim() || !interval.trim()) {
      toast.error('Enter both frame rate and interval.')
      return
    }
    if (isNaN(fpsNum) || isNaN(intervalNum) || fpsNum <= 0 || intervalNum <= 0) {
      toast.error('Use positive numbers only.')
      return
    }
    if (fpsNum > 240 || intervalNum > 3600) {
      toast.error('Values out of reasonable range.')
      return
    }
    setSettings({ fps, interval })
  }, [fps, interval, fpsNum, intervalNum, settings])

  const resultText = useMemo(() => {
    if (gopFrames === null) return ''
    return `GOP size: ${gopFrames} frames\nKeyframes per minute: ${keyframesPerMin}\nInterval: ${intervalNum}s @ ${fpsNum} fps`
  }, [gopFrames, keyframesPerMin, intervalNum, fpsNum])

  const downloadResult = useCallback(() => {
    if (!resultText) return
    const blob = new Blob([resultText], { type: 'text/plain' })
    downloadBlob(blob, safeFilename(`gop-calc-${intervalNum}s-${fpsNum}fps.txt`))
  }, [resultText, intervalNum, fpsNum])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math runs in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="gop-fps">Frame rate (fps)</Label>
          <Select
            id="gop-fps"
            value={fps}
            onValueChange={(v) => setFps(v)}
            className="min-h-11"
          >
            <option value="23.976">23.976 (film)</option>
            <option value="24">24 (film)</option>
            <option value="25">25 (PAL)</option>
            <option value="30">30 (NTSC)</option>
            <option value="50">50 (PAL high)</option>
            <option value="60">60 (high motion)</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="gop-interval">Keyframe interval (seconds)</Label>
          <Input
            id="gop-interval"
            type="number"
            min="0.1"
            step="0.1"
            value={interval}
            onChange={(e) => setInterval(e.target.value)}
            className="min-h-11"
            placeholder="e.g. 2"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {gopFrames !== null && (
        <div className="rounded-md border bg-background p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">GOP size</span>
            <span className="text-2xl font-bold">{gopFrames} frames</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Keyframes per minute</span>
            <span className="font-semibold">{keyframesPerMin}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Interval</span>
            <span className="font-semibold">{intervalNum}s @ {fpsNum} fps</span>
          </div>
          {suggestion && (
            <p className="text-sm text-muted-foreground border-t pt-2">{suggestion}</p>
          )}
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(resultText)}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={downloadResult}
            >
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

// Timelapse Planner — calculates shooting interval and frame math for any
// timelapse. Everything is computed in the browser; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Unit = 'sec' | 'min' | 'hr'

export function TimelapseIntervalTool() {
  const [settings, setSettings] = useToolSettings('timelapse-interval', {
    videoLen: '10',
    videoUnit: 'sec' as Unit,
    fps: '24',
    shootLen: '30',
    shootUnit: 'min' as Unit,
  })

  const [videoLen, setVideoLen] = useState(settings.videoLen)
  const [videoUnit, setVideoUnit] = useState<Unit>(settings.videoUnit)
  const [fps, setFps] = useState(settings.fps)
  const [shootLen, setShootLen] = useState(settings.shootLen)
  const [shootUnit, setShootUnit] = useState<Unit>(settings.shootUnit)
  const [copied, setCopied] = useState(false)

  const result = useMemo(() => {
    const vLen = parseFloat(videoLen)
    const fpsNum = parseFloat(fps)
    const sLen = parseFloat(shootLen)

    if (!isFinite(vLen) || !isFinite(fpsNum) || !isFinite(sLen) || vLen <= 0 || fpsNum <= 0 || sLen <= 0) {
      return null
    }

    const videoSeconds = videoUnit === 'sec' ? vLen : videoUnit === 'min' ? vLen * 60 : vLen * 3600
    const shootSeconds = shootUnit === 'sec' ? sLen : shootUnit === 'min' ? sLen * 60 : sLen * 3600
    const totalFrames = Math.round(videoSeconds * fpsNum)
    if (totalFrames <= 0) return null
    const interval = shootSeconds / totalFrames
    const intervalSec = Math.floor(interval)
    const intervalMs = Math.round((interval - intervalSec) * 1000)

    return { totalFrames, intervalSec, intervalMs, shootSeconds, videoSeconds }
  }, [videoLen, videoUnit, fps, shootLen, shootUnit])

  const planText = useCallback(() => {
    if (!result) return ''
    return `Timelapse Plan
- Video length: ${videoLen} ${videoUnit}
- Frame rate: ${fps} fps
- Shooting duration: ${shootLen} ${shootUnit}
- Total frames: ${result.totalFrames}
- Interval: ${result.intervalSec}s ${result.intervalMs}ms
- Capture time per frame: ${((result.shootSeconds / result.totalFrames) * 1000).toFixed(0)} ms`
  }, [result, videoLen, videoUnit, fps, shootLen, shootUnit])

  const handleCopy = useCallback(() => {
    const text = planText()
    if (!text) {
      toast.error('Enter positive numbers for all fields.')
      return
    }
    copyWithFeedback(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [planText])

  const handleDownload = useCallback(() => {
    const text = planText()
    if (!text) {
      toast.error('Enter positive numbers for all fields.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('timelapse-plan.txt'))
    toast.success('Plan downloaded.')
  }, [planText])

  const handleCalculate = useCallback(() => {
    if (!result) {
      toast.error('Enter positive numbers for all fields.')
    }
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math happens in this tab — your numbers never leave the device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="video-len">Final video length</Label>
          <div className="flex gap-2">
            <Input
              id="video-len"
              type="number"
              min="0.1"
              step="0.1"
              value={videoLen}
              onChange={(e) => setVideoLen(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={videoUnit} onValueChange={(v) => setVideoUnit(v as Unit)}>
              <option value="sec">sec</option>
              <option value="min">min</option>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fps">Frame rate (fps)</Label>
          <Select id="fps" value={fps} onValueChange={setFps}>
            <option value="12">12</option>
            <option value="24">24</option>
            <option value="30">30</option>
            <option value="60">60</option>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="shoot-len">Shooting duration</Label>
          <div className="flex gap-2">
            <Input
              id="shoot-len"
              type="number"
              min="0.1"
              step="0.1"
              value={shootLen}
              onChange={(e) => setShootLen(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={shootUnit} onValueChange={(v) => setShootUnit(v as Unit)}>
              <option value="min">min</option>
              <option value="hr">hr</option>
            </Select>
          </div>
        </div>
      </div>

      <Button onClick={handleCalculate} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {result && (
        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{result.totalFrames} frames</Badge>
            <Badge variant="outline">
              {result.intervalSec}s {result.intervalMs}ms interval
            </Badge>
          </div>
          <Separator />
          <div className="text-sm text-muted-foreground space-y-1">
            <p>Total capture time: {Math.round(result.shootSeconds / 60)} min</p>
            <p>Video plays for {Math.round(result.videoSeconds)} secs</p>
            <p>Each frame captures {Math.round((result.shootSeconds / result.totalFrames) * 1000)} ms of real time</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy plan'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}

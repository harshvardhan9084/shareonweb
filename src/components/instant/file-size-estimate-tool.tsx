'use client'

// Record Size Estimator — estimates a recording's file size from bitrate and
// duration. Pure client-side arithmetic; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function FileSizeEstimateTool() {
  const settings = useToolSettings('sow-file-size-estimate-settings-v1', {
    bitrate: '10',
    minutes: '5',
    seconds: '0',
  })

  const [bitrate, setBitrate] = useState(settings.bitrate)
  const [minutes, setMinutes] = useState(settings.minutes)
  const [seconds, setSeconds] = useState(settings.seconds)
  const [copied, setCopied] = useState(false)

  const result = useMemo(() => {
    const br = parseFloat(bitrate)
    const min = parseInt(minutes, 10)
    const sec = parseInt(seconds, 10)
    if (!Number.isFinite(br) || br <= 0 || !Number.isFinite(min) || !Number.isFinite(sec) || min < 0 || sec < 0 || min + sec === 0) {
      return null
    }
    const totalSeconds = min * 60 + sec
    const megaBytes = (br * 1000 * 1000 * totalSeconds) / (8 * 1024 * 1024)
    return {
      mb: megaBytes,
      gb: megaBytes / 1024,
      totalSeconds,
    }
  }, [bitrate, minutes, seconds])

  const run = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid bitrate and a positive duration.')
      return
    }
    settings.bitrate = bitrate
    settings.minutes = minutes
    settings.seconds = seconds
    toast.success('Estimated size is ready.')
  }, [result, bitrate, minutes, seconds, settings])

  const reset = useCallback(() => {
    setBitrate('10')
    setMinutes('5')
    setSeconds('0')
    settings.bitrate = '10'
    settings.minutes = '5'
    settings.seconds = '0'
  }, [settings])

  const download = useCallback(() => {
    if (!result) return
    const content = `Record Size Estimate\nBitrate: ${bitrate} Mbps\nDuration: ${minutes}m ${seconds}s\nEstimated size: ${result.mb.toFixed(2)} MB (${result.gb.toFixed(3)} GB)\n`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('record-size-estimate.txt'))
  }, [result, bitrate, minutes, seconds])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="bitrate">Bitrate (Mbps)</Label>
        <Input
          id="bitrate"
          type="number"
          min="0.1"
          step="0.1"
          value={bitrate}
          onChange={(e) => setBitrate(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 10"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="minutes">Minutes</Label>
          <Input
            id="minutes"
            type="number"
            min="0"
            step="1"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seconds">Seconds</Label>
          <Input
            id="seconds"
            type="number"
            min="0"
            max="59"
            step="1"
            value={seconds}
            onChange={(e) => setSeconds(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Estimate Size</Button>
        <Button variant="outline" onClick={reset} className="min-h-11">
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>
      {result && (
        <div className="rounded-md border border-border bg-background p-4">
          <div className="text-sm text-muted-foreground">Estimated file size</div>
          <div className="mt-1 text-2xl font-semibold">{result.mb.toFixed(2)} MB</div>
          <div className="text-sm text-muted-foreground">≈ {result.gb.toFixed(3)} GB</div>
          <div className="mt-2 text-xs text-muted-foreground">
            {result.totalSeconds.toLocaleString()} seconds at {bitrate} Mbps
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => {
                copyWithFeedback(`${result.mb.toFixed(2)} MB`)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
              }}
            >
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

// Recording Size Estimator — estimates recording file size from bitrate and duration.
// All math runs locally in the browser; nothing is transmitted.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'bitrate' }

export function FileSizeEstimateTool() {
  const [settings, set] = useToolSettings('file-size-estimate', DEFAULTS)
  const [bitrate, setBitrate] = useState('')
  const [duration, setDuration] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [result, setResult] = useState<string | null>(null)

  const run = useCallback(() => {
    const dur = parseFloat(duration)
    if (!duration || isNaN(dur) || dur <= 0) {
      toast.error('Enter a valid duration in minutes.')
      return
    }

    if (settings.mode === 'bitrate') {
      const br = parseFloat(bitrate)
      if (!bitrate || isNaN(br) || br <= 0) {
        toast.error('Enter a valid bitrate in Mbps.')
        return
      }
      const mb = br * dur * 60 / 8
      const gb = mb / 1024
      setResult(gb >= 1 ? `${gb.toFixed(2)} GB` : `${mb.toFixed(0)} MB`)
    } else {
      const fs = parseFloat(fileSize)
      if (!fileSize || isNaN(fs) || fs <= 0) {
        toast.error('Enter a valid file size in MB.')
        return
      }
      const gb = fs / 1024 / dur / 60 * 8
      setResult(`${gb.toFixed(2)} Mbps`)
    }
  }, [bitrate, duration, fileSize, settings.mode])

  const clearAll = useCallback(() => {
    setBitrate('')
    setDuration('')
    setFileSize('')
    setResult(null)
  }, [])

  const resultLabel = useMemo(() => {
    if (!result) return ''
    return settings.mode === 'bitrate' ? 'Estimated file size' : 'Required bitrate'
  }, [result, settings.mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="mode">I want to estimate</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
          <SelectTrigger id="mode" className="min-h-11 w-full">
            <SelectValue placeholder="Select mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bitrate">File size from bitrate</SelectItem>
            <SelectItem value="filesize">Bitrate from file size</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.mode === 'bitrate' ? (
        <div className="space-y-2">
          <Label htmlFor="bitrate">Bitrate (Mbps)</Label>
          <Input
            id="bitrate"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 8"
            value={bitrate}
            onChange={(e) => setBitrate(e.target.value)}
            className="min-h-11"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="filesize">File size (MB)</Label>
          <Input
            id="filesize"
            type="number"
            min="0"
            step="1"
            placeholder="e.g. 500"
            value={fileSize}
            onChange={(e) => setFileSize(e.target.value)}
            className="min-h-11"
          />
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="duration">Duration (minutes)</Label>
        <Input
          id="duration"
          type="number"
          min="0"
          step="0.1"
          placeholder="e.g. 30"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">
          Estimate
        </Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={clearAll}
          className="min-h-11"
        />
      </div>

      {result && (
        <div className="flex flex-col gap-2 rounded-md border border-border bg-background p-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{resultLabel}</p>
            <p className="text-lg font-semibold">{result}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => copyWithFeedback(result)}
          >
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
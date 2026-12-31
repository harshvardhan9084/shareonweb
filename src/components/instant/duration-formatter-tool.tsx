'use client'

// Duration Formatter — convert seconds to a human-readable duration like
// 2h 05m 30s and parse that format back into seconds. All math happens
// locally in this tab; nothing is sent to any server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {}

export function DurationFormatterTool() {
  const [secondsInput, setSecondsInput] = useState('')
  const [durationInput, setDurationInput] = useState('')
  const [secondsResult, setSecondsResult] = useState('')
  const [durationResult, setDurationResult] = useState('')
  const [, set] = useToolSettings('duration-formatter', DEFAULTS)

  const parseDuration = (text: string): number | null => {
    const pattern = /^(?:\s*(\d+)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?\s*$/i
    const match = text.match(pattern)
    if (!match || (!match[1] && !match[2] && !match[3])) return null
    const h = match[1] ? parseInt(match[1], 10) : 0
    const m = match[2] ? parseInt(match[2], 10) : 0
    const s = match[3] ? parseInt(match[3], 10) : 0
    return h * 3600 + m * 60 + s
  }

  const formatDuration = (totalSeconds: number): string => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = totalSeconds % 60
    const parts: string[] = []
    if (h > 0) parts.push(`${h}h`)
    if (m > 0 || h > 0) parts.push(`${m.toString().padStart(2, '0')}m`)
    parts.push(`${s.toString().padStart(2, '0')}s`)
    return parts.join(' ')
  }

  const run = useCallback(() => {
    if (secondsInput.trim()) {
      const num = Number(secondsInput)
      if (!Number.isFinite(num) || num < 0) {
        toast.error('Enter a non-negative number of seconds.')
        return
      }
      setDurationResult(formatDuration(Math.round(num)))
    } else if (durationInput.trim()) {
      const secs = parseDuration(durationInput)
      if (secs === null) {
        toast.error('Use format like 2h 05m 30s.')
        return
      }
      setSecondsResult(String(secs))
    } else {
      toast.error('Type seconds or a duration first.')
    }
  }, [secondsInput, durationInput])

  const handleSecondsChange = (v: string) => {
    setSecondsInput(v)
    setSecondsResult('')
    if (v.trim()) {
      const num = Number(v)
      if (Number.isFinite(num) && num >= 0) {
        setDurationResult(formatDuration(Math.round(num)))
      } else {
        setDurationResult('')
      }
    } else {
      setDurationResult('')
    }
  }

  const handleDurationChange = (v: string) => {
    setDurationInput(v)
    setDurationResult('')
    if (v.trim()) {
      const secs = parseDuration(v)
      if (secs !== null) {
        setSecondsResult(String(secs))
      } else {
        setSecondsResult('')
      }
    } else {
      setSecondsResult('')
    }
  }

  const download = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, filename)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="seconds-input">Seconds</Label>
        <Input
          id="seconds-input"
          type="number"
          min="0"
          step="1"
          placeholder="e.g. 7530"
          value={secondsInput}
          onChange={(e) => handleSecondsChange(e.target.value)}
          className="min-h-11"
        />
        {durationResult && (
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{durationResult}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(durationResult)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => download(durationResult, 'duration.txt')}>
              Download
            </Button>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="duration-input">Duration (2h 05m 30s)</Label>
        <Input
          id="duration-input"
          placeholder="e.g. 2h 05m 30s"
          value={durationInput}
          onChange={(e) => handleDurationChange(e.target.value)}
          className="min-h-11"
        />
        {secondsResult && (
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{secondsResult} seconds</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(secondsResult)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => download(secondsResult, 'seconds.txt')}>
              Download
            </Button>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
        <TwoStepClear
          question="Clear both fields?"
          onErase={() => { setSecondsInput(''); setDurationInput(''); setSecondsResult(''); setDurationResult(''); }}
        />
      </div>
    </div>
  )
}

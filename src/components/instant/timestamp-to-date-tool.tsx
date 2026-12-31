'use client'

// Timestamp Converter — converts Unix timestamps (seconds or milliseconds) to
// readable dates in any timezone. Runs 100% on-device using the browser's
// Intl API — no data ever leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { timezone: 'UTC' }

const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'New York (EST)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Kolkata', label: 'Kolkata (IST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
  { value: 'America/Sao_Paulo', label: 'São Paulo (BRT)' },
]

export function TimestampToDateTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('timestamp-to-date', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Enter a timestamp first.')
      setResult('')
      return
    }

    // Reject non-numeric input
    if (!/^\d+$/.test(trimmed)) {
      toast.error('Please enter only digits.')
      setResult('')
      return
    }

    const num = Number(trimmed)
    if (!Number.isFinite(num) || num < 0) {
      toast.error('That is not a valid timestamp.')
      setResult('')
      return
    }

    // If the number looks like milliseconds (13 digits), use as-is; otherwise treat as seconds.
    const ms = trimmed.length >= 13 ? num : num * 1000
    const date = new Date(ms)
    if (Number.isNaN(date.getTime())) {
      toast.error('That timestamp is out of range.')
      setResult('')
      return
    }

    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: settings.timezone,
      dateStyle: 'full',
      timeStyle: 'long',
    }).format(date)
    setResult(formatted)
  }, [input, settings.timezone])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain' })
    downloadBlob(blob, 'timestamp-conversion.txt')
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This conversion runs entirely in your browser. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="timestamp-input">Unix timestamp</Label>
        <Input
          id="timestamp-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. 1710000000 or 1710000000000"
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="timezone-select">Timezone</Label>
        <Select value={settings.timezone} onValueChange={(v) => set({ timezone: v })}>
          <SelectTrigger id="timezone-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select a timezone" />
          </SelectTrigger>
          <SelectContent>
            {TIMEZONES.map((tz) => (
              <SelectItem key={tz.value} value={tz.value}>{tz.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Convert</Button>
        <TwoStepClear question="Clear the input and result?" onErase={handleClear} />
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Result</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={handleDownload}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

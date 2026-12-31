'use client'

// Date to Timestamp — convert any local date and time into a Unix timestamp
// in seconds or milliseconds. All conversion happens in this tab using the
// browser's Date API; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'seconds' }

export function DateToTimestampTool() {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('00:00')
  const [settings, set] = useToolSettings('date-to-timestamp', DEFAULTS)

  const timestamp = useMemo(() => {
    if (!date) return null
    const ms = new Date(`${date}T${time || '00:00'}`).getTime()
    if (Number.isNaN(ms)) return null
    return settings.unit === 'milliseconds' ? ms : Math.floor(ms / 1000)
  }, [date, time, settings.unit])

  const copyResult = useCallback(() => {
    if (timestamp === null) {
      toast.error('Pick a date first.')
      return
    }
    copyWithFeedback(String(timestamp))
  }, [timestamp])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your date and time are converted locally in this tab and never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date-input">Date</Label>
          <Input
            id="date-input"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="time-input">Time</Label>
          <Input
            id="time-input"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit-select">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit-select" className="min-h-11 w-full sm:w-48">
            <span>{settings.unit === 'milliseconds' ? 'Milliseconds' : 'Seconds'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="seconds">Seconds</SelectItem>
            <SelectItem value="milliseconds">Milliseconds</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Timestamp</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="min-h-11 flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {timestamp === null ? 'Select a date to see the timestamp.' : timestamp}
          </code>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={copyResult}
            disabled={timestamp === null}
          >
            Copy
          </Button>
        </div>
      </div>
    </div>
  )
}
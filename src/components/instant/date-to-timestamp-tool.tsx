'use client'

// Date to Timestamp — converts a user-selected date/time to Unix timestamp
// seconds and milliseconds. Uses native Date APIs only; runs fully on-device.

import { useCallback, useState } from 'react'
import { CalendarClock, Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DateToTimestampTool() {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('12:00')
  const [timezone, setTimezone] = useState('local')
  const [seconds, setSeconds] = useState<string | null>(null)
  const [millis, setMillis] = useState<string | null>(null)
  const settings = useToolSettings('sow-date-to-timestamp-settings-v1', { timezone: 'local' })

  const compute = useCallback(() => {
    if (!date) {
      toast.error('Pick a date first.')
      return
    }
    const dateStr = `${date}T${time || '12:00'}:00`
    let ms: number
    if (timezone === 'local') {
      ms = new Date(dateStr).getTime()
    } else if (timezone === 'utc') {
      ms = Date.parse(`${dateStr}Z`)
    } else {
      const offset = Number(timezone)
      if (Number.isNaN(offset)) {
        toast.error('Invalid timezone offset.')
        return
      }
      ms = Date.parse(`${dateStr}Z`) - offset * 60 * 1000
    }
    if (Number.isNaN(ms)) {
      toast.error('That date/time is not valid.')
      return
    }
    setSeconds(Math.floor(ms / 1000).toString())
    setMillis(ms.toString())
  }, [date, time, timezone])

  const clear = useCallback(() => {
    setDate('')
    setTime('12:00')
    setSeconds(null)
    setMillis(null)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your date never leaves this device." />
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
        <Label htmlFor="tz-select">Timezone</Label>
        <Select
          id="tz-select"
          value={timezone}
          onValueChange={(val) => {
            setTimezone(val)
            settings.timezone = val
          }}
        >
          <option value="local">Local time</option>
          <option value="utc">UTC</option>
          <option value="-480">UTC-8 (PST)</option>
          <option value="-300">UTC-5 (EST)</option>
          <option value="0">UTC±0</option>
          <option value="60">UTC+1 (CET)</option>
          <option value="330">UTC+5:30 (IST)</option>
          <option value="480">UTC+8 (CST)</option>
          <option value="540">UTC+9 (JST)</option>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={compute} className="min-h-11 flex-1 sm:flex-none">
          <CalendarClock className="mr-2 h-4 w-4" />
          Convert
        </Button>
        <Button variant="outline" onClick={clear} className="min-h-11 flex-1 sm:flex-none">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {seconds !== null && millis !== null && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{seconds}</code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(seconds)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{millis}</code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(millis)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

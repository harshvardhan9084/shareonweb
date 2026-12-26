'use client'

// Timestamp Converter — converts Unix timestamps (seconds or milliseconds)
// into readable dates in any selected timezone. Runs entirely in the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
]

export function TimestampToDateTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('timestamp-to-date', {
    timezone: 'UTC',
  })

  const result = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return ''
    if (!/^[+-]?\d+$/.test(trimmed)) return ''
    const num = Number(trimmed)
    if (!Number.isFinite(num)) return ''
    let ms: number
    if (Math.abs(num) < 100000000000) {
      ms = num * 1000
    } else {
      ms = num
    }
    if (ms < -8640000000000000 || ms > 8640000000000000) return ''
    const date = new Date(ms)
    if (Number.isNaN(date.getTime())) return ''
    return new Intl.DateTimeFormat('en-US', {
      timeZone: settings.timezone,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZoneName: 'short',
    }).format(date)
  }, [value, settings.timezone])

  const isValid = result !== ''

  const handleCopy = useCallback(() => {
    if (!isValid) {
      toast.error('Enter a valid timestamp first.')
      return
    }
    copyWithFeedback(result)
  }, [result, isValid])

  const handleDownload = useCallback(() => {
    if (!isValid) {
      toast.error('Enter a valid timestamp first.')
      return
    }
    const filename = safeFilename(`timestamp-${Date.now()}.txt`)
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result, isValid])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="timestamp-input">Unix timestamp (seconds or milliseconds)</Label>
        <Input
          id="timestamp-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 1700000000"
          inputMode="numeric"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="timezone-select">Timezone</Label>
        <Select
          value={settings.timezone}
          onValueChange={(tz) => settings.update({ timezone: tz })}
        >
          <SelectTrigger id="timezone-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select timezone" />
          </SelectTrigger>
          <SelectContent>
            {TIMEZONES.map((tz) => (
              <SelectItem key={tz} value={tz}>
                {tz}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={handleClear}
        >
          <Trash2 className="mr-2 size-4" />
          Clear
        </Button>
      </div>
      {isValid && (
        <div className="space-y-2">
          <Label>Converted result</Label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleCopy}
              >
                <Copy className="mr-2 size-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 size-4" />
                Save
              </Button>
            </div>
          </div>
        </div>
      )}
      {!isValid && value.trim() !== '' && (
        <p className="text-sm text-muted-foreground">
          That doesn&apos;t look like a valid timestamp.
        </p>
      )}
    </div>
  )
}

'use client'

// Duration Formatter — converts seconds into human-readable durations
// (e.g., 7530 → 2h 05m 30s) and parses durations back into seconds.
// All logic runs in this tab; nothing leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Check, Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DurationFormatterTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('duration-formatter', {
    compact: true,
  })

  const formatSeconds = useCallback(
    (total: number): string => {
      if (total < 0) return ''
      const days = Math.floor(total / 86400)
      const hours = Math.floor((total % 86400) / 3600)
      const minutes = Math.floor((total % 3600) / 60)
      const seconds = total % 60

      const parts: string[] = []
      if (days > 0) parts.push(`${days}d`)
      if (hours > 0 || days > 0) parts.push(`${hours}h`)
      if (minutes > 0 || hours > 0 || days > 0) {
        parts.push(settings.compact ? `${minutes}m` : `${String(minutes).padStart(2, '0')}m`)
      }
      parts.push(settings.compact ? `${seconds}s` : `${String(seconds).padStart(2, '0')}s`)
      return parts.join(' ')
    },
    [settings.compact],
  )

  const parseDuration = useCallback((input: string): number | null => {
    const trimmed = input.trim().toLowerCase()
    if (!trimmed) return null
    const regex = /(\d+(?:\.\d+)?)\s*(d|h|m|s)/g
    let match: RegExpExecArray | null
    let total = 0
    let matched = false
    while ((match = regex.exec(trimmed)) !== null) {
      matched = true
      const num = parseFloat(match[1])
      const unit = match[2]
      if (Number.isNaN(num)) return null
      if (unit === 'd') total += num * 86400
      else if (unit === 'h') total += num * 3600
      else if (unit === 'm') total += num * 60
      else if (unit === 's') total += num
    }
    if (!matched) return null
    return Math.round(total)
  }, [])

  const result = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return ''
    if (/^\d+$/.test(trimmed)) {
      const seconds = parseInt(trimmed, 10)
      if (Number.isNaN(seconds) || seconds < 0) return ''
      if (seconds > 315360000) {
        toast.error('Value too large — maximum is 10 years.')
        return ''
      }
      return formatSeconds(seconds)
    }
    const seconds = parseDuration(trimmed)
    if (seconds === null) {
      toast.error('Invalid format. Use numbers with units like 2h 30m or 7530.')
      return ''
    }
    return `${seconds.toLocaleString()} seconds`
  }, [value, formatSeconds, parseDuration])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid number or duration first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="duration-input">Seconds or duration</Label>
        <Input
          id="duration-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 7530 or 2h 05m 30s"
          className="min-h-11"
          autoComplete="off"
        />
        <p className="text-xs text-muted-foreground">
          Units: d (days), h (hours), m (minutes), s (seconds).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={handleCopy}
          disabled={!result}
          aria-label="Copy result"
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={handleClear}
          disabled={!value}
          aria-label="Clear input"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result ? (
        <div className="rounded-md border bg-background p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowRightLeft className="h-4 w-4" />
            <span>Result</span>
          </div>
          <p className="mt-2 break-all font-mono text-lg" role="status">
            {result}
          </p>
        </div>
      ) : (
        <div className="rounded-md border border-dashed bg-muted/50 p-4 text-center text-sm text-muted-foreground">
          Enter seconds or a duration to see the result here.
        </div>
      )}

      <div className="flex items-center gap-2">
        <input
          id="compact-mode"
          type="checkbox"
          checked={settings.compact}
          onChange={(e) => setSettings({ compact: e.target.checked })}
          className="h-4 w-4"
        />
        <Label htmlFor="compact-mode" className="text-sm font-normal">
          Compact format (no zero padding)
        </Label>
      </div>
    </div>
  )
}
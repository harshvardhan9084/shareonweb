'use client'

// HMS Converter — converts between seconds and HH:MM:SS format for editors and
// planners. All math happens in the browser with plain JavaScript; nothing is
// transmitted over the network.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { direction: 'seconds-to-hms' as 'seconds-to-hms' | 'hms-to-seconds' }

function secondsToHms(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(s / 3600)
  const minutes = Math.floor((s % 3600) / 60)
  const secs = s % 60
  return [hours, minutes, secs].map((n) => String(n).padStart(2, '0')).join(':')
}

function hmsToSeconds(hms: string): number | null {
  const parts = hms.trim().split(':')
  if (parts.length < 2 || parts.length > 3) return null
  const nums = parts.map((p) => {
    const n = Number(p)
    return Number.isFinite(n) && n >= 0 ? n : null
  })
  if (nums.some((n) => n === null)) return null
  const [h = 0, m, s = 0] = nums as number[]
  if (m >= 60 || s >= 60) return null
  return h * 3600 + m * 60 + s
}

export function SecondsToHmsTool() {
  const [secondsInput, setSecondsInput] = useState('')
  const [hmsInput, setHmsInput] = useState('')
  const [secondsResult, setSecondsResult] = useState('')
  const [hmsResult, setHmsResult] = useState('')
  const [settings, set] = useToolSettings('seconds-to-hms', DEFAULTS)

  const handleSecondsChange = useCallback((value: string) => {
    setSecondsInput(value)
    const trimmed = value.trim()
    if (!trimmed) {
      setHmsResult('')
      setHmsInput('')
      return
    }
    const n = Number(trimmed)
    if (!Number.isFinite(n) || n < 0) {
      setHmsResult('')
      setHmsInput('')
      toast.error('Enter a non-negative number of seconds.')
      return
    }
    const hms = secondsToHms(n)
    setHmsResult(hms)
    setHmsInput(hms)
  }, [])

  const handleHmsChange = useCallback((value: string) => {
    setHmsInput(value)
    if (!value.trim()) {
      setSecondsResult('')
      setSecondsInput('')
      return
    }
    const total = hmsToSeconds(value)
    if (total === null) {
      setSecondsResult('')
      setSecondsInput('')
      toast.error('Use HH:MM:SS format, e.g. 01:30:00.')
      return
    }
    setSecondsResult(String(total))
    setSecondsInput(String(total))
  }, [])

  const handleDirectionChange = useCallback((dir: 'seconds-to-hms' | 'hms-to-seconds') => {
    set({ direction: dir })
    setSecondsInput('')
    setHmsInput('')
    setSecondsResult('')
    setHmsResult('')
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversions happen in this tab. Your numbers never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="direction-select">Conversion direction</Label>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={settings.direction === 'seconds-to-hms' ? 'default' : 'outline'}
            className="min-h-11"
            onClick={() => handleDirectionChange('seconds-to-hms')}
          >
            Seconds → HH:MM:SS
          </Button>
          <Button
            type="button"
            variant={settings.direction === 'hms-to-seconds' ? 'default' : 'outline'}
            className="min-h-11"
            onClick={() => handleDirectionChange('hms-to-seconds')}
          >
            HH:MM:SS → Seconds
          </Button>
        </div>
      </div>

      {settings.direction === 'seconds-to-hms' ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="seconds-input">Seconds</Label>
            <Input
              id="seconds-input"
              type="number"
              min="0"
              step="1"
              placeholder="e.g. 3661"
              value={secondsInput}
              onChange={(e) => handleSecondsChange(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hms-result">HH:MM:SS</Label>
            <div className="flex items-center gap-2">
              <Input
                id="hms-result"
                readOnly
                placeholder="01:01:01"
                value={hmsResult}
                className="min-h-11 flex-1 font-mono"
              />
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                disabled={!hmsResult}
                onClick={() => copyWithFeedback(hmsResult)}
              >
                Copy
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="hms-input">HH:MM:SS</Label>
            <Input
              id="hms-input"
              placeholder="e.g. 01:01:01"
              value={hmsInput}
              onChange={(e) => handleHmsChange(e.target.value)}
              className="min-h-11 font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="seconds-result">Seconds</Label>
            <div className="flex items-center gap-2">
              <Input
                id="seconds-result"
                readOnly
                placeholder="3661"
                value={secondsResult}
                className="min-h-11 flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                disabled={!secondsResult}
                onClick={() => copyWithFeedback(secondsResult)}
              >
                Copy
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

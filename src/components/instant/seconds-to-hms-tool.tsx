'use client'

// HMS Converter — converts between seconds and HH:MM:SS entirely in the browser.
// No network, no servers: the math is plain arithmetic on the user's input.

import { useCallback, useState } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function SecondsToHmsTool() {
  const [seconds, setSeconds] = useState('')
  const [hms, setHms] = useState('')
  const [settings, setSettings] = useToolSettings('seconds-to-hms', { autoCopy: false })

  const secondsToHms = useCallback((raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      toast.error('Enter a number of seconds first.')
      return ''
    }
    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
      toast.error('Seconds must be a non-negative number.')
      return ''
    }
    const n = Number(trimmed)
    if (!Number.isFinite(n)) {
      toast.error('That number is too large.')
      return ''
    }
    const total = Math.floor(n)
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s = total % 60
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':')
  }, [])

  const hmsToSeconds = useCallback((raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      toast.error('Enter a timecode like 1:02:03.')
      return ''
    }
    if (!/^\d+(:\d+){1,2}$/.test(trimmed)) {
      toast.error('Use MM:SS or HH:MM:SS with numbers only.')
      return ''
    }
    const parts = trimmed.split(':').map((p) => Number(p))
    const [h = 0, m, s] = parts.length === 3 ? parts : [0, ...parts]
    if (m > 59 || s > 59) {
      toast.error('Minutes and seconds must be less than 60.')
      return ''
    }
    const total = h * 3600 + m * 60 + s
    if (!Number.isSafeInteger(total)) {
      toast.error('That timecode is too large.')
      return ''
    }
    return String(total)
  }, [])

  const handleSecondsChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value
      setSeconds(raw)
      if (raw.trim()) {
        const out = secondsToHms(raw)
        setHms(out)
        if (settings.autoCopy && out) copyWithFeedback(out)
      } else {
        setHms('')
      }
    },
    [secondsToHms, settings.autoCopy],
  )

  const handleHmsChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value
      setHms(raw)
      if (raw.trim()) {
        const out = hmsToSeconds(raw)
        setSeconds(out)
        if (settings.autoCopy && out) copyWithFeedback(out)
      } else {
        setSeconds('')
      }
    },
    [hmsToSeconds, settings.autoCopy],
  )

  const clearAll = useCallback(() => {
    setSeconds('')
    setHms('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="seconds-input">Seconds</Label>
        <Input
          id="seconds-input"
          inputMode="numeric"
          placeholder="e.g. 3725"
          value={seconds}
          onChange={handleSecondsChange}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="hms-input">HH:MM:SS</Label>
        <Input
          id="hms-input"
          placeholder="e.g. 1:02:05"
          value={hms}
          onChange={handleHmsChange}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            if (hms) copyWithFeedback(hms)
            else toast.error('Nothing to copy yet.')
          }}
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy timecode
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            if (seconds) copyWithFeedback(seconds)
            else toast.error('Nothing to copy yet.')
          }}
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy seconds
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={clearAll}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
    </div>
  )
}

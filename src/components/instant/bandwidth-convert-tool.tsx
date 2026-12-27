'use client'

// Bandwidth Converter — converts between Mbps, MB/s, and transfer
// times entirely on-device using simple arithmetic.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useRunShortcut } from '@/components/instant/instant-kit'

const DEFAULTS = {
  speedUnit: 'Mbps',
  sizeUnit: 'MB',
  timeUnit: 'sec',
}

const MB_TO_MBPS = 8
const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600

type Unit = 'Mbps' | 'MB/s' | 'MB' | 'GB' | 'sec' | 'min' | 'hr'

function toBase(value: number, unit: Unit): number {
  switch (unit) {
    case 'Mbps': return value
    case 'MB/s': return value * MB_TO_MBPS
    case 'MB': return value * MB_TO_MBPS
    case 'GB': return value * 1024 * MB_TO_MBPS
    case 'sec': return value
    case 'min': return value * SECONDS_PER_MINUTE
    case 'hr': return value * SECONDS_PER_HOUR
  }
}

function fromBase(value: number, unit: Unit): number {
  switch (unit) {
    case 'Mbps': return value
    case 'MB/s': return value / MB_TO_MBPS
    case 'MB': return value / MB_TO_MBPS
    case 'GB': return value / (1024 * MB_TO_MBPS)
    case 'sec': return value
    case 'min': return value / SECONDS_PER_MINUTE
    case 'hr': return value / SECONDS_PER_HOUR
  }
}

function formatResult(value: number): string {
  if (!Number.isFinite(value) || value < 0) return ''
  if (value >= 1000) return value.toFixed(2)
  if (value >= 1) return value.toFixed(3)
  return value.toPrecision(3)
}

export function BandwidthConvertTool() {
  const [speed, setSpeed] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [time, setTime] = useState('')
  const [result, setResult] = useState('')
  const [resultLabel, setResultLabel] = useState('')
  const [settings, set] = useToolSettings('bandwidth-convert', DEFAULTS)

  const run = useCallback(() => {
    const speedNum = speed ? parseFloat(speed) : NaN
    const sizeNum = fileSize ? parseFloat(fileSize) : NaN
    const timeNum = time ? parseFloat(time) : NaN

    const filled = [Number.isFinite(speedNum), Number.isFinite(sizeNum), Number.isFinite(timeNum)].filter(Boolean).length
    if (filled < 2) {
      toast.error('Enter at least two values to convert.')
      return
    }
    if (filled > 2) {
      toast.error('Enter exactly two values — leave the third blank.')
      return
    }

    if (speedNum < 0 || sizeNum < 0 || timeNum < 0) {
      toast.error('Values cannot be negative.')
      return
    }

    const speedMbps = toBase(speedNum, settings.speedUnit as Unit)
    const sizeMbps = toBase(sizeNum, settings.sizeUnit as Unit)
    const timeSec = toBase(timeNum, settings.timeUnit as Unit)

    if (!Number.isFinite(speedNum)) {
      if (timeSec === 0) {
        toast.error('Time cannot be zero.')
        return
      }
      const calculated = sizeMbps / timeSec
      setResult(formatResult(fromBase(calculated, settings.speedUnit as Unit)))
      setResultLabel(`Speed (${settings.speedUnit})`)
    } else if (!Number.isFinite(sizeNum)) {
      const calculated = speedMbps * timeSec
      setResult(formatResult(fromBase(calculated, settings.sizeUnit as Unit)))
      setResultLabel(`File size (${settings.sizeUnit})`)
    } else {
      if (speedMbps === 0) {
        toast.error('Speed cannot be zero.')
        return
      }
      const calculated = sizeMbps / speedMbps
      setResult(formatResult(fromBase(calculated, settings.timeUnit as Unit)))
      setResultLabel(`Time (${settings.timeUnit})`)
    }
  }, [speed, fileSize, time, settings])

  useRunShortcut(run)

  const clear = useCallback(() => {
    setSpeed('')
    setFileSize('')
    setTime('')
    setResult('')
    setResultLabel('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen locally in this tab — no data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="speed-input">Speed</Label>
          <div className="flex gap-2">
            <Input
              id="speed-input"
              type="number"
              min="0"
              placeholder="e.g. 100"
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={settings.speedUnit} onValueChange={(v) => set({ speedUnit: v })}>
              <SelectTrigger id="speed-unit" className="min-h-11 w-28">
                {settings.speedUnit}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Mbps">Mbps</SelectItem>
                <SelectItem value="MB/s">MB/s</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="size-input">File size</Label>
          <div className="flex gap-2">
            <Input
              id="size-input"
              type="number"
              min="0"
              placeholder="e.g. 700"
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={settings.sizeUnit} onValueChange={(v) => set({ sizeUnit: v })}>
              <SelectTrigger id="size-unit" className="min-h-11 w-28">
                {settings.sizeUnit}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MB">MB</SelectItem>
                <SelectItem value="GB">GB</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="time-input">Time</Label>
          <div className="flex gap-2">
            <Input
              id="time-input"
              type="number"
              min="0"
              placeholder="e.g. 60"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={settings.timeUnit} onValueChange={(v) => set({ timeUnit: v })}>
              <SelectTrigger id="time-unit" className="min-h-11 w-28">
                {settings.timeUnit}
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sec">seconds</SelectItem>
                <SelectItem value="min">minutes</SelectItem>
                <SelectItem value="hr">hours</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
        <TwoStepClear
          onErase={clear}
          question="Clear all values?"
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>
      {result && (
        <div className="space-y-2">
          <Label>{resultLabel}</Label>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
              {result}
            </code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

// Download Time Calculator — estimates transfer time from file size and speed.
// Runs fully in the browser; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { binary: true }

const SIZE_UNITS = [
  { value: 'B', label: 'Bytes' },
  { value: 'KB', label: 'KB' },
  { value: 'MB', label: 'MB' },
  { value: 'GB', label: 'GB' },
  { value: 'TB', label: 'TB' },
]

const SPEED_UNITS = [
  { value: 'Bps', label: 'B/s' },
  { value: 'KBps', label: 'KB/s' },
  { value: 'MBps', label: 'MB/s' },
  { value: 'GBps', label: 'GB/s' },
]

const BASE = 1024

export function DataTransferTimeTool() {
  const [size, setSize] = useState('500')
  const [sizeUnit, setSizeUnit] = useState('MB')
  const [speed, setSpeed] = useState('10')
  const [speedUnit, setSpeedUnit] = useState('MBps')
  const [settings, set] = useToolSettings('data-transfer-time', DEFAULTS)

  const result = useMemo(() => {
    const sizeNum = parseFloat(size)
    const speedNum = parseFloat(speed)
    if (!sizeNum || !speedNum || sizeNum <= 0 || speedNum <= 0) return null

    const sizeBytes = sizeNum * Math.pow(BASE, SIZE_UNITS.findIndex(u => u.value === sizeUnit))
    const speedBytes = speedNum * Math.pow(BASE, SPEED_UNITS.findIndex(u => u.value === speedUnit))
    const seconds = sizeBytes / speedBytes
    if (!isFinite(seconds)) return null

    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    const raw = Math.floor(seconds)

    return {
      raw,
      h,
      m,
      s,
      human: h > 0 ? `${h}h ${m}m ${s}s` : m > 0 ? `${m}m ${s}s` : `${s}s`,
    }
  }, [size, sizeUnit, speed, speedUnit])

  const run = useCallback(() => {
    if (!result) {
      toast.error('Enter positive file size and speed values.')
      return
    }
    toast.success(`Estimated time: ${result.human}`)
  }, [result])

  const downloadResult = useCallback(() => {
    if (!result) return
    const text = `File size: ${size} ${sizeUnit}\nTransfer speed: ${speed} ${speedUnit}\nEstimated time: ${result.human} (${result.raw} seconds)\n`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('download-time.txt'))
  }, [result, size, sizeUnit, speed, speedUnit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="file-size">File size</Label>
          <div className="flex gap-2">
            <Input
              id="file-size"
              type="number"
              min="0"
              step="any"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={sizeUnit} onValueChange={setSizeUnit}>
              <SelectTrigger id="file-size-unit" className="min-h-11 w-24">
                {sizeUnit}
              </SelectTrigger>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="transfer-speed">Transfer speed</Label>
          <div className="flex gap-2">
            <Input
              id="transfer-speed"
              type="number"
              min="0"
              step="any"
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={speedUnit} onValueChange={setSpeedUnit}>
              <SelectTrigger id="transfer-speed-unit" className="min-h-11 w-24">
                {speedUnit}
              </SelectTrigger>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Label htmlFor="unit-toggle" className="text-sm">Binary units (1024)</Label>
        <input
          id="unit-toggle"
          type="checkbox"
          checked={settings.binary}
          onChange={(e) => set({ binary: e.target.checked })}
          className="h-5 w-5"
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>

      {result && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          <div className="text-sm text-muted-foreground">Estimated time</div>
          <div className="text-2xl font-semibold">{result.human}</div>
          <div className="text-xs text-muted-foreground">{result.raw} seconds</div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.human)}>
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResult}>
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

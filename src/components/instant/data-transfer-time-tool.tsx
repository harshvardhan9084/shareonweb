'use client'

// Download Time Calculator — estimates transfer time from file size and speed.
// All math is done locally in the browser; nothing is sent to a server.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DataTransferTimeTool() {
  const [fileSize, setFileSize] = useState('')
  const [sizeUnit, setSizeUnit] = useState('MB')
  const [speed, setSpeed] = useState('')
  const [speedUnit, setSpeedUnit] = useState('Mbps')

  const [settings, setSettings] = useToolSettings('data-transfer-time', {
    sizeUnit: 'MB',
    speedUnit: 'Mbps',
  })

  const sizeUnits = ['B', 'KB', 'MB', 'GB']
  const speedUnits = ['Mbps', 'MB/s']

  const sizeToBytes = useCallback((value: number, unit: string) => {
    const mult: Record<string, number> = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3 }
    return value * (mult[unit] ?? 1)
  }, [])

  const speedToBytesPerSec = useCallback((value: number, unit: string) => {
    // Mbps = megabits per second; 1 byte = 8 bits
    if (unit === 'Mbps') return (value * 1024 * 1024) / 8
    return value * 1024 * 1024 // MB/s
  }, [])

  const result = useMemo(() => {
    const sizeNum = parseFloat(fileSize)
    const speedNum = parseFloat(speed)
    if (isNaN(sizeNum) || isNaN(speedNum) || sizeNum <= 0 || speedNum <= 0) return null

    const bytes = sizeToBytes(sizeNum, sizeUnit)
    const bytesPerSec = speedToBytesPerSec(speedNum, speedUnit)
    const seconds = bytes / bytesPerSec

    if (!isFinite(seconds) || seconds < 0) return null
    if (seconds < 1) return `${(seconds * 1000).toFixed(0)} ms`
    if (seconds < 60) return `${seconds.toFixed(1)} seconds`
    if (seconds < 3600) {
      const m = Math.floor(seconds / 60)
      const s = Math.round(seconds % 60)
      return `${m} min ${s} sec`
    }
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.round(seconds % 60)
    return `${h} hr ${m} min ${s} sec`
  }, [fileSize, speed, sizeUnit, speedUnit, sizeToBytes, speedToBytesPerSec])

  const handleSizeUnitChange = (v: string) => {
    setSizeUnit(v)
    setSettings({ ...settings, sizeUnit: v })
  }

  const handleSpeedUnitChange = (v: string) => {
    setSpeedUnit(v)
    setSettings({ ...settings, speedUnit: v })
  }

  const handleCopy = () => {
    if (result) {
      copyWithFeedback(`Estimated transfer time: ${result}`)
    } else {
      toast.error('Enter a valid file size and speed first.')
    }
  }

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
              placeholder="e.g. 750"
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={sizeUnit} onValueChange={handleSizeUnitChange}>
              <SelectTrigger className="min-h-11 w-24" aria-label="File size unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sizeUnits.map((u) => (
                  <SelectItem key={u} value={u}>{u}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="speed">Transfer speed</Label>
          <div className="flex gap-2">
            <Input
              id="speed"
              type="number"
              min="0"
              placeholder="e.g. 50"
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              className="min-h-11 flex-1"
            />
            <Select value={speedUnit} onValueChange={handleSpeedUnitChange}>
              <SelectTrigger className="min-h-11 w-24" aria-label="Speed unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {speedUnits.map((u) => (
                  <SelectItem key={u} value={u}>{u}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 min-h-16 flex items-center gap-3">
        <Timer className="h-5 w-5 text-muted-foreground shrink-0" />
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">Estimated time</p>
          <p className="text-lg font-semibold break-all">
            {result ?? 'Enter values to see result'}
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          className="min-h-11 min-w-11"
          onClick={handleCopy}
          aria-label="Copy estimated time"
        >
          <Copy className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

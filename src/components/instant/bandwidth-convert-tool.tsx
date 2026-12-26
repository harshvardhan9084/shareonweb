'use client'

// Bandwidth Converter — converts between Mbps and MB/s, and estimates
// transfer time for a given file size. All math happens locally in this tab.

import { useCallback, useState } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BandwidthConvertTool() {
  const [speed, setSpeed] = useState('')
  const [speedUnit, setSpeedUnit] = useState<'mbps' | 'mbs'>('mbps')
  const [fileSize, setFileSize] = useState('')
  const [fileUnit, setFileUnit] = useState<'MB' | 'GB'>('GB')
  const [settings, setSettings] = useToolSettings('bandwidth-convert', { autoCompute: true })

  const parsePositive = (s: string): number | null => {
    const n = Number(s)
    if (!s.trim() || !Number.isFinite(n) || n <= 0) return null
    return n
  }

  const compute = useCallback(() => {
    const sp = parsePositive(speed)
    if (!sp) {
      toast.error('Enter a positive speed.')
      return { mbps: null, mbs: null, time: null }
    }
    const mbps = speedUnit === 'mbps' ? sp : sp * 8
    const mbs = speedUnit === 'mbs' ? sp : sp / 8
    let time: string | null = null
    const fs = parsePositive(fileSize)
    if (fs) {
      const mb = fileUnit === 'GB' ? fs * 1024 : fs
      const seconds = mb / mbs
      if (!Number.isFinite(seconds) || seconds < 0) {
        time = 'Too large to estimate'
      } else if (seconds < 60) {
        time = `${seconds.toFixed(1)} sec`
      } else if (seconds < 3600) {
        time = `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} sec`
      } else {
        time = `${Math.floor(seconds / 3600)} hr ${Math.round((seconds % 3600) / 60)} min`
      }
    }
    return { mbps, mbs, time }
  }, [speed, speedUnit, fileSize, fileUnit])

  const result = compute()
  const showResult = parsePositive(speed) !== null

  const clearAll = useCallback(() => {
    setSpeed('')
    setFileSize('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="speed">Speed</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="speed"
            type="number"
            min="0"
            step="any"
            placeholder="e.g. 100"
            value={speed}
            onChange={(e) => setSpeed(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={speedUnit} onValueChange={(v) => setSpeedUnit(v as 'mbps' | 'mbs')} className="min-h-11 w-full sm:w-28">
            <option value="mbps">Mbps</option>
            <option value="mbs">MB/s</option>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="filesize">File size (optional)</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="filesize"
            type="number"
            min="0"
            step="any"
            placeholder="e.g. 1.5"
            value={fileSize}
            onChange={(e) => setFileSize(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={fileUnit} onValueChange={(v) => setFileUnit(v as 'MB' | 'GB')} className="min-h-11 w-full sm:w-28">
            <option value="MB">MB</option>
            <option value="GB">GB</option>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={clearAll}>
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>

      {showResult && result.mbps !== null && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Speed</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="flex-1 break-all rounded-md border bg-background p-2 text-sm">
                {result.mbps.toFixed(2)} Mbps = {result.mbs.toFixed(2)} MB/s
              </code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(`${result.mbps.toFixed(2)} Mbps = ${result.mbs.toFixed(2)} MB/s`)}
              >
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
            </div>
          </div>
          {result.time && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Estimated transfer time</p>
              <code className="block break-all rounded-md border bg-background p-2 text-sm">
                {result.time}
              </code>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

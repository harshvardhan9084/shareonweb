'use client'

// Upload Time Calculator — estimates upload duration from file size and
// connection speed. All math runs in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'MB', speedUnit: 'Mbps' }

function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return '0 sec'
  if (seconds < 60) return `${Math.ceil(seconds)} sec`
  if (seconds < 3600) return `${Math.ceil(seconds / 60)} min ${Math.ceil(seconds % 60)} sec`
  return `${Math.floor(seconds / 3600)} hr ${Math.ceil((seconds % 3600) / 60)} min`
}

export function UploadTimeTool() {
  const [fileSize, setFileSize] = useState('')
  const [speed, setSpeed] = useState('10')
  const [settings, set] = useToolSettings('upload-time', DEFAULTS)

  const onFiles = useCallback((files: File[]) => {
    if (files[0]) {
      setFileSize(String(files[0].size / 1024 / 1024))
      toast.success(`Picked ${files[0].name}`)
    }
  }, [])

  const { pick, input } = useFilePick(undefined, false, false, onFiles)

  const sizeBytes = useMemo(() => {
    const n = parseFloat(fileSize)
    if (!isFinite(n) || n <= 0) return 0
    return settings.unit === 'GB' ? n * 1024 * 1024 * 1024 : n * 1024 * 1024
  }, [fileSize, settings.unit])

  const speedBytesPerSec = useMemo(() => {
    const n = parseFloat(speed)
    if (!isFinite(n) || n <= 0) return 0
    return settings.speedUnit === 'MB/s' ? n * 1024 * 1024 : n * 1000 * 1000 / 8
  }, [speed, settings.speedUnit])

  const seconds = useMemo(() => {
    if (!sizeBytes || !speedBytesPerSec) return 0
    return sizeBytes / speedBytesPerSec
  }, [sizeBytes, speedBytesPerSec])

  const run = useCallback(() => {
    const size = parseFloat(fileSize)
    const spd = parseFloat(speed)
    if (!isFinite(size) || size <= 0) {
      toast.error('Enter a file size first.')
      return
    }
    if (!isFinite(spd) || spd <= 0) {
      toast.error('Enter an upload speed.')
      return
    }
    toast.success(`Estimated time: ${formatDuration(seconds)}`)
  }, [fileSize, speed, seconds])

  const resultText = seconds > 0
    ? `${formatDuration(seconds)} (${(sizeBytes / 1024 / 1024).toFixed(2)} MB at ${(speedBytesPerSec / 1024 / 1024).toFixed(2)} MB/s)`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No file leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="file-size">File size</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            id="file-size"
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 250"
            value={fileSize}
            onChange={(e) => setFileSize(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="size-unit" className="min-h-11 w-full sm:w-28">
              <span>{settings.unit}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MB">MB</SelectItem>
              <SelectItem value="GB">GB</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" onClick={pick} className="min-h-11 w-full sm:w-auto">
          Pick a file
        </Button>
        {input}
      </div>
      <div className="space-y-2">
        <Label htmlFor="speed">Upload speed</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            id="speed"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 10"
            value={speed}
            onChange={(e) => setSpeed(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={settings.speedUnit} onValueChange={(v) => set({ speedUnit: v })}>
            <SelectTrigger id="speed-unit" className="min-h-11 w-full sm:w-28">
              <span>{settings.speedUnit}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Mbps">Mbps</SelectItem>
              <SelectItem value="MB/s">MB/s</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Estimate
      </Button>
      {resultText && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-background p-3">
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">Estimated upload time</p>
            <p className="text-lg font-semibold">{formatDuration(seconds)}</p>
          </div>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(resultText)}>
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}

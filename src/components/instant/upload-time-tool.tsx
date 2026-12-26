'use client'

// Upload Time Calculator — estimates upload duration from file size and connection speed.
// Everything stays on this device; no file is ever uploaded.

import { useCallback, useState } from 'react'
import { Copy, Download, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function UploadTimeTool() {
  const [fileSizeMB, setFileSizeMB] = useState('')
  const [speedMbps, setSpeedMbps] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')

  const [settings, setSettings] = useToolSettings('upload-time', {
    speedPreset: '25',
    customSpeed: '',
  })

  const formatDuration = useCallback((seconds: number) => {
    if (seconds < 60) return `${seconds.toFixed(1)} seconds`
    if (seconds < 3600) {
      const m = Math.floor(seconds / 60)
      const s = seconds - m * 60
      return `${m} min ${s.toFixed(0)} sec`
    }
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds - h * 3600) / 60)
    return `${h} hr ${m} min`
  }, [])

  const handleFilePick = useCallback((file: File) => {
    const mb = file.size / (1024 * 1024)
    setFileSizeMB(mb.toFixed(2))
    setFileName(file.name)
  }, [])

  const handleSpeedChange = useCallback((value: string) => {
    setSpeedMbps(value)
    setSettings('speedPreset', value)
  }, [settings])

  const calculate = useCallback(() => {
    const size = parseFloat(fileSizeMB)
    const speed = parseFloat(speedMbps === 'custom' ? settings.customSpeed : speedMbps)

    if (!fileSizeMB || isNaN(size) || size <= 0) {
      toast.error('Enter a file size greater than zero.')
      return
    }
    if (!speed || isNaN(speed) || speed <= 0) {
      toast.error('Enter an upload speed greater than zero.')
      return
    }

    // size in MB, speed in Mbps (megabits per second)
    // 1 MB = 8 megabits
    const seconds = (size * 8) / speed
    setResult(formatDuration(seconds))
  }, [fileSizeMB, speedMbps, settings.customSpeed, formatDuration])

  const downloadResult = useCallback(() => {
    if (!result) return
    const text = `Upload Time Estimate\nFile: ${fileName || 'Custom size'}\nSize: ${fileSizeMB} MB\nSpeed: ${speedMbps === 'custom' ? settings.customSpeed : speedMbps} Mbps\nEstimated time: ${result}\n`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('upload-time-estimate.txt'))
  }, [result, fileName, fileSizeMB, speedMbps, settings.customSpeed])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your file is never uploaded." />

      <div className="space-y-2">
        <Label htmlFor="file-input">Choose a file</Label>
        <Input
          id="file-input"
          type="file"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFilePick(file)
          }}
          className="min-h-11"
        />
        {fileName && <p className="text-sm text-muted-foreground">{fileName} — {formatBytes(parseFloat(fileSizeMB) * 1024 * 1024)}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="size-input">Or enter file size (MB)</Label>
        <Input
          id="size-input"
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g. 250"
          value={fileSizeMB}
          onChange={(e) => setFileSizeMB(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="speed-select">Upload speed</Label>
        <Select value={speedMbps || settings.speedPreset} onValueChange={handleSpeedChange}>
          <SelectTrigger id="speed-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select speed" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5">5 Mbps (slow)</SelectItem>
            <SelectItem value="10">10 Mbps</SelectItem>
            <SelectItem value="25">25 Mbps</SelectItem>
            <SelectItem value="50">50 Mbps</SelectItem>
            <SelectItem value="100">100 Mbps (fast)</SelectItem>
            <SelectItem value="custom">Custom…</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {speedMbps === 'custom' && (
        <div className="space-y-2">
          <Label htmlFor="custom-speed">Custom speed (Mbps)</Label>
          <Input
            id="custom-speed"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 37.5"
            value={settings.customSpeed}
            onChange={(e) => setSettings('customSpeed', e.target.value)}
            className="min-h-11"
          />
        </div>
      )}

      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">
        <Timer className="mr-2 h-4 w-4" />
        Calculate
      </Button>

      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <p className="text-sm text-muted-foreground">Estimated upload time</p>
          <p className="text-2xl font-semibold">{result}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResult}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

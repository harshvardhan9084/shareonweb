'use client'

// Bitrate Calculator — computes a recommended video bitrate from resolution,
// fps, and a quality target, plus an estimated file size for one minute.
// Everything is calculated locally; no data leaves this tab.

import { useCallback, useMemo } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const RESOLUTIONS = [
  { label: '480p (854×480)', width: 854, height: 480 },
  { label: '720p (1280×720)', width: 1280, height: 720 },
  { label: '1080p (1920×1080)', width: 1920, height: 1080 },
  { label: '1440p (2560×1440)', width: 2560, height: 1440 },
  { label: '4K (3840×2160)', width: 3840, height: 2160 },
]

const FPS_OPTIONS = [24, 25, 30, 48, 50, 60, 120]

const QUALITY_LABELS = ['Low', 'Medium', 'High', 'Very High', 'Visually Lossless']
const QUALITY_FACTORS = [0.06, 0.1, 0.14, 0.18, 0.22]

const bitrateMbps = (width: number, height: number, fps: number, qualityIndex: number) => {
  const pixels = width * height
  const bitsPerPixel = QUALITY_FACTORS[qualityIndex] * (fps / 30)
  return (pixels * bitsPerPixel) / 1_000_000
}

const fileSizeMB = (bitrateMbps: number, seconds: number) => {
  return (bitrateMbps * seconds) / 8
}

export function BitrateCalcTool() {
  const settings = useToolSettings('sow-bitrate-calc-settings-v1', {
    resolutionIndex: 2,
    fps: 30,
    qualityIndex: 2,
  })

  const resolution = RESOLUTIONS[settings.resolutionIndex] ?? RESOLUTIONS[2]
  const fps = settings.fps
  const qualityIndex = settings.qualityIndex

  const result = useMemo(() => {
    const mbps = bitrateMbps(resolution.width, resolution.height, fps, qualityIndex)
    const kbps = mbps * 1000
    const sizeMB = fileSizeMB(mbps, 60)
    return { mbps, kbps, sizeMB }
  }, [resolution, fps, qualityIndex])

  const formattedMbps = result.mbps.toFixed(2)
  const formattedKbps = Math.round(result.kbps).toLocaleString()
  const formattedSize = result.sizeMB.toFixed(1)

  const handleCopy = useCallback(() => {
    const text = `${formattedMbps} Mbps (${formattedKbps} kbps)`
    copyWithFeedback(text)
  }, [formattedMbps, formattedKbps])

  const handleDownload = useCallback(() => {
    const content = `Bitrate Calculator Result\nResolution: ${resolution.width}×${resolution.height}\nFPS: ${fps}\nQuality: ${QUALITY_LABELS[qualityIndex]}\nRecommended Bitrate: ${formattedMbps} Mbps (${formattedKbps} kbps)\nEst. File Size (1 min): ${formattedSize} MB\n`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('bitrate-result.txt'))
  }, [resolution, fps, qualityIndex, formattedMbps, formattedKbps, formattedSize])

  const handleResolutionChange = (value: string) => {
    settings.set({ ...settings, resolutionIndex: Number(value) })
  }

  const handleFpsChange = (value: string) => {
    settings.set({ ...settings, fps: Number(value) })
  }

  const handleQualityChange = (value: number[]) => {
    settings.set({ ...settings, qualityIndex: value[0] })
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. No video is uploaded, no data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="resolution">Resolution</Label>
        <Select
          id="resolution"
          value={String(settings.resolutionIndex)}
          onValueChange={handleResolutionChange}
        >
          {RESOLUTIONS.map((r, i) => (
            <option key={r.label} value={String(i)}>
              {r.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="fps">Frame Rate</Label>
        <Select id="fps" value={String(fps)} onValueChange={handleFpsChange}>
          {FPS_OPTIONS.map((f) => (
            <option key={f} value={String(f)}>
              {f} fps
n </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="quality">Quality Target</Label>
          <span className="text-sm text-muted-foreground">{QUALITY_LABELS[qualityIndex]}</span>
        </div>
        <Slider
          id="quality"
          min={0}
          max={4}
          step={1}
          value={[qualityIndex]}
          onValueChange={handleQualityChange}
        />
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Recommended Bitrate</span>
          <span className="text-2xl font-semibold">{formattedMbps} <span className="text-sm font-normal text-muted-foreground">Mbps</span></span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">In kbps</span>
          <span className="text-lg font-medium">{formattedKbps} kbps</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Est. File Size (1 min)</span>
          <span className="text-lg font-medium">{formattedSize} MB</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy Bitrate
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download Result
        </Button>
      </div>
    </div>
  )
}

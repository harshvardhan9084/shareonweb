'use client'

// Bitrate Calculator — picks a recommended video bitrate from resolution, frame
// rate and quality target. Pure math in the browser; nothing leaves this tab.

import { useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  resolution: '1920x1080',
  fps: '30',
  quality: 0.7,
}

const RESOLUTIONS = [
  { value: '854x480', label: '480p (854×480)' },
  { value: '1280x720', label: '720p (1280×720)' },
  { value: '1920x1080', label: '1080p (1920×1080)' },
  { value: '2560x1440', label: '1440p (2560×1440)' },
  { value: '3840x2160', label: '4K (3840×2160)' },
]

const FPS_OPTIONS = [
  { value: '24', label: '24 fps' },
  { value: '25', label: '25 fps' },
  { value: '30', label: '30 fps' },
  { value: '48', label: '48 fps' },
  { value: '60', label: '60 fps' },
]

export function BitrateCalcTool() {
  const [settings, set] = useToolSettings('bitrate-calc', DEFAULTS)

  const bitrateMbps = useCallback(() => {
    const [w, h] = settings.resolution.split('x').map(Number)
    const pixels = w * h
    const fps = Number(settings.fps)
    const bitsPerPixel = 0.07 + settings.quality * 0.13
    const mbps = (pixels * fps * bitsPerPixel) / 1_000_000
    return mbps.toFixed(1)
  }, [settings.resolution, settings.fps, settings.quality])

  const copy = useCallback(() => {
    const ok = copyWithFeedback(`${bitrateMbps()} Mbps`)
    if (!ok) toast.error('Could not copy the bitrate.')
  }, [bitrateMbps])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This calculator runs entirely in this tab — no video is uploaded or processed anywhere." />

      <div className="space-y-2">
        <Label htmlFor="resolution-select">Resolution</Label>
        <Select
          value={settings.resolution}
          onValueChange={(v) => set({ resolution: v })}
        >
          <SelectTrigger id="resolution-select" className="min-h-11 w-full">
            {RESOLUTIONS.find((r) => r.value === settings.resolution)?.label}
          </SelectTrigger>
          <SelectContent>
            {RESOLUTIONS.map((r) => (
              <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="fps-select">Frame rate</Label>
        <Select
          value={settings.fps}
          onValueChange={(v) => set({ fps: v })}
        >
          <SelectTrigger id="fps-select" className="min-h-11 w-full">
            {FPS_OPTIONS.find((f) => f.value === settings.fps)?.label}
          </SelectTrigger>
          <SelectContent>
            {FPS_OPTIONS.map((f) => (
              <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="quality-slider">Quality: {settings.quality < 0.4 ? 'Standard' : settings.quality < 0.7 ? 'Balanced' : 'High'}</Label>
        <Slider
          id="quality-slider"
          min={0}
          max={1}
          step={0.05}
          value={[settings.quality]}
          onValueChange={(vals) => set({ quality: vals[0] })}
          className="min-h-11"
        />
      </div>

      <div className="rounded-lg border bg-background p-4 text-center">
        <p className="text-sm text-muted-foreground">Recommended bitrate</p>
        <p className="mt-1 text-3xl font-semibold">{bitrateMbps()} <span className="text-lg font-normal text-muted-foreground">Mbps</span></p>
        <p className="mt-1 text-xs text-muted-foreground">A good starting point for your encoder settings.</p>
      </div>

      <Button onClick={copy} className="min-h-11 w-full sm:w-auto">Copy bitrate</Button>
    </div>
  )
}

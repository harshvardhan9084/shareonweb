'use client'

// Screen Size Preview — preview your layout inside common device frames.
// Everything is rendered in this tab; no network requests are made.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  device: 'phone',
  width: 390,
  height: 844,
  scale: 60,
}

const DEVICES: Record<string, { label: string; width: number; height: number }> = {
  phone: { label: 'Phone', width: 390, height: 844 },
  tablet: { label: 'Tablet', width: 768, height: 1024 },
  laptop: { label: 'Laptop', width: 1440, height: 900 },
  desktop: { label: 'Desktop', width: 1920, height: 1080 },
}

export function ScreenSizePreviewTool() {
  const [settings, set] = useToolSettings('screen-size-preview', DEFAULTS)
  const [markup, setMarkup] = useState('<h1>Hello</h1><p>Your content here.</p>')
  const [custom, setCustom] = useState(false)

  const device = DEVICES[settings.device] ?? DEVICES.phone
  const frameWidth = custom ? settings.width : device.width
  const frameHeight = custom ? settings.height : device.height
  const scale = settings.scale / 100

  const frameHtml = useMemo(() => {
    const safeMarkup = markup.replace(/</g, '&lt;').replace(/>/g, '&gt;')
    return `<div style="width:${frameWidth}px;height:${frameHeight}px;border:1px solid #ccc;overflow:auto;background:#fff;color:#111;font-family:system-ui,sans-serif;padding:16px;">${safeMarkup}</div>`
  }, [markup, frameWidth, frameHeight])

  const handleDeviceChange = useCallback((value: string) => {
    const d = DEVICES[value]
    if (d) {
      set({ device: value, width: d.width, height: d.height })
      setCustom(false)
    }
  }, [set])

  const handleCustomToggle = useCallback(() => {
    setCustom((prev) => !prev)
  }, [])

  const handleCopy = useCallback(async () => {
    const ok = await copyWithFeedback(frameHtml)
    if (!ok) toast.error('Could not copy the frame HTML.')
  }, [frameHtml])

  const handleDownload = useCallback(() => {
    const blob = new Blob([frameHtml], { type: 'text/html' })
    downloadBlob(blob, 'screen-preview.html')
  }, [frameHtml])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your markup and preview stay in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="device-select">Device</Label>
          <Select value={settings.device} onValueChange={handleDeviceChange}>
            <SelectTrigger id="device-select" className="min-h-11">
              <SelectValue placeholder="Select device" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(DEVICES).map(([key, d]) => (
                <SelectItem key={key} value={key}>{d.label} — {d.width}×{d.height}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="custom-toggle">Custom size</Label>
          <Button id="custom-toggle" variant="outline" className="min-h-11 w-full" onClick={handleCustomToggle}>
            {custom ? 'Using custom size' : 'Use preset size'}
          </Button>
        </div>
      </div>

      {custom && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="custom-width">Width (px)</Label>
            <Input
              id="custom-width"
              type="number"
              min={200}
              max={4000}
              value={settings.width}
              onChange={(e) => set({ width: Math.max(200, Math.min(4000, Number(e.target.value) || 200)) })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-height">Height (px)</Label>
            <Input
              id="custom-height"
              type="number"
              min={200}
              max={4000}
              value={settings.height}
              onChange={(e) => set({ height: Math.max(200, Math.min(4000, Number(e.target.value) || 200)) })}
              className="min-h-11"
            />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="markup">HTML markup</Label>
        <textarea
          id="markup"
          value={markup}
          onChange={(e) => setMarkup(e.target.value)}
          rows={5}
          className="w-full rounded-md border bg-background p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="<h1>Hello</h1><p>Your content here.</p>"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="scale">Scale: {settings.scale}%</Label>
        <Slider
          id="scale"
          min={20}
          max={100}
          step={5}
          value={[settings.scale]}
          onValueChange={([v]) => set({ scale: v })}
          className="min-h-11"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">Copy frame HTML</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">Download HTML</Button>
      </div>

      <div>
        <Label className="mb-2 block">Preview</Label>
        <div className="rounded-md border bg-muted p-4">
          <div
            className="mx-auto overflow-hidden rounded-lg border-2 border-border bg-background shadow-lg"
            style={{ width: frameWidth * scale, height: frameHeight * scale }}
          >
            <div
              className="h-full w-full origin-top-left overflow-auto"
              style={{ width: frameWidth, height: frameHeight, transform: `scale(${scale})` }}
              dangerouslySetInnerHTML={{ __html: markup }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

// Screen Size Preview — renders user HTML inside configurable device frames.
// All rendering happens locally in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Download, Monitor, Smartphone, Tablet } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = [
  { name: 'iPhone 14', width: 390, height: 844, icon: Smartphone },
  { name: 'Pixel 7', width: 412, height: 915, icon: Smartphone },
  { name: 'iPad Air', width: 820, height: 1180, icon: Tablet },
  { name: 'MacBook Pro', width: 1512, height: 982, icon: Monitor },
]

export function ScreenSizePreviewTool() {
  const [html, setHtml] = useState('<h1>Hello, world!</h1><p>This is a preview.</p>')
  const [preset, setPreset] = useState(PRESETS[0].name)
  const [customWidth, setCustomWidth] = useState(390)
  const [customHeight, setCustomHeight] = useState(844)
  const [scale, setScale] = useState(0.5)
  const [settings, setSettings] = useToolSettings('screen-size-preview', { lastPreset: PRESESETS[0].name })

  const activePreset = useMemo(() => PRESETS.find((p) => p.name === preset) || PRESETS[0], [preset])
  const width = preset === 'Custom' ? Math.max(1, customWidth) : activePreset.width
  const height = preset === 'Custom' ? Math.max(1, customHeight) : activePreset.height

  const handlePresetChange = useCallback((value: string) => {
    setPreset(value)
    settings.lastPreset = value
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!html.trim()) {
      toast.error('Add some HTML first.')
      return
    }
    const frame = document.getElementById('preview-frame') as HTMLIFrameElement | null
    if (!frame?.contentDocument) return
    const svg = frame.contentDocument.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', String(width))
    svg.setAttribute('height', String(height))
    const foreign = frame.contentDocument.createElementNS('http://www.w3.org/2000/svg', 'foreignObject')
    foreign.setAttribute('width', '100%')
    foreign.setAttribute('height', '100%')
    const body = frame.contentDocument.createElement('div')
    body.innerHTML = html
    foreign.appendChild(body)
    svg.appendChild(foreign)
    const xml = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([xml], { type: 'image/svg+xml' })
    downloadBlob(blob, 'screen-preview.svg')
    toast.success('Preview downloaded as SVG.')
  }, [html, width, height])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything renders in this tab. Your HTML never leaves your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="html-input">HTML</Label>
          <textarea
            id="html-input"
            className="min-h-44 w-full rounded-md border bg-background p-3 text-sm"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
          />
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="preset-select">Device</Label>
            <Select value={preset} onValueChange={handlePresetChange}>
              <SelectTrigger id="preset-select" className="min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRESETS.map((p) => (
                  <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>
                ))}
                <SelectItem value="Custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {preset === 'Custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="custom-width">Width (px)</Label>
                <Input
                  id="custom-width"
                  type="number"
                  value={customWidth}
                  onChange={(e) => setCustomWidth(Number(e.target.value) || 0)}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="custom-height">Height (px)</Label>
                <Input
                  id="custom-height"
                  type="number"
                  value={customHeight}
                  onChange={(e) => setCustomHeight(Number(e.target.value) || 0)}
                  className="min-h-11"
                />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="scale-slider">Scale: {Math.round(scale * 100)}%</Label>
            <Slider
              id="scale-slider"
              min={0.1}
              max={1}
              step={0.05}
              value={[scale]}
              onValueChange={(v) => setScale(v[0])}
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleDownload} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {width} × {height} px
          </p>
        </div>
      </div>
      <div className="rounded-lg border bg-muted/50 p-4">
        <div
          className="mx-auto overflow-hidden rounded-lg border bg-white shadow-sm"
          style={{ width: width * scale, height: height * scale }}
        >
          <iframe
            id="preview-frame"
            title="Screen preview"
            sandbox="allow-scripts"
            srcDoc={`<!doctype html><html><head><style>body{margin:0;font-family:system-ui,sans-serif;padding:16px;box-sizing:border-box}</style></head><body>${html}</body></html>`}
            className="h-full w-full border-0"
            style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}
          />
        </div>
      </div>
    </div>
  )
}
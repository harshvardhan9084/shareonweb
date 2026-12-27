'use client'

// Divider Style Generator — create SVG and CSS section dividers with a live
// preview. All rendering happens locally with plain SVG; nothing is uploaded
// or processed on a server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  shape: 'wave',
  flipX: false,
  flipY: false,
  height: 80,
  color: '#3b82f6'
}

const SHAPES = ['wave', 'zigzag', 'curve', 'spike', 'notch'] as const

type Shape = (typeof SHAPES)[number]

function shapePath(shape: Shape, w: number, h: number): string {
  switch (shape) {
    case 'wave':
      return `M0,${h} C${w * 0.25},0 ${w * 0.75},${h * 2} ${w},${h} L${w},0 L0,0 Z`
    case 'zigzag':
      return `M0,${h} L${w * 0.25},0 L${w * 0.5},${h} L${w * 0.75},0 L${w},${h} L${w},0 L0,0 Z`
    case 'curve':
      return `M0,${h} Q${w * 0.5},${h * 2} ${w},${h} L${w},0 L0,0 Z`
    case 'spike':
      return `M0,${h} L${w * 0.5},0 L${w},${h} L${w},0 L0,0 Z`
    case 'notch':
      return `M0,${h} L${w * 0.33},${h} L${w * 0.5},0 L${w * 0.67},${h} L${w},${h} L${w},0 L0,0 Z`
  }
}

function buildSvg(shape: Shape, flipX: boolean, flipY: boolean, height: number, color: string): string {
  const w = 1440
  const h = height
  const path = shapePath(shape, w, h)
  const transforms: string[] = []
  if (flipX) transforms.push('scale(-1,1) translate(-1440,0)')
  if (flipY) transforms.push(`scale(1,-1) translate(0,-${h})`)
  const transformAttr = transforms.length ? ` transform="${transforms.join(' ')}"` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="display:block;width:100%;height:${h}px">\n  <path d="${path}" fill="${color}"${transformAttr} />\n</svg>`
}

function buildCss(shape: Shape, flipX: boolean, flipY: boolean, height: number, color: string): string {
  const svg = buildSvg(shape, flipX, flipY, height, color)
  const encoded = encodeURIComponent(svg)
  return `.section-divider {\n  width: 100%;\n  height: ${height}px;\n  background-image: url("data:image/svg+xml,${encoded}");\n  background-size: 100% 100%;\n  background-repeat: no-repeat;\n}`
}

export function DividerStyleGenTool() {
  const [settings, set] = useToolSettings('divider-style-gen', DEFAULTS)
  const [svgOutput, setSvgOutput] = useState('')
  const [cssOutput, setCssOutput] = useState('')

  const generate = useCallback(() => {
    setSvgOutput(buildSvg(settings.shape as Shape, settings.flipX, settings.flipY, settings.height, settings.color))
    setCssOutput(buildCss(settings.shape as Shape, settings.flipX, settings.flipY, settings.height, settings.color))
  }, [settings])

  const flipTransform = [
    settings.flipX ? 'scale(-1,1) translate(-1440,0)' : '',
    settings.flipY ? `scale(1,-1) translate(0,-${settings.height})` : ''
  ].filter(Boolean).join(' ')

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your design never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shape">Shape</Label>
          <Select value={settings.shape} onValueChange={(v) => set({ shape: v })}>
            <SelectTrigger id="shape" className="min-h-11 w-full">
              <span>{settings.shape}</span>
            </SelectTrigger>
            <SelectContent>
              {SHAPES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="height">Height: {settings.height}px</Label>
          <Slider
            id="height"
            min={20}
            max={300}
            step={10}
            value={[settings.height]}
            onValueChange={([v]) => set({ height: v })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="color">Fill Color</Label>
          <Input
            id="color"
            type="color"
            value={settings.color}
            onChange={(e) => set({ color: e.target.value })}
            className="min-h-11 h-11 w-full"
          />
        </div>

        <div className="flex items-center gap-6 pt-6">
          <div className="flex items-center gap-2">
            <Switch id="flipX" checked={settings.flipX} onCheckedChange={(v) => set({ flipX: v })} />
            <Label htmlFor="flipX">Flip X</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="flipY" checked={settings.flipY} onCheckedChange={(v) => set({ flipY: v })} />
            <Label htmlFor="flipY">Flip Y</Label>
          </div>
        </div>
      </div>

      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate</Button>

      <div className="rounded-lg border bg-background p-4">
        <p className="mb-2 text-sm font-medium">Live Preview</p>
        <div className="overflow-hidden rounded-md" style={{ height: settings.height }}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox={`0 0 1440 ${settings.height}`}
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <path
              d={shapePath(settings.shape as Shape, 1440, settings.height)}
              fill={settings.color}
              transform={flipTransform || undefined}
            />
          </svg>
        </div>
      </div>

      {svgOutput && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-xs leading-relaxed">{svgOutput}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(svgOutput)}>Copy SVG</Button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 break-all rounded-md border bg-background p-3 text-xs leading-relaxed">{cssOutput}</code>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(cssOutput)}>Copy CSS</Button>
          </div>
        </div>
      )}
    </div>
  )
}

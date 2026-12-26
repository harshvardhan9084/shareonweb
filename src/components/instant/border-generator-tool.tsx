'use client'

// Border Style Generator — composes dashed, dotted, and custom borders with
// a live preview and CSS output. All logic runs in this tab via the browser.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BorderGeneratorTool() {
  const settings = useToolSettings('sow-border-generator-settings-v1', {
    style: 'dashed',
    width: 4,
    color: '#3b82f6',
    radius: 8,
    dash: '8 4',
  })

  const [style, setStyle] = useState(settings.style)
  const [width, setWidth] = useState(settings.width)
  const [color, setColor] = useState(settings.color)
  const [radius, setRadius] = useState(settings.radius)
  const [dash, setDash] = useState(settings.dash)

  const parsedDash = dash.trim().split(/\s+/).map(Number).filter((n) => Number.isFinite(n) && n > 0)
  const dashValid = parsedDash.length >= 2 && parsedDash.every((n) => n <= 200)
  const dashPattern = dashValid ? parsedDash.join(' ') : '8 4'
  const dashOn = parsedDash[0] || 8
  const dashOff = parsedDash[1] || 4
  const dashTotal = dashOn + dashOff

  const borderCss = style === 'custom' ? `${width}px dashed ${color}` : `${width}px ${style} ${color}`
  const borderStyle = style === 'custom'
    ? { borderImage: `repeating-linear-gradient(90deg, ${color} 0, ${color} ${dashOn}px, transparent ${dashOn}px, transparent ${dashTotal}px)` }
    : { border: borderCss }

  const cssOutput = `border: ${borderCss};\n${style === 'custom' ? `border-image: repeating-linear-gradient(90deg, ${color} 0, ${color} ${dashOn}px, transparent ${dashOn}px, transparent ${dashTotal}px);\n` : ''}border-radius: ${radius}px;`

  const copyCss = useCallback(() => {
    copyWithFeedback(cssOutput)
  }, [cssOutput])

  const downloadCss = useCallback(() => {
    if (!cssOutput.trim()) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(new Blob([cssOutput], { type: 'text/css' }), safeFilename('border-style.css'))
  }, [cssOutput])

  const handleDashChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setDash(val)
    const nums = val.trim().split(/\s+/).map(Number).filter((n) => Number.isFinite(n) && n > 0)
    if (nums.length >= 2 && nums.every((n) => n <= 200)) {
      // valid
    } else if (val.trim() !== '') {
      toast.error('Use two positive numbers, e.g., 8 4.')
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing leaves your device." />

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="border-style">Style</Label>
            <Select id="border-style" value={style} onValueChange={setStyle} className="min-h-11">
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
              <option value="double">Double</option>
              <option value="custom">Custom Dash</option>
            </Select>
          </div>

          {style === 'custom' && (
            <div className="space-y-2">
              <Label htmlFor="dash-pattern">Dash Pattern (e.g., 8 4)</Label>
              <Input id="dash-pattern" value={dash} onChange={handleDashChange} placeholder="8 4" className="min-h-11" />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="border-width">Width: {width}px</Label>
            <Slider id="border-width" min={1} max={20} step={1} value={[width]} onValueChange={(v) => setWidth(v[0])} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="border-color">Color</Label>
            <div className="flex items-center gap-2">
              <Input id="border-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="min-h-11 w-16 p-1" />
              <code className="rounded-md border bg-background px-2 py-1 text-sm">{color}</code>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="border-radius">Radius: {radius}px</Label>
            <Slider id="border-radius" min={0} max={50} step={1} value={[radius]} onValueChange={(v) => setRadius(v[0])} />
          </div>
        </div>

        <div className="space-y-4">
          <Label>Preview</Label>
          <div className="flex min-h-40 items-center justify-center rounded-lg border bg-muted p-4">
            <div className="h-32 w-32 rounded-md bg-background" style={{ ...borderStyle, borderRadius: `${radius}px` }} />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="css-output">CSS Output</Label>
        <div className="flex items-start gap-2">
          <code id="css-output" className="min-h-11 flex-1 whitespace-pre-wrap break-all rounded-md border bg-background p-3 text-sm">{cssOutput}</code>
          <div className="flex flex-col gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyCss}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCss}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
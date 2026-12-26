'use client'

// Video Crop Calculator — computes the exact crop dimensions to fit a source
// aspect ratio into a target aspect ratio without distortion. All math is
// done in the browser; no data leaves this device.

import { useCallback, useState } from 'react'
import { Crop, Copy, Eraser } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface RatioPreset {
  label: string
  value: string
}

const PRESETS: RatioPreset[] = [
  { label: '16:9', value: '16:9' },
  { label: '9:16', value: '9:16' },
  { label: '1:1', value: '1:1' },
  { label: '4:3', value: '4:3' },
  { label: '21:9', value: '21:9' },
  { label: 'Custom', value: 'custom' },
]

export function AspectCropCalcTool() {
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [preset, setPreset] = useState('16:9')
  const [customWidth, setCustomWidth] = useState('16')
  const [customHeight, setCustomHeight] = useState('9')
  const [result, setResult] = useState<{ w: number; h: number } | null>(null)

  const settings = useToolSettings('sow-aspect-crop-calc-settings-v1', {
    preset: '16:9',
    customWidth: '16',
    customHeight: '9',
  })

  const targetRatio = useCallback(() => {
    if (preset !== 'custom') {
      const [a, b] = preset.split(':').map(Number)
      return a / b
    }
    const a = parseFloat(customWidth)
    const b = parseFloat(customHeight)
    if (!a || !b || b === 0) return null
    return a / b
  }, [preset, customWidth, customHeight])

  const calculate = useCallback(() => {
    const srcW = parseInt(width, 10)
    const srcH = parseInt(height, 10)
    if (!srcW || !srcH || srcW <= 0 || srcH <= 0) {
      toast.error('Enter a positive width and height.')
      setResult(null)
      return
    }
    const ratio = targetRatio()
    if (!ratio || ratio <= 0) {
      toast.error('Enter a valid target ratio.')
      setResult(null)
      return
    }

    const srcRatio = srcW / srcH
    let cropW: number
    let cropH: number

    if (srcRatio > ratio) {
      // Source is wider — crop the width
      cropH = srcH
      cropW = Math.round(srcH * ratio)
    } else {
      // Source is taller — crop the height
      cropW = srcW
      cropH = Math.round(srcW / ratio)
    }

    setResult({ w: cropW, h: cropH })
  }, [width, height, targetRatio])

  const clearAll = useCallback(() => {
    setWidth('')
    setHeight('')
    setPreset('16:9')
    setCustomWidth('16')
    setCustomHeight('9')
    setResult(null)
    settings.preset = '16:9'
    settings.customWidth = '16'
    settings.customHeight = '9'
  }, [settings])

  const resultText = result ? `${result.w} × ${result.h}` : ''

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen in this tab. Your video never leaves your device." />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="src-width">Source width (px)</Label>
          <Input
            id="src-width"
            type="number"
            min="1"
            placeholder="1920"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="src-height">Source height (px)</Label>
          <Input
            id="src-height"
            type="number"
            min="1"
            placeholder="1080"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="target-ratio">Target ratio</Label>
        <Select value={preset} onValueChange={(v) => { setPreset(v); settings.preset = v }}>
          <SelectTrigger id="target-ratio" className="min-h-11 w-full">
            <SelectValue placeholder="Select ratio" />
          </SelectTrigger>
          <SelectContent>
            {PRESETS.map((p) => (
              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {preset === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="custom-ratio-w">Ratio width</Label>
            <Input
              id="custom-ratio-w"
              type="number"
              min="1"
              placeholder="16"
              value={customWidth}
              onChange={(e) => { setCustomWidth(e.target.value); settings.customWidth = e.target.value }}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-ratio-h">Ratio height</Label>
            <Input
              id="custom-ratio-h"
              type="number"
              min="1"
              placeholder="9"
              value={customHeight}
              onChange={(e) => { setCustomHeight(e.target.value); settings.customHeight = e.target.value }}
              className="min-h-11"
            />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={calculate} className="min-h-11 flex-1">
          <Crop className="mr-2 h-4 w-4" />
          Calculate crop
        </Button>
        <Button variant="outline" onClick={clearAll} className="min-h-11">
          <Eraser className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="rounded-lg border border-border bg-background p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Crop to</p>
              <p className="text-2xl font-bold tracking-tight">{resultText} px</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {result.w === parseInt(width, 10) ? 'Width unchanged' : 'Height unchanged'} · no distortion
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(resultText)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => toast.success('Copied to clipboard')}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
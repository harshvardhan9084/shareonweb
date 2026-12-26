'use client'

// Aspect Ratio Calculator — solves missing width or height for any aspect ratio.
// All calculations happen on-device; nothing is transmitted anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function AspectRatioCalcTool() {
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [ratioA, setRatioA] = useState('16')
  const [ratioB, setRatioB] = useState('9')
  const [mode, setMode] = useState<'width' | 'height'>('height')
  const settings = useToolSettings('sow-aspect-ratio-calc-settings-v1', {
    preset: '16:9',
  })

  const ratio = useMemo(() => {
    const a = parseFloat(ratioA)
    const b = parseFloat(ratioB)
    if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null
    return { a, b }
  }, [ratioA, ratioB])

  const result = useMemo(() => {
    if (!ratio) return ''
    if (mode === 'height') {
      const w = parseFloat(width)
      if (!Number.isFinite(w) || w <= 0) return ''
      const h = (w * ratio.b) / ratio.a
      return Number.isFinite(h) ? h.toFixed(2) : ''
    } else {
      const h = parseFloat(height)
      if (!Number.isFinite(h) || h <= 0) return ''
      const w = (h * ratio.a) / ratio.b
      return Number.isFinite(w) ? w.toFixed(2) : ''
    }
  }, [ratio, width, height, mode])

  const handlePreset = useCallback((value: string) => {
    const [a, b] = value.split(':')
    setRatioA(a)
    setRatioB(b)
    settings.preset = value
  }, [settings])

  const swapMode = useCallback(() => {
    setMode((m) => (m === 'height' ? 'width' : 'height'))
  }, [])

  const copyResult = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid value first.')
      return
    }
    copyWithFeedback(`${mode === 'height' ? 'Height' : 'Width'}: ${result}px`)
  }, [result, mode])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math runs in this tab. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="ratio-preset">Preset ratio</Label>
        <Select
          id="ratio-preset"
          value={settings.preset}
          onValueChange={handlePreset}
          className="min-h-11"
        >
          <option value="16:9">16:9</option>
          <option value="4:3">4:3</option>
          <option value="1:1">1:1</option>
          <option value="21:9">21:9</option>
          <option value="3:2">3:2</option>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="ratio-a">Ratio A</Label>
          <Input
            id="ratio-a"
            type="number"
            min="1"
            step="1"
            value={ratioA}
            onChange={(e) => setRatioA(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ratio-b">Ratio B</Label>
          <Input
            id="ratio-b"
            type="number"
            min="1"
            step="1"
            value={ratioB}
            onChange={(e) => setRatioB(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex items-end gap-3">
        {mode === 'height' ? (
          <div className="flex-1 space-y-2">
            <Label htmlFor="known-width">Known width (px)</Label>
            <Input
              id="known-width"
              type="number"
              min="1"
              step="1"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              placeholder="1920"
              className="min-h-11"
            />
          </div>
        ) : (
          <div className="flex-1 space-y-2">
            <Label htmlFor="known-height">Known height (px)</Label>
            <Input
              id="known-height"
              type="number"
              min="1"
              step="1"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="1080"
              className="min-h-11"
            />
          </div>
        )}
        <Button
          variant="outline"
          className="min-h-11"
          onClick={swapMode}
          aria-label="Swap which dimension is known"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>

      <div className="rounded-md border bg-muted/40 p-4">
        <p className="text-sm text-muted-foreground">
          {mode === 'height' ? 'Computed height' : 'Computed width'}
        </p>
        <p className="mt-1 font-mono text-2xl font-semibold">
          {result ? `${result}px` : '—'}
        </p>
      </div>

      <Button
        onClick={copyResult}
        className="min-h-11 w-full sm:w-auto"
      >
        <Copy className="mr-2 h-4 w-4" />
        Copy result
      </Button>
    </div>
  )
}

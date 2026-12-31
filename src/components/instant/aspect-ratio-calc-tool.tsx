'use client'

// Aspect Ratio Calculator — solve missing width or height from any ratio.
// Everything runs in the browser with simple math; no data leaves the device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { ratio: '16:9', known: 'width' }

const PRESETS: Record<string, [number, number]> = {
  '16:9': [16, 9],
  '4:3': [4, 3],
  '1:1': [1, 1],
  '21:9': [21, 9],
  '3:2': [3, 2],
}

export function AspectRatioCalcTool() {
  const [settings, set] = useToolSettings('aspect-ratio-calc', DEFAULTS)
  const [customW, setCustomW] = useState('')
  const [customH, setCustomH] = useState('')
  const [value, setValue] = useState('')

  const ratio = useMemo(() => {
    if (settings.ratio === 'custom') {
      const w = parseFloat(customW)
      const h = parseFloat(customH)
      if (w > 0 && h > 0) return [w, h] as const
      return null
    }
    return PRESETS[settings.ratio] ?? [16, 9]
  }, [settings.ratio, customW, customH])

  const result = useMemo(() => {
    if (!ratio) return null
    const num = parseFloat(value)
    if (!value || isNaN(num) || num <= 0) return null
    const [rw, rh] = ratio
    if (settings.known === 'width') {
      return { label: 'Height', value: (num * rh / rw).toFixed(2) }
    }
    return { label: 'Width', value: (num * rw / rh).toFixed(2) }
  }, [ratio, value, settings.known])

  const handleCopy = async () => {
    if (!result) {
      toast.error('Enter a valid dimension first.')
      return
    }
    const ok = await copyWithFeedback(`${result.label}: ${result.value}`)
    if (!ok) toast.error('Copy failed.')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math happens in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="ratio-select">Aspect ratio</Label>
        <Select
          value={settings.ratio}
          onValueChange={(v) => set({ ratio: v })}
        >
          <SelectTrigger id="ratio-select" className="min-h-11">
            <span>{settings.ratio}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.keys(PRESETS).map((r) => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
            <SelectItem value="custom">Custom…</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.ratio === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="custom-w">Width</Label>
            <Input
              id="custom-w"
              type="number"
              min="1"
              placeholder="e.g. 16"
              value={customW}
              onChange={(e) => setCustomW(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-h">Height</Label>
            <Input
              id="custom-h"
              type="number"
              min="1"
              placeholder="e.g. 9"
              value={customH}
              onChange={(e) => setCustomH(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="known-select">I know</Label>
          <Select
            value={settings.known}
            onValueChange={(v) => set({ known: v })}
          >
            <SelectTrigger id="known-select" className="min-h-11">
              <span>{settings.known === 'width' ? 'Width' : 'Height'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="width">Width</SelectItem>
              <SelectItem value="height">Height</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="known-value">Value</Label>
          <Input
            id="known-value"
            type="number"
            min="1"
            placeholder="e.g. 1920"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {result ? (
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">Result</p>
          <p className="mt-1 text-2xl font-semibold">
            {result.label}: <span className="font-mono">{result.value}</span>
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 min-h-11"
            onClick={handleCopy}
          >
            Copy
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Enter a positive number to see the missing dimension.
        </p>
      )}
    </div>
  )
}

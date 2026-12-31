'use client'

// Text Width Counter — measures the visual width of a string as it would render
// in a browser, plus its UTF-8 byte size. Uses the Canvas API and TextEncoder,
// both built into the browser, so everything stays on this device.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  font: 'Inter',
  size: 16,
}

const FONTS = ['Inter', 'Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Courier New', 'monospace']

export function TextWidthCounterTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('text-width-counter', DEFAULTS)

  const measure = useCallback(() => {
    if (!text) {
      return null
    }
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.font = `${settings.size}px ${settings.font}`
    const width = ctx.measureText(text).width
    const bytes = new TextEncoder().encode(text).length
    return { width, bytes, chars: text.length }
  }, [text, settings.font, settings.size])

  const [result, setResult] = useState<{ width: number; bytes: number; chars: number } | null>(null)

  useEffect(() => {
    setResult(measure())
  }, [measure])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Measurement happens in this tab with the Canvas API. Nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="text-input">Your text</Label>
        <Input
          id="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type a string…"
          className="min-h-11"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="font-select">Font family</Label>
          <Select value={settings.font} onValueChange={(v) => set({ font: v })}>
            <SelectTrigger id="font-select" className="min-h-11 w-full">
              <span>{settings.font}</span>
            </SelectTrigger>
            <SelectContent>
              {FONTS.map((f) => (
                <SelectItem key={f} value={f}>{f}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="size-input">Font size (px)</Label>
          <Input
            id="size-input"
            type="number"
            min={8}
            max={72}
            value={settings.size}
            onChange={(e) => set({ size: Number(e.target.value) || 16 })}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="rounded-lg border border-border bg-background p-4">
        <h3 className="text-sm font-medium text-muted-foreground">Live results</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Pixel width</p>
            <p className="text-lg font-semibold">{result ? `${Math.round(result.width * 100) / 100}px` : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Bytes (UTF-8)</p>
            <p className="text-lg font-semibold">{result ? result.bytes : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Characters</p>
            <p className="text-lg font-semibold">{result ? result.chars : '—'}</p>
          </div>
        </div>
        {result && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`${Math.round(result.width * 100) / 100}px`)}>
              Copy width
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(String(result.bytes))}>
              Copy bytes
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

'use client'

// Border Style Generator — compose dashed, dotted, and custom CSS borders
// with a live preview. Everything runs in the browser; no data leaves the device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Copy, RotateCcw } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  style: 'dashed',
  width: 4,
  color: '#3b82f6',
  dash: 8,
  gap: 6,
}

export function BorderGeneratorTool() {
  const [settings, set] = useToolSettings('border-generator', DEFAULTS)

  const borderValue = useMemo(() => {
    if (settings.style === 'custom') {
      return `${settings.width}px ${settings.color} ${settings.dash}px ${settings.gap}px`
    }
    return `${settings.width}px ${settings.style} ${settings.color}`
  }, [settings])

  const cssCode = useMemo(() => {
    return `border: ${borderValue};`
  }, [borderValue])

  const handleCopy = useCallback(() => {
    copyWithFeedback(cssCode)
  }, [cssCode])

  const handleReset = useCallback(() => {
    set(DEFAULTS)
    toast('Defaults restored.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All border settings stay in this tab and never leave your device." />

      {/* Preview */}
      <div className="rounded-lg border border-border bg-background p-6">
        <div
          data-testid="border-preview"
          className="mx-auto h-40 w-64 rounded-md bg-muted"
          style={{ border: borderValue }}
        />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Live preview — {borderValue}
        </p>
      </div>

      {/* Controls */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="border-style">Style</Label>
          <Select
            value={settings.style}
            onValueChange={(v) => set({ style: v })}
          >
            <SelectTrigger id="border-style" className="min-h-11 w-full">
              <span>{settings.style}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solid">Solid</SelectItem>
              <SelectItem value="dashed">Dashed</SelectItem>
              <SelectItem value="dotted">Dotted</SelectItem>
              <SelectItem value="double">Double</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="border-width">Width: {settings.width}px</Label>
          <Slider
            id="border-width"
            min={1}
            max={20}
            step={1}
            value={[settings.width]}
            onValueChange={([v]) => set({ width: v })}
            className="py-3"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="border-color">Color</Label>
          <Input
            id="border-color"
            type="color"
            value={settings.color}
            onChange={(e) => set({ color: e.target.value })}
            className="h-11 w-full"
          />
        </div>

        {settings.style === 'custom' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="border-dash">Dash: {settings.dash}px</Label>
              <Slider
                id="border-dash"
                min={1}
                max={40}
                step={1}
                value={[settings.dash]}
                onValueChange={([v]) => set({ dash: v })}
                className="py-3"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="border-gap">Gap: {settings.gap}px</Label>
              <Slider
                id="border-gap"
                min={1}
                max={40}
                step={1}
                value={[settings.gap]}
                onValueChange={([v]) => set({ gap: v })}
                className="py-3"
              />
            </div>
          </div>
        )}
      </div>

      {/* Output */}
      <div className="space-y-2">
        <Label>Generated CSS</Label>
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm">
            {cssCode}
          </code>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={handleCopy}
          >
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="min-h-11"
          onClick={handleReset}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>
    </div>
  )
}

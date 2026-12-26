'use client'

// Print DPI Calculator — computes the largest print size (in inches) an image
// can support at a given DPI. All math happens in the browser; no data leaves
// this device.

import { useCallback, useState } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PrintDpiTool() {
  const [settings, setSettings] = useToolSettings('print-dpi', { dpi: 300 })
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [dpi, setDpi] = useState(String(settings.dpi))
  const [result, setResult] = useState<string | null>(null)

  const calculate = useCallback(() => {
    const w = parseFloat(width)
    const h = parseFloat(height)
    const d = parseFloat(dpi)

    if (!w || !h || !d || w <= 0 || h <= 0 || d <= 0) {
      setResult(null)
      toast.error('Enter positive numbers for width, height, and DPI.')
      return
    }

    const inchesW = w / d
    const inchesH = h / d
    setResult(`${inchesW.toFixed(2)} × ${inchesH.toFixed(2)} in`)
  }, [width, height, dpi])

  const handleClear = useCallback(() => {
    setWidth('')
    setHeight('')
    setDpi(String(settings.dpi))
    setResult(null)
  }, [settings.dpi])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="print-width">Image width (px)</Label>
          <Input
            id="print-width"
            type="number"
            min="1"
            placeholder="e.g. 6000"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="print-height">Image height (px)</Label>
          <Input
            id="print-height"
            type="number"
            min="1"
            placeholder="e.g. 4000"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="print-dpi">Target DPI</Label>
          <Input
            id="print-dpi"
            type="number"
            min="1"
            placeholder="300"
            value={dpi}
            onChange={(e) => setDpi(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={calculate} className="min-h-11 flex-1 sm:flex-none">
          Calculate
        </Button>
        <TwoStepClear onClear={handleClear} className="min-h-11" />
      </div>

      {result && (
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">Maximum print size</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 break-all text-lg font-semibold">{result}</code>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result)}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            At {dpi} DPI, this prints at {result}.
          </p>
        </div>
      )}
    </div>
  )
}

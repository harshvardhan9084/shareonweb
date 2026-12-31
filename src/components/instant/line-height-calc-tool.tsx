'use client'

// Line Height Calculator — computes comfortable line heights from font size and
// line length using classic typographic ratios. Runs entirely in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  fontSize: 16,
  lineLength: 70,
}

const RATIOS = [
  { label: 'Tight', ratio: 1.4 },
  { label: 'Comfortable', ratio: 1.5 },
  { label: 'Airy', ratio: 1.6 },
  { label: 'Relaxed', ratio: 1.7 },
  { label: 'Generous', ratio: 1.8 },
]

export function LineHeightCalcTool() {
  const [settings, set] = useToolSettings('line-height-calc', DEFAULTS)
  const [fontSize, setFontSize] = useState(String(settings.fontSize))
  const [lineLength, setLineLength] = useState(String(settings.lineLength))
  const [result, setResult] = useState<{ label: string; ratio: number; px: number }[]>([])
  const [preview, setPreview] = useState('')

  const run = useCallback(() => {
    const size = parseFloat(fontSize)
    const length = parseFloat(lineLength)

    if (!fontSize.trim() || isNaN(size) || size <= 0) {
      toast.error('Enter a valid font size.')
      return
    }
    if (!lineLength.trim() || isNaN(length) || length <= 0) {
      toast.error('Enter a valid line length.')
      return
    }

    const values = RATIOS.map((r) => ({
      label: r.label,
      ratio: r.ratio,
      px: Math.round(size * r.ratio * 100) / 100,
    }))
    setResult(values)
    setPreview(`The quick brown fox jumps over the lazy dog. The quick brown fox jumps over the lazy dog. The quick brown fox jumps over the lazy dog.`)
    set({ fontSize: size, lineLength: length })
  }, [fontSize, lineLength, set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="font-size">Font size (px)</Label>
          <Input
            id="font-size"
            type="number"
            min="1"
            step="0.5"
            value={fontSize}
            onChange={(e) => setFontSize(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="line-length">Line length (characters)</Label>
          <Input
            id="line-length"
            type="number"
            min="1"
            step="1"
            value={lineLength}
            onChange={(e) => setLineLength(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate line heights
      </Button>

      {result.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <div className="grid gap-2">
              {result.map((r) => (
                <div
                  key={r.label}
                  className="flex items-center justify-between gap-2 rounded-md border px-3 py-2"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">{r.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.ratio}×
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="text-sm">{r.px}px</code>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => copyWithFeedback(String(r.px))}
                    >
                      Copy
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <Label htmlFor="preview" className="mb-2 block">
              Preview (comfortable line height)
            </Label>
            <p
              id="preview"
              className="text-muted-foreground"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: `${result[1]?.px ?? parseFloat(fontSize) * 1.5}px`,
                maxWidth: `${lineLength}ch`,
              }}
            >
              {preview}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
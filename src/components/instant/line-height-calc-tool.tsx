'use client'

// Line Height Calculator — computes comfortable line heights from font size
// and measure (line width) using a typographic rule of thumb.
// All math happens locally in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function LineHeightCalcTool() {
  const [fontSize, setFontSize] = useState('16')
  const [measure, setMeasure] = useState('520')
  const settings = useToolSettings('line-height-calc-settings-v1', {})

  const results = useMemo(() => {
    const size = parseFloat(fontSize)
    const m = parseFloat(measure)
    if (!isFinite(size) || size <= 0 || !isFinite(m) || m <= 0) return null

    if (size > 1000 || m > 100000) {
      toast.error('Values look too large. Use pixel sizes under 1000 and measure under 100000.')
      return null
    }

    // typographic rule: ideal line-height ≈ measure / (fontSize * 2.15)
    // clamp to a sensible range for readability
    const ideal = m / (size * 2.15)
    const compact = Math.min(2.0, Math.max(1.2, ideal * 0.9))
    const balanced = Math.min(2.2, Math.max(1.3, ideal))
    const relaxed = Math.min(2.5, Math.max(1.5, ideal * 1.1))

    return [
      { label: 'Compact', value: compact },
      { label: 'Balanced', value: balanced },
      { label: 'Relaxed', value: relaxed },
    ].map((r) => ({ ...r, value: Math.round(r.value * 100) / 100 }))
  }, [fontSize, measure])

  const handleCopy = useCallback((text: string) => {
    copyWithFeedback(text)
  }, [])

  const handleDownload = useCallback(() => {
    if (!results) {
      toast.error('Enter valid font size and measure first.')
      return
    }
    const lines = results.map((r) => `${r.label}: ${r.value}`)
    const content = `Line Height Results\nFont size: ${fontSize}px\nMeasure: ${measure}px\n\n${lines.join('\n')}`
    downloadBlob(content, safeFilename('line-height-results.txt'), 'text/plain')
    toast.success('Downloaded line height results.')
  }, [results, fontSize, measure])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          <Label htmlFor="measure">Measure — line width (px)</Label>
          <Input
            id="measure"
            type="number"
            min="1"
            step="10"
            value={measure}
            onChange={(e) => setMeasure(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {!results && (
        <p className="text-sm text-muted-foreground">
          Enter a positive font size and measure to see line-height suggestions.
        </p>
      )}

      {results && (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            {results.map((r) => (
              <div
                key={r.label}
                className="rounded-md border bg-background p-3"
              >
                <p className="text-sm font-medium">{r.label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {r.value}
                </p>
                <p className="text-xs text-muted-foreground">
                  line-height: {r.value} · {Math.round(r.value * fontSize * 100) / 100}px
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 min-h-11 w-full"
                  onClick={() => handleCopy(`${r.value}`)}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy
                </Button>
              </div>
            ))}
          </div>

          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={handleDownload}
          >
            <Download className="mr-2 h-4 w-4" />
            Download all
          </Button>
        </>
      )}
    </div>
  )
}

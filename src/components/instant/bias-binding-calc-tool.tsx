'use client'

// Bias Binding Calc — computes fabric needed for continuous bias binding strips
// and shows a cutting diagram. All math happens locally in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { bindingWidth: '2', totalLength: '100', fabricWidth: '44' }

export function BiasBindingCalcTool() {
  const [settings, set] = useToolSettings('bias-binding-calc', DEFAULTS)
  const [result, setResult] = useState<null | { fabricLength: number; stripsPerRow: number; rows: number; wastedArea: number; totalArea: number }>(null)

  const run = useCallback(() => {
    const w = parseFloat(settings.bindingWidth)
    const len = parseFloat(settings.totalLength)
    const fw = parseFloat(settings.fabricWidth)

    if (!isFinite(w) || w <= 0) {
      toast.error('Enter a binding width greater than zero.')
      return
    }
    if (!isFinite(len) || len < 0) {
      toast.error('Enter a total length of zero or more.')
      return
    }
    if (!isFinite(fw) || fw <= 0) {
      toast.error('Enter a fabric width greater than zero.')
      return
    }

    if (len === 0) {
      setResult({ fabricLength: 0, stripsPerRow: 0, rows: 0, wastedArea: 0, totalArea: 0 })
      return
    }

    // With 45° bias cuts, each strip uses width = bindingWidth / sin(45°)
    const stripUse = w / Math.sin(Math.PI / 4)
    const stripsPerRow = Math.max(Math.floor(fw / stripUse), 1)
    const stripsNeeded = Math.ceil(len / w)
    const rows = Math.ceil(stripsNeeded / stripsPerRow)
    const fabricLength = rows * stripUse
    const usedStripArea = stripsNeeded * w * stripUse
    const totalArea = fabricLength * fw
    const wastedArea = Math.max(totalArea - usedStripArea, 0)

    setResult({ fabricLength, stripsPerRow, rows, wastedArea, totalArea })
  }, [settings])

  const fmt = (n: number) => {
    if (!isFinite(n)) return '0'
    return n.toFixed(2).replace(/\.?0+$/, '')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab — your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="binding-width">Binding width</Label>
          <Input
            id="binding-width"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.bindingWidth}
            onChange={(e) => set({ bindingWidth: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="total-length">Total length needed</Label>
          <Input
            id="total-length"
            type="number"
            min="0"
            step="1"
            value={settings.totalLength}
            onChange={(e) => set({ totalLength: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fabric-width">Fabric width</Label>
          <Input
            id="fabric-width"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.fabricWidth}
            onChange={(e) => set({ fabricWidth: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>

      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary">{fmt(result.fabricLength)} units fabric length</Badge>
              <Badge variant="secondary">{result.stripsPerRow} strips per row</Badge>
              <Badge variant="secondary">{result.rows} rows</Badge>
              <Badge variant="secondary">{fmt(result.wastedArea)} units² wasted</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Total fabric area: {fmt(result.totalArea)} units²</p>
          </div>

          <div className="rounded-lg border p-4">
            <p className="text-sm font-medium mb-3">Cutting diagram (top view)</p>
            <div className="relative w-full overflow-hidden rounded-md border" style={{ height: 120 }}>
              {result.rows > 0 && result.stripsPerRow > 0 && (
                <div className="absolute inset-0 flex flex-col">
                  {Array.from({ length: Math.min(result.rows, 4) }).map((_, r) => (
                    <div key={r} className="flex flex-1 border-b last:border-b-0">
                      {Array.from({ length: result.stripsPerRow }).map((_, s) => (
                        <div
                          key={s}
                          className="flex-1 border-r last:border-r-0 bg-muted"
                          style={{ borderColor: 'hsl(var(--border))' }}
                          title={`Strip ${r * result.stripsPerRow + s + 1}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Each block is one strip. Cut on a 45° bias.</p>
          </div>

          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() =>
              copyWithFeedback(
                `Bias binding: ${fmt(result.fabricLength)} units fabric, ${result.stripsPerRow} strips/row, ${result.rows} rows, ${fmt(result.wastedArea)} units² wasted`
              )
            }
          >
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}

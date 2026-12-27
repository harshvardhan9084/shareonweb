'use client'

// Model Scale Comparer — compares two model kit scales (e.g., 1:24 vs 1:48)
// and shows the finished size difference with a visual silhouette and a
// recommended display case size. All math and drawing happen in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  scaleA: '24',
  scaleB: '48',
  unit: 'in',
  reference: '180',
}

const UNIT_LABELS: Record<string, string> = {
  in: 'inches',
  cm: 'centimeters',
}

export function ModelKitBoxScaleComparerTool() {
  const [settings, set] = useToolSettings('model-kit-box-scale-comparer', DEFAULTS)
  const [result, setResult] = useState<{ a: number; b: number; bigger: string } | null>(null)

  const run = useCallback(() => {
    const scaleA = Number(settings.scaleA)
    const scaleB = Number(settings.scaleB)
    const reference = Number(settings.reference)

    if (!Number.isFinite(scaleA) || !Number.isFinite(scaleB) || !Number.isFinite(reference) || scaleA <= 0 || scaleB <= 0 || reference <= 0) {
      toast.error('Enter positive numbers for both scales and the reference dimension.')
      setResult(null)
      return
    }

    const a = reference / scaleA
    const b = reference / scaleB
    const bigger = a >= b ? 'A' : 'B'
    setResult({ a, b, bigger })
  }, [settings])

  const silhouette = useMemo(() => {
    if (!result) return null
    const maxLen = Math.max(result.a, result.b)
    if (maxLen <= 0) return null
    const scale = 320 / maxLen
    const hA = Math.max(12, result.a * scale * 0.32)
    const hB = Math.max(12, result.b * scale * 0.32)
    return { wA: Math.max(16, result.a * scale), wB: Math.max(16, result.b * scale), hA, hB }
  }, [result])

  const caseSize = useMemo(() => {
    if (!result) return null
    const max = Math.max(result.a, result.b)
    const isCm = settings.unit === 'cm'
    const margin = isCm ? 4 : 1.5
    const size = max + margin
    return `${size.toFixed(isCm ? 1 : 2)} ${settings.unit}`
  }, [result, settings.unit])

  const outputText = useMemo(() => {
    if (!result) return ''
    const unit = UNIT_LABELS[settings.unit] || 'inches'
    return `Scale A (1:${settings.scaleA}) model length: ${result.a.toFixed(2)} ${unit}\nScale B (1:${settings.scaleB}) model length: ${result.b.toFixed(2)} ${unit}\nThe ${result.bigger} model is larger by ${Math.abs(result.a - result.b).toFixed(2)} ${unit}.`
  }, [result, settings])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations and drawing happen locally in this tab — nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="scaleA">Scale A (1:)</Label>
          <Input id="scaleA" type="number" min="1" step="1" value={settings.scaleA} onChange={(e) => set({ scaleA: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="scaleB">Scale B (1:)</Label>
          <Input id="scaleB" type="number" min="1" step="1" value={settings.scaleB} onChange={(e) => set({ scaleB: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="reference">Reference dimension</Label>
          <Input id="reference" type="number" min="0.1" step="0.1" value={settings.reference} onChange={(e) => set({ reference: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit">Unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit" className="min-h-11 w-full">
              <SelectValue placeholder="Pick a unit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="in">Inches</SelectItem>
              <SelectItem value="cm">Centimeters</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Compare scales</Button>
        {result && (
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(outputText)}>Copy result</Button>
        )}
      </div>

      {result && silhouette && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1 text-center">
                <p className="text-sm font-medium">Scale 1:{settings.scaleA}</p>
                <p className="text-2xl font-bold">{result.a.toFixed(2)} {UNIT_LABELS[settings.unit]}</p>
              </div>
              <div className="space-y-1 text-center">
                <p className="text-sm font-medium">Scale 1:{settings.scaleB}</p>
                <p className="text-2xl font-bold">{result.b.toFixed(2)} {UNIT_LABELS[settings.unit]}</p>
              </div>
            </div>

            <div className="flex items-end justify-center gap-6 rounded-md border bg-background p-4">
              <div className="flex flex-col items-center gap-1">
                <div className="rounded-t-md bg-primary" style={{ width: silhouette.wA, height: silhouette.hA }} />
                <span className="text-xs text-muted-foreground">1:{settings.scaleA}</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="rounded-t-md bg-secondary" style={{ width: silhouette.wB, height: silhouette.hB }} />
                <span className="text-xs text-muted-foreground">1:{settings.scaleB}</span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md bg-muted px-4 py-3">
              <span className="text-sm text-muted-foreground">Recommended display case</span>
              <span className="text-sm font-semibold">{caseSize}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

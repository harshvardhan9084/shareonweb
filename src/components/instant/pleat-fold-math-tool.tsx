'use client'

// Pleat Fold Math — computes fabric width for knife, box, or inverted pleats
// from waist, count, and depth. All math is plain browser-side calculation.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { pleatType: 'knife' }

interface PleatResult {
  fabricWidth: number
  fullPleats: number
  remainder: number
  spacing: number
}

export function PleatFoldMathTool() {
  const [settings, set] = useToolSettings('pleat-fold-math', DEFAULTS)
  const [waist, setWaist] = useState('')
  const [count, setCount] = useState('')
  const [depth, setDepth] = useState('')
  const [spacing, setSpacing] = useState('')
  const [mode, setMode] = useState('depth')

  const calculate = useCallback((): PleatResult | null => {
    const w = parseFloat(waist)
    const c = parseInt(count, 10)
    const d = parseFloat(depth)
    const s = parseFloat(spacing)

    if (!w || w <= 0 || !isFinite(w)) {
      toast.error('Enter a positive waist measurement.')
      return null
    }
    if (!c || c <= 0 || !isFinite(c)) {
      toast.error('Enter a positive number of pleats.')
      return null
    }
    if (mode === 'depth' && (!d || d <= 0 || !isFinite(d))) {
      toast.error('Enter a positive pleat depth.')
      return null
    }
    if (mode === 'spacing' && (!s || s <= 0 || !isFinite(s))) {
      toast.error('Enter a positive pleat spacing.')
      return null
    }

    const fullPleats = Math.floor(c / 2) * 2
    const remainder = c - fullPleats
    const factor = settings.pleatType === 'knife' ? 2 : 3
    const pleatDepth = mode === 'depth' ? d : (w - s * fullPleats) / fullPleats / factor
    const fabricWidth = w + fullPleats * pleatDepth * factor

    return { fabricWidth, fullPleats, remainder, spacing: mode === 'depth' ? w / fullPleats : s }
  }, [waist, count, depth, spacing, mode, settings.pleatType])

  const result = useMemo(() => calculate(), [calculate])

  const diagram = useMemo(() => {
    if (!result) return null
    const { pleatType } = settings
    const folds: React.ReactElement[] = []
    for (let i = 0; i < Math.min(result.fullPleats, 6); i++) {
      folds.push(
        <div key={i} className="flex items-center justify-center gap-0.5">
          <div className="h-0 w-0 border-y-8 border-l-0 border-r-8 border-y-transparent border-r-foreground" />
          <div className="h-0 w-0 border-y-8 border-l-8 border-r-0 border-y-transparent border-l-foreground" />
        </div>
      )
    }
    return (
      <div className="flex items-center justify-center gap-1 rounded-md border border-border bg-background p-3">
        {folds}
        <span className="text-xs text-muted-foreground">{pleatType}</span>
      </div>
    )
  }, [result, settings])

  const alternateSpacings = useMemo(() => {
    if (!result) return []
    const base = result.spacing
    return [base * 0.9, base, base * 1.1].map((v) => v.toFixed(1))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All measurements are processed in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="waist">Waist measurement (in)</Label>
        <Input
          id="waist"
          type="number"
          min="0"
          step="0.1"
          value={waist}
          onChange={(e) => setWaist(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 30"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="count">Number of pleats</Label>
        <Input
          id="count"
          type="number"
          min="1"
          step="1"
          value={count}
          onChange={(e) => setCount(e.target.value)}
          className="min-h-11"
          placeholder="e.g. 12"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="pleat-type">Pleat type</Label>
        <Select
          value={settings.pleatType}
          onValueChange={(v) => set({ pleatType: v })}
        >
          <SelectTrigger id="pleat-type" className="min-h-11 w-full">
            <span>{settings.pleatType}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="knife">Knife</SelectItem>
            <SelectItem value="box">Box</SelectItem>
            <SelectItem value="inverted">Inverted</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Input mode</Label>
        <div className="flex gap-2">
          <Button
            variant={mode === 'depth' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => setMode('depth')}
          >
            Depth
          </Button>
          <Button
            variant={mode === 'spacing' ? 'default' : 'outline'}
            className="min-h-11 flex-1"
            onClick={() => setMode('spacing')}
          >
            Spacing
          </Button>
        </div>
      </div>

      {mode === 'depth' ? (
        <div className="space-y-2">
          <Label htmlFor="depth">Pleat depth (in)</Label>
          <Input
            id="depth"
            type="number"
            min="0"
            step="0.1"
            value={depth}
            onChange={(e) => setDepth(e.target.value)}
            className="min-h-11"
            placeholder="e.g. 2"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="spacing">Pleat spacing (in)</Label>
          <Input
            id="spacing"
            type="number"
            min="0"
            step="0.1"
            value={spacing}
            onChange={(e) => setSpacing(e.target.value)}
            className="min-h-11"
            placeholder="e.g. 1.5"
          />
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-md border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm text-muted-foreground">Required fabric width</p>
              <p className="text-2xl font-bold">{result.fabricWidth.toFixed(2)} in</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result.fabricWidth.toFixed(2) + ' in')}
            >
              Copy
            </Button>
          </div>

          {result.remainder > 0 && (
            <p className="text-sm text-muted-foreground">
              Odd count: used {result.fullPleats} full pleats, {result.remainder} pleat dropped.
            </p>
          )}

          {diagram}

          <div>
            <p className="text-sm text-muted-foreground">Alternate spacing suggestions (in)</p>
            <div className="flex gap-2 mt-1">
              {alternateSpacings.map((s, i) => (
                <span
                  key={i}
                  className="rounded-md border border-border bg-muted px-2 py-1 text-xs"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

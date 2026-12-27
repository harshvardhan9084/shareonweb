'use client'

// Drive Belt Length Calc — computes belt length for two-pulley drives,
// optionally with a third idler pulley. All math runs in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  unit: 'in',
  idler: false,
}

function parseNum(v: string): number | null {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

function beltLength(r1: number, r2: number, d: number): number {
  return Math.PI * (r1 + r2) + 2 * d + (r1 - r2) ** 2 / d
}

function suggestedPart(len: number, unit: string): string {
  const inches = unit === 'in' ? len : len / 25.4
  const rounded = Math.round(inches)
  return `${rounded}″ ${unit === 'in' ? 'V-belt' : 'metric belt'} (approx.)`
}

export function DriveBeltLengthCalcTool() {
  const [settings, set] = useToolSettings('drive-belt-length-calc', DEFAULTS)
  const [r1, setR1] = useState('2')
  const [r2, setR2] = useState('2')
  const [d, setD] = useState('8')
  const [idlerR, setIdlerR] = useState('1')
  const [idlerD, setIdlerD] = useState('4')

  const result = useMemo(() => {
    const a = parseNum(r1)
    const b = parseNum(r2)
    const c = parseNum(d)
    if (!a || !b || !c) return null
    let len = beltLength(a, b, c)
    if (settings.idler) {
      const ir = parseNum(idlerR)
      const id = parseNum(idlerD)
      if (!ir || !id) return null
      len += beltLength(ir, ir, id) - 2 * ir
    }
    return len
  }, [r1, r2, d, idlerR, idlerD, settings.idler])

  const copy = useCallback(() => {
    if (!result) {
      toast.error('Enter valid positive numbers for all fields.')
      return
    }
    const unit = settings.unit
    const lenStr = result.toFixed(2)
    const part = suggestedPart(result, unit)
    copyWithFeedback(`Belt length: ${lenStr} ${unit}\nSuggested part: ${part}`)
  }, [result, settings.unit])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="unit">Unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit" className="min-h-11">
              <span>{settings.unit === 'in' ? 'Inches' : 'Millimeters'}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="idler-toggle">Add idler pulley</Label>
          <div className="flex items-center gap-2 pt-2">
            <Switch
              id="idler-toggle"
              checked={settings.idler}
              onCheckedChange={(v) => set({ idler: v })}
            />
            <span className="text-sm text-muted-foreground">Serpentine layout</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="r1">Pulley 1 radius</Label>
          <Input id="r1" type="number" min="0.1" step="0.1" value={r1} onChange={(e) => setR1(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r2">Pulley 2 radius</Label>
          <Input id="r2" type="number" min="0.1" step="0.1" value={r2} onChange={(e) => setR2(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="d">Center-to-center distance</Label>
          <Input id="d" type="number" min="0.1" step="0.1" value={d} onChange={(e) => setD(e.target.value)} className="min-h-11" />
        </div>
      </div>

      {settings.idler && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="idler-r">Idler radius</Label>
            <Input id="idler-r" type="number" min="0.1" step="0.1" value={idlerR} onChange={(e) => setIdlerR(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="idler-d">Idler offset from centerline</Label>
            <Input id="idler-d" type="number" min="0.1" step="0.1" value={idlerD} onChange={(e) => setIdlerD(e.target.value)} className="min-h-11" />
          </div>
        </div>
      )}

      <div className="rounded-lg border bg-background p-4">
        <div className="text-sm text-muted-foreground">Belt outer length</div>
        <div className="mt-1 text-2xl font-semibold">
          {result ? `${result.toFixed(2)} ${settings.unit}` : '—'}
        </div>
        {result && (
          <div className="mt-1 text-sm text-muted-foreground">
            {suggestedPart(result, settings.unit)}
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <Button onClick={copy} className="min-h-11 flex-1 sm:flex-none">
          Copy result
        </Button>
      </div>
    </div>
  )
}

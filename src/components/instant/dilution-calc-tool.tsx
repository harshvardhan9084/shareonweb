'use client'

// Dilution Calculator — solves C1V1=C2V2 for any missing variable, entirely on-device.
// All arithmetic happens in the browser; no data ever leaves this tab.

import { useCallback, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type SolveFor = 'v2' | 'v1' | 'c2' | 'c1'

function parseNum(s: string): number | null {
  const trimmed = s.trim()
  if (trimmed === '') return null
  const n = Number(trimmed)
  if (!Number.isFinite(n)) return null
  return n
}

export function DilutionCalcTool() {
  const [c1, setC1] = useState('')
  const [v1, setV1] = useState('')
  const [c2, setC2] = useState('')
  const [v2, setV2] = useState('')
  const [solveFor, setSolveFor] = useState<SolveFor>('v2')
  const [settings, setSettings] = useToolSettings('dilution', { decimals: 4 })

  const compute = useCallback((): { value: number; steps: string[] } | null => {
    const c1n = parseNum(c1)
    const v1n = parseNum(v1)
    const c2n = parseNum(c2)
    const v2n = parseNum(v2)

    const nums: Record<SolveFor, number | null> = {
      c1: c1n,
      v1: v1n,
      c2: c2n,
      v2: v2n,
    }

    const needed: SolveFor[] = ['c1', 'v1', 'c2', 'v2']
    const missing = needed.filter((k) => nums[k] === null)

    if (missing.length !== 1) {
      return null
    }

    const target = missing[0]
    const others = needed.filter((k) => k !== target)
    const [a, b, d] = others.map((k) => nums[k] as number)

    if (a < 0 || b < 0 || d < 0) {
      return null
    }
    if (d === 0) {
      return null
    }

    let value: number
    let formula: string
    let label: string

    if (target === 'c1') {
      value = (c2n! * v2n!) / v1n!
      formula = 'C1 = (C2 × V2) ÷ V1'
      label = 'initial concentration'
    } else if (target === 'v1') {
      value = (c2n! * v2n!) / c1n!
      formula = 'V1 = (C2 × V2) ÷ C1'
      label = 'initial volume'
    } else if (target === 'c2') {
      value = (c1n! * v1n!) / v2n!
      formula = 'C2 = (C1 × V1) ÷ V2'
      label = 'final concentration'
    } else {
      value = (c1n! * v1n!) / c2n!
      formula = 'V2 = (C1 × V1) ÷ C2'
      label = 'final volume'
    }

    if (!Number.isFinite(value) || value < 0) {
      return null
    }

    const fmt = (n: number) => n.toFixed(settings.decimals)

    const steps = [
      `Formula: C1 × V1 = C2 × V2`,
      `Solve for ${label} (${target.toUpperCase()}):`,
      formula,
      `Plug in: ${fmt(a)} × ${fmt(b)} = ${fmt(d)} × ${target.toUpperCase()}`,
      `${target.toUpperCase()} = (${fmt(a)} × ${fmt(b)}) ÷ ${fmt(d)}`,
      `${target.toUpperCase()} = ${fmt(a * b)} ÷ ${fmt(d)}`,
      `${target.toUpperCase()} = ${fmt(value)}`,
    ]

    return { value, steps }
  }, [c1, v1, c2, v2, settings.decimals])

  const result = compute()

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Fill in exactly three values with valid numbers to get a result.')
      return
    }
    const text = `Dilution Calculation\n\n${result.steps.join('\n')}\n\nAnswer: ${result.value.toFixed(settings.decimals)}\n`
    downloadBlob(text, safeFilename('dilution-calculation.txt'), 'text/plain')
  }, [result, settings.decimals])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Fill in exactly three values with valid numbers to get a result.')
      return
    }
    copyWithFeedback(result.steps.join('\n'))
  }, [result])

  const clearAll = useCallback(() => {
    setC1('')
    setV1('')
    setC2('')
    setV2('')
    setSolveFor('v2')
    toast.success('Cleared all fields.')
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="c1">Initial Concentration (C1)</Label>
          <Input
            id="c1"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 5"
            value={c1}
            onChange={(e) => setC1(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="v1">Initial Volume (V1)</Label>
          <Input
            id="v1"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 10"
            value={v1}
            onChange={(e) => setV1(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="c2">Final Concentration (C2)</Label>
          <Input
            id="c2"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 1"
            value={c2}
            onChange={(e) => setC2(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="v2">Final Volume (V2)</Label>
          <Input
            id="v2"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 50"
            value={v2}
            onChange={(e) => setV2(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="solve-for">Solve for</Label>
        <Select value={solveFor} onValueChange={(v) => setSolveFor(v as SolveFor)}>
          <SelectTrigger id="solve-for" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose what to solve for" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="v2">Final Volume (V2)</SelectItem>
            <SelectItem value="v1">Initial Volume (V1)</SelectItem>
            <SelectItem value="c2">Final Concentration (C2)</SelectItem>
            <SelectItem value="c1">Initial Concentration (C1)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-3">
        <TwoStepClear onConfirm={clearAll} label="Clear all" />
      </div>

      {result ? (
        <div className="space-y-4 rounded-lg border bg-background p-4">
          <div className="space-y-2">
            <Label>Step-by-step solution</Label>
            <div className="rounded-md border bg-muted/50 p-3 font-mono text-sm leading-relaxed">
              {result.steps.map((step, i) => (
                <div key={i}>{step}</div>
              ))}
              <div className="mt-2 border-t pt-2 font-semibold">
                Answer: {result.value.toFixed(settings.decimals)}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Fill in exactly three values above to see the step-by-step calculation.
        </p>
      )}
    </div>
  )
}

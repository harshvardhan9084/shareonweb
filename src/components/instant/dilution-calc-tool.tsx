'use client'

// Dilution Calculator — solves C1V1=C2V2 for any missing value with
// step-by-step algebra. Runs 100% in the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const FIELDS = [
  { key: 'c1', label: 'C1 (stock concentration)', placeholder: 'e.g. 5' },
  { key: 'v1', label: 'V1 (stock volume)', placeholder: 'e.g. 10' },
  { key: 'c2', label: 'C2 (final concentration)', placeholder: 'e.g. 2' },
  { key: 'v2', label: 'V2 (final volume)', placeholder: 'e.g. 25' },
] as const

type FieldKey = (typeof FIELDS)[number]['key']
type Values = Record<FieldKey, string>

const EMPTY: Values = { c1: '', v1: '', c2: '', v2: '' }

export function DilutionCalcTool() {
  const [values, setValues] = useState<Values>(EMPTY)
  const [result, setResult] = useState<string>('')
  const [steps, setSteps] = useState<string[]>([])
  const [settings, set] = useToolSettings('dilution-calc', DEFAULTS)

  const filledCount = useMemo(() => FIELDS.filter(f => values[f.key].trim() !== '').length, [values])

  const setValue = useCallback((key: FieldKey, val: string) => {
    setValues(prev => ({ ...prev, [key]: val }))
  }, [])

  const clear = useCallback(() => {
    setValues(EMPTY)
    setResult('')
    setSteps([])
  }, [])

  const calculate = useCallback(() => {
    const nums = {} as Record<FieldKey, number>
    let blank: FieldKey | null = null

    for (const f of FIELDS) {
      const raw = values[f.key].trim()
      if (raw === '') {
        if (blank === null) blank = f.key
        else {
          toast.error('Leave exactly one field blank.')
          return
        }
      } else {
        const n = Number(raw)
        if (!Number.isFinite(n) || n < 0) {
          toast.error(`${f.label} must be a positive number.`)
          return
        }
        nums[f.key] = n
      }
    }

    if (blank === null) {
      toast.error('Leave one field blank to solve for it.')
      return
    }

    const known = FIELDS.filter(f => f.key !== blank)
    const a = nums[known[0].key]
    const b = nums[known[1].key]
    const c = nums[known[2].key]

    if (c === 0) {
      toast.error('The denominator cannot be zero.')
      return
    }

    const answer = (a * b) / c

    const blankLabel = blank === 'c1' ? 'C1' : blank === 'v1' ? 'V1' : blank === 'c2' ? 'C2' : 'V2'

    const newSteps = [
      `C1 × V1 = C2 × V2`,
      `${a} × ${b} = ${c} × ${blankLabel}`,
      `${a * b} = ${c} × ${blankLabel}`,
      `${blankLabel} = ${a * b} ÷ ${c}`,
      `${blankLabel} = ${answer}`,
    ]

    setSteps(newSteps)
    setResult(String(answer))
  }, [values])

  const download = useCallback(() => {
    if (!result) return
    const text = [
      'Dilution Calculator — C1V1=C2V2',
      '',
      `C1 = ${values.c1 || '?'}`,
      `V1 = ${values.v1 || '?'}`,
      `C2 = ${values.c2 || '?'}`,
      `V2 = ${values.v2 || '?'}`,
      '',
      'Steps:',
      ...steps,
    ].join('\n')
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'dilution-calc.txt')
  }, [result, values, steps])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your numbers are calculated right in this tab and never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(f => (
          <div key={f.key} className="space-y-2">
            <Label htmlFor={`dilution-${f.key}`}>{f.label}</Label>
            <Input
              id={`dilution-${f.key}`}
              type="number"
              min="0"
              step="any"
              value={values[f.key]}
              onChange={e => setValue(f.key, e.target.value)}
              placeholder={f.placeholder}
              className="min-h-11"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={calculate} className="min-h-11 flex-1 sm:flex-none">
          Calculate
        </Button>
        <TwoStepClear question="Clear all values?" onErase={clear} />
      </div>

      {filledCount > 0 && filledCount < 4 && (
        <p className="text-sm text-muted-foreground">
          Leave one field blank — I'll solve for it.
        </p>
      )}

      {result && steps.length > 0 && (
        <div className="space-y-3 rounded-md border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium">Result:</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                Download
              </Button>
            </div>
          </div>
          <p className="text-2xl font-bold">{result}</p>
          <div className="space-y-1 border-t border-border pt-3">
            {steps.map((step, i) => (
              <p key={i} className="font-mono text-sm">{step}</p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
'use client'

// ISBN Validator — validates ISBN-10/13 by showing checksum steps.
// All arithmetic happens in this tab; nothing is transmitted.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Step = { label: string; detail: string }

export function IsbnCheckTool() {
  const [value, setValue] = useState('')
  const [settings, setSettings] = useToolSettings('isbn-check', { autoRun: true })

  const result = useMemo(() => {
    const raw = value.replace(/[^\dXx]/g, '')
    if (!raw) return null
    if (raw.length === 10) return validateIsbn10(raw)
    if (raw.length === 13) return validateIsbn13(raw)
    return { valid: false, steps: [], summary: 'ISBN must be 10 or 13 digits (after removing dashes).' }
  }, [value])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Enter an ISBN first.')
      return
    }
    if (result && !result.valid) toast.error(result.summary)
    else if (result) toast.success('Valid ISBN!')
  }, [value, result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="isbn-input">ISBN-10 or ISBN-13</Label>
        <Input
          id="isbn-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 0-306-40615-2 or 978-0-306-40615-7"
          className="min-h-11 font-mono"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Validate
      </Button>

      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {result.valid ? (
              <Badge className="bg-emerald-500 text-white"><Check className="h-3.5 w-3.5" /> Valid</Badge>
            ) : (
              <Badge variant="destructive"><X className="h-3.5 w-3.5" /> Invalid</Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(result.summary)}
            >
              <Copy className="h-4 w-4" /> Copy
            </Button>
          </div>

          {result.steps.length > 0 && (
            <div className="rounded-md border bg-background p-3 text-sm">
              <div className="font-medium mb-2">Checksum steps</div>
              <div className="space-y-1.5">
                {result.steps.map((s, i) => (
                  <div key={i} className="flex justify-between gap-4">
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="font-mono">{s.detail}</span>
                  </div>
                ))}
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between gap-4 font-medium">
                <span>Result</span>
                <span className="font-mono">{result.summary}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function validateIsbn10(raw: string): { valid: boolean; steps: Step[]; summary: string } {
  const digits = raw.split('').map((c, i) => (c === 'X' || c === 'x' ? 10 : Number(c)))
  const steps: Step[] = []
  let total = 0
  for (let i = 0; i < 10; i++) {
    total += digits[i] * (10 - i)
    steps.push({ label: `${digits[i]} × ${10 - i}`, detail: `running ${total}` })
  }
  const valid = total % 11 === 0
  return {
    valid,
    steps,
    summary: valid
      ? `Valid ISBN-10 (checksum ${total % 11} ≡ 0 mod 11)`
      : `Invalid: sum ${total} is not divisible by 11 (remainder ${total % 11}).`,
  }
}

function validateIsbn13(raw: string): { valid: boolean; steps: Step[]; summary: string } {
  const digits = raw.split('').map(Number)
  const steps: Step[] = []
  let total = 0
  for (let i = 0; i < 13; i++) {
    const weight = i % 2 === 0 ? 1 : 3
    total += digits[i] * weight
    steps.push({ label: `${digits[i]} × ${weight}`, detail: `running ${total}` })
  }
  const valid = total % 10 === 0
  return {
    valid,
    steps,
    summary: valid
      ? `Valid ISBN-13 (checksum ${total % 10} ≡ 0 mod 10)`
      : `Invalid: sum ${total} is not divisible by 10 (remainder ${total % 10}).`,
  }
}

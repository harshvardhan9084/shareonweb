'use client'

// Age Calculator — computes exact age in years, months, days and next birthday
// countdown. All date math happens locally with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download } from 'lucide-react'

const DEFAULTS = { birthDate: '' }

function pad(n: number) { return n.toString().padStart(2, '0') }

function calcAge(birth: Date, now: Date) {
  let years = now.getFullYear() - birth.getFullYear()
  let months = now.getMonth() - birth.getMonth()
  let days = now.getDate() - birth.getDate()

  if (days < 0) {
    months--
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0)
    days += prevMonth.getDate()
  }
  if (months < 0) {
    years--
    months += 12
  }

  const nextBirthday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate())
  if (nextBirthday < now) nextBirthday.setFullYear(nextBirthday.getFullYear() + 1)
  const daysUntil = Math.ceil((nextBirthday.getTime() - now.getTime()) / 86400000)

  return { years, months, days, daysUntil }
}

export function AgeCalcTool() {
  const [result, setResult] = useState<string | null>(null)
  const [settings, set] = useToolSettings('age-calc', DEFAULTS)

  const birthDate = settings.birthDate

  const computed = useMemo(() => {
    if (!birthDate) return null
    const birth = new Date(birthDate + 'T00:00:00')
    if (isNaN(birth.getTime())) return null
    if (birth > new Date()) {
      toast.error('Birth date can\'t be in the future.')
      return null
    }
    return calcAge(birth, new Date())
  }, [birthDate])

  const run = useCallback(() => {
    if (!computed) {
      if (!birthDate) toast.error('Pick your birth date first.')
      return
    }
    const { years, months, days, daysUntil } = computed
    const text = `You are ${years} years, ${months} months, and ${days} days old.\nYour next birthday is in ${daysUntil} days.`
    setResult(text)
  }, [computed, birthDate])

  const copyResult = useCallback(() => {
    if (result) copyWithFeedback(result)
  }, [result])

  const downloadResult = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'age-calculator-result.txt')
  }, [result])

  const clear = useCallback(() => {
    set({ birthDate: '' })
    setResult(null)
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your birth date is processed only in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="birth-date">Birth date</Label>
        <Input
          id="birth-date"
          type="date"
          value={birthDate}
          onChange={(e) => set({ birthDate: e.target.value })}
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate age</Button>
      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4 text-sm leading-relaxed whitespace-pre-line">
            {result}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>Copy</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadResult}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
      <TwoStepClear
        question="Clear the form?"
        onErase={clear}
        confirmLabel="Clear"
        keepLabel="Keep"
      />
    </div>
  )
}

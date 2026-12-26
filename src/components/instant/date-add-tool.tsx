'use client'

// Date Add — Add or subtract days, months, and years from any date.
// All calculation happens locally in the browser using native Date methods,
// so no data ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { CalendarPlus, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function DateAddTool() {
  const [startDate, setStartDate] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  })
  const [days, setDays] = useState('')
  const [months, setMonths] = useState('')
  const [years, setYears] = useState('')
  const settings = useToolSettings('sow-date-add-settings-v1', { format: 'iso' })

  const result = useMemo(() => {
    if (!startDate) return null
    const parts = startDate.split('-').map(Number)
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null
    const date = new Date(parts[0], parts[1] - 1, parts[2])
    const y = Number(years) || 0
    const m = Number(months) || 0
    const d = Number(days) || 0
    if (y === 0 && m === 0 && d === 0) return null

    date.setFullYear(date.getFullYear() + y)
    date.setMonth(date.getMonth() + m)
    date.setDate(date.getDate() + d)

    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    const friendly = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    return settings.format === 'iso' ? iso : friendly
  }, [startDate, days, months, years, settings.format])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const filename = safeFilename(`date-add-${startDate}-${days || 0}d-${months || 0}m-${years || 0}y.txt`)
    downloadBlob(new Blob([result], { type: 'text/plain' }), filename)
  }, [result, startDate, days, months, years])

  const handleClear = useCallback(() => {
    setDays('')
    setMonths('')
    setYears('')
    toast.success('Cleared all amounts.')
  }, [])

  const handleInput = useCallback((setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    if (value === '' || /^-?\d*$/.test(value)) {
      setter(value)
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="start-date">Start Date</Label>
        <Input
          id="start-date"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="days">Days</Label>
          <Input id="days" type="text" inputMode="numeric" placeholder="0" value={days} onChange={handleInput(setDays)} className="min-h-11" aria-describedby="days-help" />
          <p id="days-help" className="text-xs text-muted-foreground">Use negative to subtract</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="months">Months</Label>
          <Input id="months" type="text" inputMode="numeric" placeholder="0" value={months} onChange={handleInput(setMonths)} className="min-h-11" aria-describedby="months-help" />
          <p id="months-help" className="text-xs text-muted-foreground">Use negative to subtract</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="years">Years</Label>
          <Input id="years" type="text" inputMode="numeric" placeholder="0" value={years} onChange={handleInput(setYears)} className="min-h-11" aria-describedby="years-help" />
          <p id="years-help" className="text-xs text-muted-foreground">Use negative to subtract</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleClear} variant="outline" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
      {result ? (
        <div className="rounded-lg border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">Result</p>
          <p className="mt-1 text-xl font-semibold">{result}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          <CalendarPlus className="h-4 w-4" />
          Enter a start date and at least one amount to see the result.
        </div>
      )}
    </div>
  )
}

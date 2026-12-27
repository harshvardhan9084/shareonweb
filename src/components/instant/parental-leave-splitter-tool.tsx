'use client'

// Parental Leave Splitter — divides total leave weeks between partners and an
// optional third caretaker, color-codes each week, and shows pay impact when
// wages are provided. All computation happens in this browser tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  totalWeeks: 12,
  partner1Benefit: 6,
  partner2Benefit: 6,
  unpaidWeeks: 0,
  thirdCaretaker: false,
  partner1Wage: 0,
  partner2Wage: 0,
  thirdWage: 0
}

export function ParentalLeaveSplitterTool() {
  const [settings, set] = useToolSettings('parental-leave-splitter', DEFAULTS)
  const [schedule, setSchedule] = useState<Array<{ week: number, person: string, paid: boolean }>>([])
  const [payImpact, setPayImpact] = useState('')

  const run = useCallback(() => {
    const total = Number(settings.totalWeeks)
    const b1 = Number(settings.partner1Benefit)
    const b2 = Number(settings.partner2Benefit)
    const unpaid = Number(settings.unpaidWeeks)

    if (!total || total <= 0 || !Number.isFinite(total)) {
      toast.error('Enter a positive number of total leave weeks.')
      return
    }
    if (b1 < 0 || b2 < 0 || unpaid < 0 || !Number.isFinite(b1) || !Number.isFinite(b2) || !Number.isFinite(unpaid)) {
      toast.error('Benefits and unpaid weeks cannot be negative.')
      return
    }

    const assigned: Array<{ week: number, person: string, paid: boolean }> = []
    let used1 = 0, used2 = 0, usedUnpaid = 0

    for (let w = 1; w <= total; w++) {
      if (used1 < b1) {
        used1++
        assigned.push({ week: w, person: 'Partner 1', paid: true })
      } else if (used2 < b2) {
        used2++
        assigned.push({ week: w, person: 'Partner 2', paid: true })
      } else if (usedUnpaid < unpaid) {
        usedUnpaid++
        assigned.push({ week: w, person: 'Unpaid', paid: false })
      } else {
        assigned.push({ week: w, person: 'Uncovered', paid: false })
      }
    }

    setSchedule(assigned)

    const w1 = Number(settings.partner1Wage)
    const w2 = Number(settings.partner2Wage)
    const w3 = Number(settings.thirdWage)

    if ((w1 > 0 || w2 > 0 || w3 > 0) && Number.isFinite(w1) && Number.isFinite(w2) && Number.isFinite(w3)) {
      const paid1 = assigned.filter(a => a.person === 'Partner 1').length
      const paid2 = assigned.filter(a => a.person === 'Partner 2').length
      const paid3 = assigned.filter(a => a.person === 'Third caretaker').length
      const totalPay = paid1 * w1 + paid2 * w2 + paid3 * w3
      setPayImpact('Total paid leave value: $' + totalPay.toLocaleString() + ' (Partner 1: $' + (paid1 * w1).toLocaleString() + ', Partner 2: $' + (paid2 * w2).toLocaleString() + ', Third: $' + (paid3 * w3).toLocaleString() + ')')
    } else {
      setPayImpact('')
    }
  }, [settings])

  const download = useCallback(() => {
    if (schedule.length === 0) return
    const lines = schedule.map(s => 'Week ' + s.week + ': ' + s.person + ' (' + (s.paid ? 'Paid' : 'Unpaid') + ')')
    const text = lines.join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'parental-leave-schedule.txt')
  }, [schedule])

  const copySchedule = useCallback(() => {
    if (schedule.length === 0) return
    const text = schedule.map(s => 'Week ' + s.week + ': ' + s.person + ' (' + (s.paid ? 'Paid' : 'Unpaid') + ')').join('\n')
    copyWithFeedback(text)
  }, [schedule])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All leave and wage calculations happen in this tab — nothing is sent anywhere." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="totalWeeks">Total leave weeks</Label>
          <Input id="totalWeeks" type="number" min="1" value={settings.totalWeeks} onChange={(e) => set({ totalWeeks: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="partner1Benefit">Partner 1 benefit (weeks)</Label>
          <Input id="partner1Benefit" type="number" min="0" value={settings.partner1Benefit} onChange={(e) => set({ partner1Benefit: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="partner2Benefit">Partner 2 benefit (weeks)</Label>
          <Input id="partner2Benefit" type="number" min="0" value={settings.partner2Benefit} onChange={(e) => set({ partner2Benefit: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unpaidWeeks">Unpaid leave allotment (weeks)</Label>
          <Input id="unpaidWeeks" type="number" min="0" value={settings.unpaidWeeks} onChange={(e) => set({ unpaidWeeks: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="thirdCaretaker">Third caretaker</Label>
          <Select value={settings.thirdCaretaker ? 'yes' : 'no'} onValueChange={(v) => set({ thirdCaretaker: v === 'yes' })}>
            <SelectTrigger id="thirdCaretaker" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="no">No</SelectItem>
              <SelectItem value="yes">Yes</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.thirdCaretaker && (
          <div className="space-y-2">
            <Label htmlFor="thirdWage">Third caretaker wage / week</Label>
            <Input id="thirdWage" type="number" min="0" value={settings.thirdWage} onChange={(e) => set({ thirdWage: Number(e.target.value) })} className="min-h-11" />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="partner1Wage">Partner 1 weekly wage</Label>
          <Input id="partner1Wage" type="number" min="0" value={settings.partner1Wage} onChange={(e) => set({ partner1Wage: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="partner2Wage">Partner 2 weekly wage</Label>
          <Input id="partner2Wage" type="number" min="0" value={settings.partner2Wage} onChange={(e) => set({ partner2Wage: Number(e.target.value) })} className="min-h-11" />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Compute split</Button>
      {schedule.length > 0 && (
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4">
              <div className="flex flex-wrap gap-2">
                {schedule.map(s => (
                  <Badge key={s.week} className={s.person === 'Partner 1' ? 'bg-blue-500 text-white' : s.person === 'Partner 2' ? 'bg-green-600 text-white' : s.person === 'Unpaid' ? 'bg-amber-500 text-white' : 'bg-zinc-500 text-white'}>
                    W{s.week} · {s.person}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          {payImpact && <p className="text-sm text-muted-foreground">{payImpact}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={copySchedule}>Copy schedule</Button>
            <Button variant="outline" className="min-h-11" onClick={download}>Download .txt</Button>
          </div>
        </div>
      )}
    </div>
  )
}
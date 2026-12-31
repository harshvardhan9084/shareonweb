'use client'

// Cafe Shift Cashout — reconcile a cafe shift register: starting bank, sales
// by payment type, counted ending cash, over/short variance, and optional tip
// pool split. Everything stays in this tab; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { tipPoolOn: false, tipPoolType: 'combined', note: '' }

const toNum = (s: string) => {
  const n = parseFloat(s)
  return Number.isFinite(n) ? n : 0
}

const fmtMoney = (n: number) =>
  n.toLocaleString(undefined, { style: 'currency', currency: 'USD' })

const fmtNumber = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function CafeShiftCashoutTool() {
  const [startingBank, setStartingBank] = useState('100.00')
  const [cashSales, setCashSales] = useState('')
  const [cardSales, setCardSales] = useState('')
  const [tips, setTips] = useState('')
  const [countedCash, setCountedCash] = useState('')
  const [tipPoolOn, setTipPoolOn] = useState(false)
  const [tipPoolType, setTipPoolType] = useState('combined')
  const [workerNames, setWorkerNames] = useState(['', ''])
  const [workerTips, setWorkerTips] = useState(['', ''])
  const [note, setNote] = useState('')

  const [settings, set] = useToolSettings('cafe-shift-cashout', DEFAULTS)

  const totalSales = toNum(cashSales) + toNum(cardSales)
  const expectedCash = toNum(startingBank) + toNum(cashSales) + toNum(tips)
  const variance = toNum(countedCash) - expectedCash
  const totalTips = toNum(tips)
  const tipPool = tipPoolOn && totalTips > 0

  const workerTotal = useMemo(() => {
    if (!tipPool) return 0
    if (tipPoolType === 'combined') {
      return workerTips.reduce((sum, t) => sum + toNum(t), 0)
    }
    return totalTips
  }, [tipPool, tipPoolType, workerTips, totalTips])

  const buildSummary = useCallback(() => {
    const lines = [
      'CAFE SHIFT CASHOUT',
      `Date: ${new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`,
      '',
      `Starting bank: ${fmtMoney(toNum(startingBank))}`,
      `Cash sales: ${fmtMoney(toNum(cashSales))}`,
      `Card sales: ${fmtMoney(toNum(cardSales))}`,
      `Total sales: ${fmtMoney(totalSales)}`,
      `Tips: ${fmtMoney(totalTips)}`,
      `Expected ending cash: ${fmtMoney(expectedCash)}`,
      `Counted ending cash: ${fmtMoney(toNum(countedCash))}`,
      `Over/Short: ${variance >= 0 ? '+' : ''}${fmtMoney(variance)}`,
    ]
    if (tipPool) {
      lines.push('', 'TIP POOL')
      if (tipPoolType === 'combined') {
        workerNames.forEach((name, i) => {
          if (name.trim()) lines.push(`${name}: ${fmtMoney(toNum(workerTips[i]))}`)
        })
        lines.push(`Total distributed: ${fmtMoney(workerTotal)}`)
      } else {
        const perWorker = totalTips / Math.max(1, workerNames.filter((n) => n.trim()).length)
        workerNames.forEach((name) => {
          if (name.trim()) lines.push(`${name}: ${fmtMoney(perWorker)}`)
        })
        lines.push(`Each of ${workerNames.filter((n) => n.trim()).length} worker(s): ${fmtMoney(perWorker)}`)
      }
    }
    if (note.trim()) lines.push('', `Note: ${note.trim()}`)
    return lines.join('\n')
  }, [startingBank, cashSales, cardSales, countedCash, variance, totalSales, expectedCash, totalTips, tipPool, tipPoolType, workerNames, workerTips, workerTotal, note])

  const run = useCallback(() => {
    if (!cashSales && !cardSales && !tips && !countedCash) {
      toast.error('Enter at least one sales or cash figure.')
      return
    }
    if (tipPoolOn && totalTips <= 0) {
      toast.error('Tip pool needs tips to split.')
      return
    }
    const summary = buildSummary()
    copyWithFeedback(summary)
  }, [buildSummary, tipPoolOn, totalTips, cashSales, cardSales, tips, countedCash])

  const exportCsv = useCallback(() => {
    const rows = [
      ['Field', 'Value'],
      ['Date', new Date().toLocaleDateString()],
      ['Starting bank', fmtNumber(toNum(startingBank))],
      ['Cash sales', fmtNumber(toNum(cashSales))],
      ['Card sales', fmtNumber(toNum(cardSales))],
      ['Total sales', fmtNumber(totalSales)],
      ['Tips', fmtNumber(totalTips)],
      ['Expected ending cash', fmtNumber(expectedCash)],
      ['Counted ending cash', fmtNumber(toNum(countedCash))],
      ['Over/Short', fmtNumber(variance)],
    ]
    if (tipPool) {
      if (tipPoolType === 'combined') {
        workerNames.forEach((name, i) => {
          if (name.trim()) rows.push([`Tip: ${name}`, fmtNumber(toNum(workerTips[i]))])
        })
      } else {
        const perWorker = totalTips / Math.max(1, workerNames.filter((n) => n.trim()).length)
        workerNames.forEach((name) => {
          if (name.trim()) rows.push([`Tip: ${name}`, fmtNumber(perWorker)])
        })
      }
    }
    if (note.trim()) rows.push(['Note', note.trim()])
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `shift-cashout-${new Date().toISOString().slice(0, 10)}.csv`)
  }, [startingBank, cashSales, cardSales, totalSales, expectedCash, countedCash, variance, totalTips, tipPool, tipPoolType, workerNames, workerTips, note])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Register figures</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="starting-bank">Starting bank</Label>
              <Input id="starting-bank" type="number" step="0.01" min="0" value={startingBank} onChange={(e) => setStartingBank(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cash-sales">Cash sales</Label>
              <Input id="cash-sales" type="number" step="0.01" min="0" value={cashSales} onChange={(e) => setCashSales(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-sales">Card sales</Label>
              <Input id="card-sales" type="number" step="0.01" min="0" value={cardSales} onChange={(e) => setCardSales(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tips">Tips</Label>
              <Input id="tips" type="number" step="0.01" min="0" value={tips} onChange={(e) => setTips(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="counted-cash">Counted ending cash</Label>
              <Input id="counted-cash" type="number" step="0.01" min="0" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} className="min-h-11" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tip pool</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="tip-pool-switch" className="text-sm font-medium">Enable tip pool</Label>
              <p className="text-sm text-muted-foreground">Split tips across workers</p>
            </div>
            <Switch id="tip-pool-switch" checked={tipPoolOn} onCheckedChange={(v) => { setTipPoolOn(v); set({ tipPoolOn: v }) }} className="min-h-11 min-w-11" />
          </div>
          {tipPoolOn && (
            <div className="space-y-3">
              <Select value={tipPoolType} onValueChange={(v) => { setTipPoolType(v); set({ tipPoolType: v }) }}>
                <SelectTrigger id="tip-pool-type" className="min-h-11 w-full">
                  <SelectValue placeholder="Split method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="combined">Split by dollar amount</SelectItem>
                  <SelectItem value="equal">Split equally</SelectItem>
                </SelectContent>
              </Select>
              {workerNames.map((name, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`worker-name-${i}`}>Worker {i + 1} name</Label>
                    <Input id={`worker-name-${i}`} value={name} onChange={(e) => { const next = [...workerNames]; next[i] = e.target.value; setWorkerNames(next) }} placeholder="Name" className="min-h-11" />
                  </div>
                  {tipPoolType === 'combined' ? (
                    <div className="space-y-2">
                      <Label htmlFor={`worker-tip-${i}`}>Tip amount</Label>
                      <Input id={`worker-tip-${i}`} type="number" step="0.01" min="0" value={workerTips[i]} onChange={(e) => { const next = [...workerTips]; next[i] = e.target.value; setWorkerTips(next) }} placeholder="0.00" className="min-h-11" />
                    </div>
                  ) : (
                    <div className="flex items-end">
                      <Badge variant="secondary" className="mb-3">{fmtMoney(totalTips / Math.max(1, workerNames.filter((n) => n.trim()).length))}</Badge>
                    </div>
                  )}
                </div>
              ))}
              {tipPoolType === 'combined' && workerTotal !== totalTips && (
                <p className="text-sm text-muted-foreground">Distributed {fmtMoney(workerTotal)} of {fmtMoney(totalTips)} tips.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Deposit note</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea id="deposit-note" value={note} onChange={(e) => { setNote(e.target.value); set({ note: e.target.value }) }} placeholder="Optional note about discrepancies or deposit details" rows={3} className="min-h-11" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Total sales</span><span className="font-medium">{fmtMoney(totalSales)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Expected ending cash</span><span className="font-medium">{fmtMoney(expectedCash)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Counted ending cash</span><span className="font-medium">{fmtMoney(toNum(countedCash))}</span></div>
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">Over / Short</span><span className={`font-medium ${variance >= 0 ? 'text-green-600' : 'text-red-600'}`}>{variance >= 0 ? '+' : ''}{fmtMoney(variance)}</span></div>
          {tipPool && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Tip pool</span><span className="font-medium">{fmtMoney(workerTotal)}</span></div>}
          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Button onClick={run} className="min-h-11 flex-1">Copy shift summary</Button>
            <Button onClick={exportCsv} variant="outline" className="min-h-11 flex-1">Export CSV</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

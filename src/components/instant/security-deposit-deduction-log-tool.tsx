'use client'

// Deposit Deduction Log — track a security deposit, itemize deductions and
// credits, apply optional interest, and generate a statement. Everything runs
// locally using plain browser APIs; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { interestRate: 0 }

type Entry = { id: number; type: 'deduction' | 'credit'; description: string; cost: number; photo?: string }

export function SecurityDepositDeductionLogTool() {
  const [settings, set] = useToolSettings('security-deposit-deduction-log', DEFAULTS)
  const [deposit, setDeposit] = useState('')
  const [moveIn, setMoveIn] = useState('')
  const [moveOut, setMoveOut] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [desc, setDesc] = useState('')
  const [cost, setCost] = useState('')
  const [photo, setPhoto] = useState('')
  const [type, setType] = useState<'deduction' | 'credit'>('deduction')
  const [nextId, setNextId] = useState(1)

  const addEntry = useCallback(() => {
    const costNum = parseFloat(cost)
    if (!desc.trim() || isNaN(costNum) || costNum < 0) {
      toast.error('Enter a description and a valid cost.')
      return
    }
    setEntries((prev) => [...prev, { id: nextId, type, description: desc.trim(), cost: costNum, photo: photo.trim() || undefined }])
    setDesc('')
    setCost('')
    setPhoto('')
    setNextId((n) => n + 1)
  }, [desc, cost, photo, type, nextId])

  const removeEntry = useCallback((id: number) => {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const { totalDeductions, totalCredits, interest, balance, warning } = useMemo(() => {
    const depositNum = parseFloat(deposit) || 0
    const deductionSum = entries.filter((e) => e.type === 'deduction').reduce((s, e) => s + e.cost, 0)
    const creditSum = entries.filter((e) => e.type === 'credit').reduce((s, e) => s + e.cost, 0)
    const days = moveIn && moveOut ? Math.max(0, (new Date(moveOut).getTime() - new Date(moveIn).getTime()) / 86400000) : 0
    const rate = settings.interestRate > 0 ? settings.interestRate / 100 : 0
    const interest = depositNum * rate * (days / 365)
    const balance = depositNum + interest + creditSum - deductionSum
    return { totalDeductions: deductionSum, totalCredits: creditSum, interest, balance, warning: balance < 0 }
  }, [deposit, entries, moveIn, moveOut, settings.interestRate])

  const buildCsv = useCallback(() => {
    const header = 'Type,Description,Cost,Photo Link\n'
    const rows = entries.map((e) => `${e.type},${e.description.replace(/,/g, ';')},${e.cost.toFixed(2)},${e.photo || ''}\n`).join('')
    const summary = `Deposit,${deposit || '0'}\nInterest,${interest.toFixed(2)}\nCredits,${totalCredits.toFixed(2)}\nDeductions,${totalDeductions.toFixed(2)}\nBalance,${balance.toFixed(2)}\n`
    return header + rows + '\n' + summary
  }, [entries, deposit, interest, totalCredits, totalDeductions, balance])

  const downloadCsv = useCallback(() => {
    if (!entries.length) {
      toast.error('Add at least one item first.')
      return
    }
    const blob = new Blob([buildCsv()], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'deposit-deduction-log.csv')
  }, [buildCsv, entries.length])

  const downloadPdf = useCallback(() => {
    if (!entries.length) {
      toast.error('Add at least one item first.')
      return
    }
    const lines = [
      'SECURITY DEPOSIT STATEMENT',
      `Deposit: ${deposit || '0'}`,
      `Move-in: ${moveIn || '—'}  Move-out: ${moveOut || '—'}`,
      `Interest rate: ${settings.interestRate}%`,
      `Interest earned: ${interest.toFixed(2)}`,
      `Credits: ${totalCredits.toFixed(2)}`,
      `Deductions: ${totalDeductions.toFixed(2)}`,
      `Remaining balance: ${balance.toFixed(2)}`,
      '',
      'ITEMIZED ITEMS:',
      ...entries.map((e) => `${e.type.toUpperCase()} — ${e.description}: ${e.cost.toFixed(2)}${e.photo ? ' (photo: ' + e.photo + ')' : ''}`),
      '',
      `Generated on ${new Date().toLocaleDateString()}`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'deposit-statement.txt')
    toast.success('Statement downloaded.')
  }, [entries, deposit, moveIn, moveOut, settings.interestRate, interest, totalCredits, totalDeductions, balance])

  const summaryText = `Deposit ${deposit || '0'} | Interest ${interest.toFixed(2)} | Credits ${totalCredits.toFixed(2)} | Deductions ${totalDeductions.toFixed(2)} | Balance ${balance.toFixed(2)}`

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="deposit">Deposit amount</Label>
          <Input id="deposit" type="number" min="0" step="0.01" value={deposit} onChange={(e) => setDeposit(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Interest rate (% per year)</Label>
          <Input id="rate" type="number" min="0" step="0.1" value={settings.interestRate} onChange={(e) => set({ interestRate: parseFloat(e.target.value) || 0 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="movein">Move-in date</Label>
          <Input id="movein" type="date" value={moveIn} onChange={(e) => setMoveIn(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="moveout">Move-out date</Label>
          <Input id="moveout" type="date" value={moveOut} onChange={(e) => setMoveOut(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="rounded-lg border p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-end">
          <div className="space-y-2 flex-1 min-w-[140px]">
            <Label htmlFor="type">Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as 'deduction' | 'credit')}>
              <SelectTrigger id="type" className="min-h-11"><span>{type === 'deduction' ? 'Deduction' : 'Credit'}</span></SelectTrigger>
            </Select>
          </div>
          <div className="space-y-2 flex-1 min-w-[140px]">
            <Label htmlFor="desc">Description</Label>
            <Input id="desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Carpet stain" className="min-h-11" />
          </div>
          <div className="space-y-2 w-28">
            <Label htmlFor="cost">Cost</Label>
            <Input id="cost" type="number" min="0" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} className="min-h-11" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="photo">Photo link (optional)</Label>
          <Input id="photo" type="url" value={photo} onChange={(e) => setPhoto(e.target.value)} placeholder="https://..." className="min-h-11" />
        </div>
        <Button onClick={addEntry} className="min-h-11 w-full sm:w-auto">Add item</Button>
      </div>

      {entries.length > 0 && (
        <div className="space-y-2">
          {entries.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center gap-2 rounded-md border p-3">
              <span className="text-xs font-medium uppercase text-muted-foreground">{e.type}</span>
              <span className="flex-1 min-w-[120px]">{e.description}</span>
              {e.photo && <a href={e.photo} target="_blank" rel="noreferrer" className="text-xs underline">Photo</a>}
              <span className="font-mono">{e.cost.toFixed(2)}</span>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeEntry(e.id)}>Remove</Button>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg border bg-background p-4 space-y-1">
        <div className="flex justify-between text-sm"><span>Deposit</span><span>{deposit || '0'}</span></div>
        <div className="flex justify-between text-sm"><span>Interest</span><span>{interest.toFixed(2)}</span></div>
        <div className="flex justify-between text-sm"><span>Credits</span><span>{totalCredits.toFixed(2)}</span></div>
        <div className="flex justify-between text-sm"><span>Deductions</span><span>-{totalDeductions.toFixed(2)}</span></div>
        <div className="flex justify-between font-semibold text-base pt-1 border-t"><span>Balance</span><span className={warning ? 'text-red-600' : ''}>{balance.toFixed(2)}</span></div>
        {warning && <p className="text-sm text-red-600">Warning: deductions exceed deposit — balance is negative.</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={downloadCsv}>Download CSV</Button>
        <Button variant="outline" className="min-h-11" onClick={downloadPdf}>Download PDF</Button>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(summaryText)}>Copy summary</Button>
      </div>
    </div>
  )
}

'use client'

// QIF Builder — turns pasted/typed transactions into a downloadable QIF file.
// Parses dates in MM/DD/YYYY or YYYY-MM-DD, handles signed amounts as
// withdrawals, and includes optional comments. Everything happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, copyWithFeedback, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { dateFormat: 'MM/DD/YYYY' }

interface ParsedTransaction {
  date: string
  payee: string
  amount: number
  category: string
  memo: string
}

function parseDate(raw: string): string | null {
  const mdy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (mdy) {
    const m = mdy[1].padStart(2, '0')
    const d = mdy[2].padStart(2, '0')
    return `${mdy[3]}-${m}-${d}`
  }
  const ymd = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (ymd) {
    const m = ymd[2].padStart(2, '0')
    const d = ymd[3].padStart(2, '0')
    return `${ymd[1]}-${m}-${d}`
  }
  return null
}

function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '')
  if (!/^[+-]?\d+(\.\d{1,2})?$/.test(cleaned)) return null
  return parseFloat(cleaned)
}

function parseLine(line: string): ParsedTransaction | null {
  const parts = line.split(/[,\t]/).map((s) => s.trim()).filter(Boolean)
  if (parts.length < 3) return null
  const date = parseDate(parts[0])
  if (!date) return null
  const amount = parseAmount(parts[2])
  if (amount === null) return null
  const payee = parts[1] || 'Unknown'
  const category = parts.length > 3 ? parts[3] : ''
  const memo = parts.length > 4 ? parts.slice(4).join(' ') : ''
  return { date, payee, amount, category, memo }
}

function buildQIF(transactions: ParsedTransaction[]): string {
  const lines: string[] = ['!Type:Bank']
  for (const t of transactions) {
    lines.push(`D${t.date}`)
    lines.push(`T${Math.abs(t.amount).toFixed(2)}`)
    lines.push(`U${Math.abs(t.amount).toFixed(2)}`)
    if (t.amount < 0) {
      lines.push('LX')
      lines.push('UX')
    }
    lines.push(`P${t.payee}`)
    if (t.category) lines.push(`L${t.category}`)
    if (t.memo) lines.push(`M${t.memo}`)
    lines.push('^')
  }
  return lines.join('\n')
}

export function QifBuilderTool() {
  const [text, setText] = useState('')
  const [qif, setQif] = useState('')
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([])
  const [settings] = useToolSettings('qif-builder', DEFAULTS)

  const build = useCallback(() => {
    const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    if (lines.length === 0) {
      toast.error('Enter at least one transaction first.')
      return
    }
    const parsed: ParsedTransaction[] = []
    let skipped = 0
    for (const line of lines) {
      const t = parseLine(line)
      if (t) parsed.push(t)
      else skipped++
    }
    if (parsed.length === 0) {
      toast.error('No valid lines found. Use: date, payee, amount, category.')
      return
    }
    if (skipped > 0) toast.warning(`${skipped} line(s) skipped — check format.`)
    setTransactions(parsed)
    const output = buildQIF(parsed)
    setQif(output)
    toast.success(`Built QIF with ${parsed.length} transaction(s).`)
  }, [text])

  const download = useCallback(() => {
    if (!qif) return
    const blob = new Blob([qif], { type: 'text/x-qif;charset=utf-8' })
    const stamp = new Date().toISOString().slice(0, 10)
    downloadBlob(blob, safeFilename(`transactions-${stamp}`, 'transactions') + '.qif')
  }, [qif])

  const lineCount = useMemo(() => {
    if (!text.trim()) return 0
    return text.split(/\r?\n/).filter((s) => s.trim()).length
  }, [text])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your transactions are parsed and formatted in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="txn-input">Transactions — one per line: date, payee, amount, category (optional)</Label>
        <Textarea
          id="txn-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'01/15/2025, Grocery Store, -45.20, Food\n2025-01-16, Salary, 2500.00, Income\n1/17/2025, Coffee Shop, -5.50, Dining, morning coffee'}
          className="min-h-32 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">{lineCount} transaction line(s) detected. Dates: MM/DD/YYYY or YYYY-MM-DD. Negative amounts become withdrawals.</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={build} className="min-h-11 flex-1">Build QIF</Button>
        {qif && (
          <>
            <Button onClick={download} variant="outline" className="min-h-11 flex-1">Download .qif</Button>
            <Button onClick={() => copyWithFeedback(qif)} variant="outline" className="min-h-11 flex-1">Copy</Button>
          </>
        )}
      </div>
      {qif && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Preview — {transactions.length} transaction(s)</Label>
          </div>
          <pre className="max-h-72 overflow-auto rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">{qif}</pre>
        </div>
      )}
    </div>
  )
}

'use client'

// Roommate Expense Divider — computes net balances and minimal-transfer
// settle-up suggestions from shared expenses. All logic runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { currency: 'USD' }

interface Expense { id: string; payer: string; amount: number; responsible: string[] }

function parseExpenses(text: string): Expense[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const expenses: Expense[] = []
  for (const line of lines) {
    const parts = line.split(',').map(p => p.trim())
    if (parts.length < 2) continue
    const amount = parseFloat(parts[1].replace(/[$€£]/g, ''))
    if (isNaN(amount) || amount <= 0) continue
    const responsible = parts.slice(2).filter(Boolean)
    expenses.push({ id: `${Date.now()}-${Math.random()}`, payer: parts[0], amount, responsible })
  }
  return expenses
}

function computeBalances(expenses: Expense[]): Map<string, number> {
  const balances = new Map<string, number>()
  for (const e of expenses) {
    if (e.responsible.length === 0) continue
    const payerKey = e.payer.toLowerCase()
    balances.set(payerKey, (balances.get(payerKey) ?? 0) + e.amount)
    const share = e.amount / e.responsible.length
    for (const name of e.responsible) {
      const key = name.toLowerCase()
      balances.set(key, (balances.get(key) ?? 0) - share)
    }
  }
  return balances
}

function settleUp(balances: Map<string, number>): { from: string; to: string; amount: number }[] {
  const creditors = [...balances.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
  const debtors = [...balances.entries()].filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1])
  const transfers: { from: string; to: string; amount: number }[] = []
  let i = 0, j = 0
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(-debtors[i][1], creditors[j][1])
    transfers.push({ from: debtors[i][0], to: creditors[j][0], amount })
    debtors[i][1] += amount
    creditors[j][1] -= amount
    if (Math.abs(debtors[i][1]) < 0.01) i++
    if (Math.abs(creditors[j][1]) < 0.01) j++
  }
  return transfers
}

export function RoommateExpenseDividerTool() {
  const [text, setText] = useState('')
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [reviewItems, setReviewItems] = useState<string[]>([])
  const [settings, set] = useToolSettings('roommate-expense-divider', DEFAULTS)

  const parse = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste or type some expenses first.')
      return
    }
    const parsed = parseExpenses(text)
    if (parsed.length === 0) {
      toast.error('No valid expenses found. Use: Payer, Amount, Responsible1, Responsible2')
      return
    }
    const flagged = parsed.filter(e => e.responsible.length === 0).map(e => e.payer)
    setExpenses(parsed)
    setReviewItems(flagged)
    if (flagged.length > 0) toast.warning(`${flagged.length} expense(s) need a responsible roommate.`)
    else toast.success(`Parsed ${parsed.length} expenses.`)
  }, [text])

  const balances = useMemo(() => computeBalances(expenses), [expenses])
  const transfers = useMemo(() => settleUp(balances), [balances])

  const currencySymbol = settings.currency === 'EUR' ? '€' : settings.currency === 'GBP' ? '£' : '$'

  const formatAmount = useCallback((n: number) => `${currencySymbol}${n.toFixed(2)}`, [currencySymbol])

  const resultText = useMemo(() => {
    const lines = ['Net balances:']
    for (const [name, bal] of balances) {
      lines.push(`${name}: ${formatAmount(bal)}`)
    }
    lines.push('', 'Settle up:')
    for (const t of transfers) {
      lines.push(`${t.from} pays ${t.to} ${formatAmount(t.amount)}`)
    }
    return lines.join('\n')
  }, [balances, transfers, formatAmount])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All expense data stays in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="expenses">Expenses (Payer, Amount, Responsible...)</Label>
        <Textarea
          id="expenses"
          placeholder={"Alice, 120, Alice, Bob\nBob, 60, Bob, Alice, Carol"}
          value={text}
          onChange={e => setText(e.target.value)}
          className="min-h-32"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select value={settings.currency} onValueChange={v => set({ currency: v })}>
            <SelectTrigger id="currency" className="min-h-11 w-full">
              <span>{settings.currency}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USD">USD $</SelectItem>
              <SelectItem value="EUR">EUR €</SelectItem>
              <SelectItem value="GBP">GBP £</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={parse} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      </div>
      {reviewItems.length > 0 && (
        <Alert>
          <AlertDescription>
            {'⚠️'} {reviewItems.length} expense(s) have no responsible roommate — they are excluded from balances.
          </AlertDescription>
        </Alert>
      )}
      {expenses.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <h3 className="font-semibold">Net Balances</h3>
            <div className="space-y-2">
              {[...balances.entries()].map(([name, bal]) => (
                <div key={name} className="flex items-center justify-between">
                  <span className="capitalize">{name}</span>
                  <Badge variant={bal >= 0 ? 'default' : 'secondary'}>{formatAmount(bal)}</Badge>
                </div>
              ))}
            </div>
            {transfers.length > 0 && (
              <>
                <h3 className="font-semibold">Settle Up</h3>
                <ul className="space-y-1 text-sm">
                  {transfers.map((t, i) => (
                    <li key={i} className="flex items-center justify-between">
                      <span className="capitalize">{t.from} → {t.to}</span>
                      <span className="font-medium">{formatAmount(t.amount)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Button
              variant="outline"
              className="min-h-11 w-full"
              onClick={() => copyWithFeedback(resultText)}
            >
              Copy Results
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

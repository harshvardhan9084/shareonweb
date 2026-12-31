'use client'

// Church Budget Line Items — track income and expense line items with totals,
// percentages, and surplus/shortfall. All calculations happen in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Trash2, Download } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { category: 'General' }

interface LineItem {
  id: string
  type: 'income' | 'expense'
  category: string
  description: string
  amount: number
}

const CATEGORIES = ['General', 'Worship', 'Outreach', 'Facilities', 'Staff', 'Missions']

export function ChurchBudgetLineItemsTool() {
  const [items, setItems] = useState<LineItem[]>([])
  const [type, setType] = useState<'income' | 'expense'>('income')
  const [category, setCategory] = useState('General')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [settings, set] = useToolSettings('church-budget-line-items', DEFAULTS)

  const addItem = useCallback(() => {
    const amt = parseFloat(amount)
    if (!description.trim()) {
      toast.error('Enter a description for this line item.')
      return
    }
    if (isNaN(amt) || amt <= 0) {
      toast.error('Enter a valid amount greater than zero.')
      return
    }
    setItems(prev => [...prev, { id: crypto.randomUUID(), type, category, description: description.trim(), amount: amt }])
    setDescription('')
    setAmount('')
  }, [description, amount, type, category])

  const removeItem = useCallback((id: string) => {
    setItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const totalIncome = items.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0)
  const totalExpense = items.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0)
  const net = totalIncome - totalExpense
  const totalBudget = totalIncome + totalExpense

  const exportCSV = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one line item first.')
      return
    }
    const header = 'Type,Category,Description,Amount\n'
    const rows = items.map(i => `${i.type},${i.category},${i.description.replace(/,/g, ' ')},${i.amount.toFixed(2)}`).join('\n')
    const csv = header + rows + `\nTotal Income,${totalIncome.toFixed(2)}\nTotal Expense,${totalExpense.toFixed(2)}\nNet,${net.toFixed(2)}`
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'church-budget.csv')
  }, [items, totalIncome, totalExpense, net])

  const exportText = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one line item first.')
      return
    }
    const lines = items.map(i => `${i.type.toUpperCase()} | ${i.category} | ${i.description} | $${i.amount.toFixed(2)}`)
    const text = ['CHURCH BUDGET', '==============', ...lines, '', `Total Income: $${totalIncome.toFixed(2)}`, `Total Expense: $${totalExpense.toFixed(2)}`, `Net: $${net.toFixed(2)}`].join('\n')
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'church-budget.txt')
  }, [items, totalIncome, totalExpense, net])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No budget data is ever sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="type">Type</Label>
          <Select value={type} onValueChange={(v) => setType(v as 'income' | 'expense')}>
            <SelectTrigger id="type" className="min-h-11">
              <span>{type === 'income' ? 'Income' : 'Expense'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="income">Income</SelectItem>
              <SelectItem value="expense">Expense</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select value={category} onValueChange={(v) => setCategory(v)}>
            <SelectTrigger id="category" className="min-h-11">
              <span>{category}</span>
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Tithes" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Amount ($)</Label>
          <Input id="amount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="min-h-11" />
        </div>
      </div>

      <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">Add Line Item</Button>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm text-muted-foreground">Total Income</p>
          <p className="text-2xl font-bold text-green-600">${totalIncome.toFixed(2)}</p>
        </div>
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm text-muted-foreground">Total Expense</p>
          <p className="text-2xl font-bold text-red-600">${totalExpense.toFixed(2)}</p>
        </div>
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm text-muted-foreground">Net</p>
          <p className={`text-2xl font-bold ${net >= 0 ? 'text-green-600' : 'text-red-600'}`}>${net.toFixed(2)}</p>
          <Badge variant={net >= 0 ? 'default' : 'destructive'} className="mt-1">
            {net >= 0 ? 'Surplus' : 'Shortfall'}
          </Badge>
        </div>
      </div>

      {items.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold">Breakdown</h2>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-3 py-2 text-left">Type</th>
                  <th className="px-3 py-2 text-left">Category</th>
                  <th className="px-3 py-2 text-left">Description</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2 text-right">% of Budget</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map(i => (
                  <tr key={i.id} className="border-b last:border-0">
                    <td className="px-3 py-2">
                      <Badge variant={i.type === 'income' ? 'default' : 'destructive'}>{i.type}</Badge>
                    </td>
                    <td className="px-3 py-2">{i.category}</td>
                    <td className="px-3 py-2">{i.description}</td>
                    <td className="px-3 py-2 text-right">${i.amount.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right">
                      {totalBudget > 0 ? ((i.amount / totalBudget) * 100).toFixed(1) + '%' : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeItem(i.id)} aria-label={`Remove ${i.description}`}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" onClick={exportCSV} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
        <Button variant="outline" onClick={exportText} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Export Text
        </Button>
      </div>
    </div>
  )
}

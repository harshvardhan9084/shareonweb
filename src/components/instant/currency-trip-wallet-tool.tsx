'use client'

// Trip Currency Wallet — plan a travel budget in home currency, split it across
// destination currencies, log daily spending, and export a CSV log.
// All math and data live in this tab; no network calls.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { budget: '1000', homeCurrency: 'USD' }

interface CurrencyWallet {
  name: string
  rate: number
  allocated: number
  spent: number
}

interface SpendEntry {
  date: string
  currency: string
  amount: number
  homeAmount: number
}

export function CurrencyTripWalletTool() {
  const [settings, set] = useToolSettings('currency-trip-wallet', DEFAULTS)
  const [wallets, setWallets] = useState<CurrencyWallet[]>([
    { name: 'EUR', rate: 0.92, allocated: 500, spent: 0 },
    { name: 'GBP', rate: 0.79, allocated: 300, spent: 0 },
  ])
  const [entries, setEntries] = useState<SpendEntry[]>([])
  const [newCurrency, setNewCurrency] = useState('')
  const [newRate, setNewRate] = useState('')
  const [newAlloc, setNewAlloc] = useState('')
  const [spendCurrency, setSpendCurrency] = useState('EUR')
  const [spendAmount, setSpendAmount] = useState('')

  const totalBudget = parseFloat(settings.budget) || 0
  const totalSpent = entries.reduce((sum, e) => sum + e.homeAmount, 0)
  const totalRemaining = totalBudget - totalSpent
  const overallPct = totalBudget > 0 ? Math.min(100, (totalSpent / totalBudget) * 100) : 0

  const addCurrency = useCallback(() => {
    const name = newCurrency.trim().toUpperCase()
    const rate = parseFloat(newRate)
    const alloc = parseFloat(newAlloc)
    if (!name || !rate || rate <= 0 || !alloc || alloc <= 0) {
      toast.error('Enter a currency code, rate, and allocation.')
      return
    }
    if (wallets.some((w) => w.name === name)) {
      toast.error('That currency already exists.')
      return
    }
    setWallets((prev) => [...prev, { name, rate, allocated: alloc, spent: 0 }])
    setNewCurrency('')
    setNewRate('')
    setNewAlloc('')
    toast.success('Currency added.')
  }, [newCurrency, newRate, newAlloc, wallets])

  const logSpend = useCallback(() => {
    const amount = parseFloat(spendAmount)
    if (!amount || amount <= 0) {
      toast.error('Enter a valid spending amount.')
      return
    }
    const wallet = wallets.find((w) => w.name === spendCurrency)
    if (!wallet) {
      toast.error('Pick a wallet currency.')
      return
    }
    const homeAmount = amount * wallet.rate
    const date = new Date().toISOString().slice(0, 10)
    const entry: SpendEntry = { date, currency: spendCurrency, amount, homeAmount }
    setEntries((prev) => [...prev, entry])
    setWallets((prev) =>
      prev.map((w) => (w.name === spendCurrency ? { ...w, spent: w.spent + homeAmount } : w))
    )
    setSpendAmount('')
    toast.success('Spending logged.')
  }, [spendCurrency, spendAmount, wallets])

  const exportCsv = useCallback(() => {
    if (entries.length === 0) {
      toast.error('No spending entries to export.')
      return
    }
    const header = 'Date,Currency,Amount,HomeAmount\n'
    const rows = entries
      .map((e) => `${e.date},${e.currency},${e.amount.toFixed(2)},${e.homeAmount.toFixed(2)}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'trip-spending-log.csv')
  }, [entries])

  const exportFiles = [
    { name: 'trip-spending-log.csv', blob: new Blob([''], { type: 'text/csv' }) },
  ]

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your budget and spending log stay on this device — nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="budget">Trip budget (home currency)</Label>
          <Input
            id="budget"
            type="number"
            min="0"
            value={settings.budget}
            onChange={(e) => set({ budget: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="home-currency">Home currency code</Label>
          <Input
            id="home-currency"
            value={settings.homeCurrency}
            onChange={(e) => set({ homeCurrency: e.target.value.toUpperCase() })}
            placeholder="USD"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border p-4 space-y-2">
        <h3 className="font-medium">Add destination currency</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          <Input
            value={newCurrency}
            onChange={(e) => setNewCurrency(e.target.value)}
            placeholder="Code (EUR)"
            aria-label="Currency code"
            className="min-h-11"
          />
          <Input
            value={newRate}
            onChange={(e) => setNewRate(e.target.value)}
            placeholder="Exchange rate"
            type="number"
            min="0"
            aria-label="Exchange rate"
            className="min-h-11"
          />
          <Input
            value={newAlloc}
            onChange={(e) => setNewAlloc(e.target.value)}
            placeholder="Allocation (home)"
            type="number"
            min="0"
            aria-label="Allocation in home currency"
            className="min-h-11"
          />
        </div>
        <Button onClick={addCurrency} className="min-h-11 w-full sm:w-auto">
          Add currency
        </Button>
      </div>

      <div className="rounded-lg border p-4 space-y-3">
        <h3 className="font-medium">Overview</h3>
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div>
            <p className="text-muted-foreground">Budget</p>
            <p className="font-semibold">{settings.homeCurrency} {totalBudget.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Spent</p>
            <p className="font-semibold">{settings.homeCurrency} {totalSpent.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Remaining</p>
            <p className="font-semibold">{settings.homeCurrency} {totalRemaining.toFixed(2)}</p>
          </div>
        </div>
        <Progress value={overallPct} className="h-2" />
      </div>

      <div className="space-y-3">
        <h3 className="font-medium">Wallets</h3>
        {wallets.map((w) => {
          const remaining = w.allocated - w.spent
          const pct = w.allocated > 0 ? Math.min(100, (w.spent / w.allocated) * 100) : 0
          return (
            <div key={w.name} className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{w.name}</span>
                <span className="text-muted-foreground">
                  {settings.homeCurrency} {remaining.toFixed(2)} left
                </span>
              </div>
              <Progress value={pct} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Rate {w.rate} · Allocated {settings.homeCurrency} {w.allocated.toFixed(2)} · Spent{' '}
                {settings.homeCurrency} {w.spent.toFixed(2)}
              </p>
            </div>
          )
        })}
      </div>

      <div className="rounded-lg border p-4 space-y-2">
        <h3 className="font-medium">Log daily spending</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="spend-currency">Currency</Label>
            <select
              id="spend-currency"
              value={spendCurrency}
              onChange={(e) => setSpendCurrency(e.target.value)}
              className="min-h-11 w-full rounded-md border bg-background px-3 text-sm"
            >
              {wallets.map((w) => (
                <option key={w.name} value={w.name}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="spend-amount">Amount (local)</Label>
            <Input
              id="spend-amount"
              type="number"
              min="0"
              value={spendAmount}
              onChange={(e) => setSpendAmount(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>
        <Button onClick={logSpend} className="min-h-11 w-full sm:w-auto">
          Log spending
        </Button>
      </div>

      <div className="space-y-2">
        <h3 className="font-medium">Spending log</h3>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No entries yet.</p>
        ) : (
          <div className="max-h-48 overflow-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-2 text-left">Date</th>
                  <th className="p-2 text-left">Currency</th>
                  <th className="p-2 text-right">Amount</th>
                  <th className="p-2 text-right">Home</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2">{e.date}</td>
                    <td className="p-2">{e.currency}</td>
                    <td className="p-2 text-right">{e.amount.toFixed(2)}</td>
                    <td className="p-2 text-right">{e.homeAmount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv} className="min-h-11">
            Export CSV
          </Button>
          <DownloadAllButton files={exportFiles} archiveName="trip-log.zip" />
        </div>
      </div>
    </div>
  )
}

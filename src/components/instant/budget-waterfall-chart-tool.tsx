'use client'

// Budget Waterfall Chart — builds a waterfall chart of monthly income vs expenses
// on a canvas element. All math and rendering happen locally; nothing leaves
// this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { PrivacyStrip, copyWithFeedback, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  view: 'monthly' as 'monthly' | 'annual',
}

interface ExpenseRow {
  id: number
  name: string
  amount: number
}

let rowId = 1

function drawChart(
  canvas: HTMLCanvasElement,
  income: number,
  expenses: ExpenseRow[],
  view: 'monthly' | 'annual',
  dpr: number,
) {
  const multiplier = view === 'annual' ? 12 : 1
  const annualIncome = income * multiplier
  const annualExpenses = expenses.map((e) => ({ ...e, amount: e.amount * multiplier }))
  const totalExpense = annualExpenses.reduce((s, e) => s + e.amount, 0)

  const width = canvas.width / dpr
  const height = canvas.height / dpr
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const padding = { top: 40, right: 20, bottom: 50, left: 60 }
  const chartW = width - padding.left - padding.right
  const chartH = height - padding.top - padding.bottom

  const maxVal = Math.max(annualIncome, totalExpense, 1)
  const minVal = Math.min(0, annualIncome - totalExpense)
  const range = maxVal - minVal
  const scale = (v: number) => padding.top + (1 - (v - minVal) / range) * chartH
  const barW = Math.min(56, chartW / (annualExpenses.length + 2))
  const gap = barW * 0.4
  const step = chartW / (annualExpenses.length + 2)

  // Grid lines
  ctx.strokeStyle = 'rgba(128,128,128,0.2)'
  ctx.fillStyle = '#888'
  ctx.font = '11px sans-serif'
  ctx.textAlign = 'right'
  for (let i = 0; i <= 4; i++) {
    const val = minVal + (range * i) / 4
    const y = scale(val)
    ctx.beginPath()
    ctx.moveTo(padding.left, y)
    ctx.lineTo(width - padding.right, y)
    ctx.stroke()
    ctx.fillText(formatBytes(Math.round(val)), padding.left - 8, y + 4)
  }

  // Income bar
  const incomeX = padding.left + step * 0.5 - barW / 2
  const incomeY = scale(annualIncome)
  ctx.fillStyle = '#22c55e'
  ctx.fillRect(incomeX, incomeY, barW, scale(0) - incomeY)
  ctx.fillStyle = '#333'
  ctx.textAlign = 'center'
  ctx.fillText(`${view === 'annual' ? 'Annual' : 'Monthly'} Income`, incomeX + barW / 2, height - padding.bottom + 18)

  // Expense bars
  let cumulative = annualIncome
  const labels: string[] = []
  for (let i = 0; i < annualExpenses.length; i++) {
    const e = annualExpenses[i]
    const x = padding.left + step * (i + 1.5) - barW / 2
    const startY = scale(cumulative)
    const endY = scale(cumulative - e.amount)
    const isNegative = e.amount > cumulative
    ctx.fillStyle = isNegative ? '#ef4444' : '#3b82f6'
    ctx.fillRect(x, Math.min(startY, endY), barW, Math.abs(endY - startY))
    ctx.fillStyle = '#333'
    ctx.fillText(e.name.slice(0, 8), x + barW / 2, height - padding.bottom + 18)
    cumulative -= e.amount
    labels.push(e.name)
  }

  // Final balance
  const finalX = padding.left + step * (annualExpenses.length + 1.5) - barW / 2
  const finalY = scale(cumulative)
  ctx.fillStyle = cumulative < 0 ? '#ef4444' : '#8b5cf6'
  ctx.fillRect(finalX, Math.min(finalY, scale(0)), barW, Math.abs(scale(0) - finalY))
  ctx.fillStyle = '#333'
  ctx.fillText('Balance', finalX + barW / 2, height - padding.bottom + 18)

  // Title
  ctx.fillStyle = '#111'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`${view === 'annual' ? 'Annual' : 'Monthly'} Budget Waterfall`, width / 2, 20)
}

export function BudgetWaterfallChartTool() {
  const [income, setIncome] = useState(5000)
  const [expenses, setExpenses] = useState<ExpenseRow[]>([
    { id: rowId++, name: 'Rent', amount: 1500 },
    { id: rowId++, name: 'Food', amount: 600 },
    { id: rowId++, name: 'Transport', amount: 200 },
  ])
  const [settings, set] = useToolSettings('budget-waterfall-chart', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const addRow = useCallback(() => {
    setExpenses((prev) => [...prev, { id: rowId++, name: '', amount: 0 }])
  }, [])

  const removeRow = useCallback((id: number) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const updateRow = useCallback((id: number, field: 'name' | 'amount', value: string) => {
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, [field]: field === 'amount' ? parseFloat(value) || 0 : value } : e,
      ),
    )
  }, [])

  const moveRow = useCallback((id: number, dir: -1 | 1) => {
    setExpenses((prev) => {
      const idx = prev.findIndex((e) => e.id === id)
      const target = idx + dir
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
  }, [])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'budget-waterfall.png')
    })
  }, [])

  const copyCanvas = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
      if (!blob) return
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Chart copied to clipboard')
    } catch {
      toast.error('Could not copy chart')
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = 800 * dpr
    canvas.height = 480 * dpr
    canvas.style.width = '100%'
    canvas.style.height = 'auto'
    drawChart(canvas, income, expenses, settings.view, dpr)
  }, [income, expenses, settings.view])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your budget numbers are processed only in this tab using the Canvas API — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="income">Monthly Income</Label>
        <Input
          id="income"
          type="number"
          min="0"
          value={income}
          onChange={(e) => setIncome(parseFloat(e.target.value) || 0)}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Expenses</h3>
        <Button variant="outline" size="sm" className="min-h-11" onClick={addRow}>
          <Plus className="h-4 w-4" /> Add
        </Button>
      </div>

      <div className="space-y-2">
        {expenses.map((expense, idx) => (
          <div key={expense.id} className="flex items-center gap-2">
            <div className="flex flex-col">
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                disabled={idx === 0}
                onClick={() => moveRow(expense.id, -1)}
                aria-label={`Move ${expense.name || 'expense'} up`}
              >
                ↑
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5"
                disabled={idx === expenses.length - 1}
                onClick={() => moveRow(expense.id, 1)}
                aria-label={`Move ${expense.name || 'expense'} down`}
              >
                ↓
              </Button>
            </div>
            <Input
              placeholder="Category"
              value={expense.name}
              onChange={(e) => updateRow(expense.id, 'name', e.target.value)}
              className="min-h-11 flex-1"
              aria-label={`Expense category ${idx + 1}`}
            />
            <Input
              type="number"
              min="0"
              placeholder="Amount"
              value={expense.amount || ''}
              onChange={(e) => updateRow(expense.id, 'amount', e.target.value)}
              className="min-h-11 w-24"
              aria-label={`Expense amount for ${expense.name || 'category'} ${idx + 1}`}
            />
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeRow(expense.id)}
              aria-label={`Remove ${expense.name || 'expense'}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={settings.view}
          onValueChange={(v: 'monthly' | 'annual') => set({ view: v })}
        >
          <SelectTrigger id="view-select" className="min-h-11 w-40">
            <SelectValue placeholder="View" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="monthly">Monthly</SelectItem>
            <SelectItem value="annual">Annual</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" className="min-h-11" onClick={download}>
          <Download className="h-4 w-4" /> PNG
        </Button>
        <Button variant="outline" className="min-h-11" onClick={copyCanvas}>
          <Copy className="h-4 w-4" /> Copy
        </Button>
        <TwoStepClear
          question="Clear all budget data?"
          onErase={() => {
            setIncome(0)
            setExpenses([])
            toast.success('Budget cleared')
          }}
        />
      </div>

      <canvas ref={canvasRef} className="w-full rounded-md border border-border" />
    </div>
  )
}

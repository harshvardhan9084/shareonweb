'use client'

// Expense Receipt Splitter — split a receipt among friends with sliders, live
// per-person totals, and a who-owes-whom settlement message. All processing
// happens in this tab with plain browser APIs; no photo ever leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { people: ['You', 'Friend'] }

interface Item {
  id: number
  name: string
  amount: number
  splits: number[]
}

export function ExpenseReceiptSplitterTool() {
  const [items, setItems] = useState<Item[]>([])
  const [itemName, setItemName] = useState('')
  const [itemAmount, setItemAmount] = useState('')
  const [settings, set] = useToolSettings('expense-receipt-splitter', DEFAULTS)
  const nextId = useRef(1)

  const addManualItem = useCallback(() => {
    const amount = parseFloat(itemAmount)
    if (!itemName.trim() || isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid item name and amount greater than zero.')
      return
    }
    setItems((prev) => [
      ...prev,
      {
        id: nextId.current++,
        name: itemName.trim(),
        amount,
        splits: Array(settings.people.length).fill(100 / settings.people.length),
      },
    ])
    setItemName('')
    setItemAmount('')
  }, [itemName, itemAmount, settings.people.length])

  const onFiles = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0)
        const placeholder = `Receipt item ${items.length + 1}`
        setItems((prev) => [
          ...prev,
          {
            id: nextId.current++,
            name: placeholder,
            amount: 0,
            splits: Array(settings.people.length).fill(100 / settings.people.length),
          },
        ])
        toast.success('Photo added — type item names and amounts.')
        URL.revokeObjectURL(url)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        toast.error('Could not read that image.')
      }
      img.src = url
    },
    [items.length, settings.people.length]
  )

  const updateSplit = useCallback(
    (id: number, personIndex: number, value: number) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, splits: it.splits.map((s, i) => (i === personIndex ? value : s)) }
            : it
        )
      )
    },
    []
  )

  const updateName = useCallback((id: number, name: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, name } : it)))
  }, [])

  const updateAmount = useCallback((id: number, amountStr: string) => {
    const amount = parseFloat(amountStr)
    setItems((prev) =>
      prev.map((it) =>
        it.id === id ? { ...it, amount: isNaN(amount) ? 0 : amount } : it
      )
    )
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id))
  }, [])

  const activeItems = items.filter((it) => it.amount > 0)
  const totals = settings.people.map((_, p) =>
    activeItems.reduce((sum, it) => sum + (it.amount * it.splits[p]) / 100, 0)
  )
  const grandTotal = totals.reduce((a, b) => a + b, 0)
  const average = grandTotal / settings.people.length
  const flagged = items.filter((it) => {
    const sum = it.splits.reduce((a, b) => a + b, 0)
    return Math.abs(sum - 100) > 0.5
  })

  const buildSettlement = useCallback(() => {
    const debts: { from: number; to: number; amount: number }[] = []
    const balances = totals.map((t) => t - average)
    for (let i = 0; i < balances.length; i++) {
      for (let j = i + 1; j < balances.length; j++) {
        if (balances[i] > 0 && balances[j] < 0) {
          const amt = Math.min(balances[i], -balances[j])
          if (amt > 0.01) {
            debts.push({ from: j, to: i, amount: amt })
            balances[i] -= amt
            balances[j] += amt
          }
        } else if (balances[j] > 0 && balances[i] < 0) {
          const amt = Math.min(balances[j], -balances[i])
          if (amt > 0.01) {
            debts.push({ from: i, to: j, amount: amt })
            balances[j] -= amt
            balances[i] += amt
          }
        }
      }
    }
    return debts
  }, [totals, average])

  const settlement = buildSettlement()

  const settlementText = useCallback(() => {
    const lines = ['Payment settlement:']
    if (settlement.length === 0) {
      lines.push('Everyone is settled up — no payments needed.')
    } else {
      for (const d of settlement) {
        lines.push(
          `${settings.people[d.from]} owes ${settings.people[d.to]} $${d.amount.toFixed(2)}`
        )
      }
    }
    return lines.join('\n')
  }, [settlement, settings.people])

  const copySettlement = useCallback(() => {
    if (activeItems.length === 0) {
      toast.error('Add at least one item with an amount first.')
      return
    }
    if (flagged.length > 0) {
      toast.error('Some rows are flagged — fix splits to 100% before copying.')
      return
    }
    copyWithFeedback(settlementText())
  }, [activeItems.length, flagged.length, settlementText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your receipt photo and amounts never leave your device." />
      <DropZone onFiles={onFiles} title="Upload a receipt photo" hint="Type item names and amounts below" accept="image/*" multiple={false} />
      <Separator />
      <div className="space-y-2">
        <Label>People</Label>
        <div className="flex flex-wrap gap-2">
          {settings.people.map((p, i) => (
            <Badge key={i} variant="outline" className="min-h-11 px-3 py-2">
              <Input
                aria-label={`Person ${i + 1} name`}
                value={p}
                className="h-8 w-24 border-0 bg-transparent p-0 text-sm font-normal focus-visible:ring-0"
                onChange={(e) => {
                  const next = [...settings.people]
                  next[i] = e.target.value
                  set({ people: next })
                }}
              />
            </Badge>
          ))}
          {settings.people.length < 6 && (
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => set({ people: [...settings.people, `Person ${settings.people.length + 1}`] })}
            >
              Add person
            </Button>
          )}
        </div>
      </div>
      <Separator />
      <div className="grid gap-2 sm:grid-cols-[1fr_120px_auto]">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item name</Label>
          <Input
            id="item-name"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="e.g. Pizza"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="item-amount">Amount ($)</Label>
          <Input
            id="item-amount"
            type="number"
            min="0"
            step="0.01"
            value={itemAmount}
            onChange={(e) => setItemAmount(e.target.value)}
            placeholder="0.00"
            className="min-h-11"
          />
        </div>
        <div className="flex items-end">
          <Button onClick={addManualItem} className="min-h-11 w-full sm:w-auto">
            Add item
          </Button>
        </div>
      </div>
      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((it) => {
            const splitSum = it.splits.reduce((a, b) => a + b, 0)
            const isFlagged = Math.abs(splitSum - 100) > 0.5
            return (
              <div key={it.id} className={`rounded-md border p-3 ${isFlagged ? 'border-red-400' : 'border-border'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    aria-label="Item name"
                    value={it.name}
                    className="min-h-11 flex-1"
                    onChange={(e) => updateName(it.id, e.target.value)}
                  />
                  <Input
                    aria-label="Item amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={it.amount === 0 ? '' : it.amount}
                    className="min-h-11 w-24"
                    onChange={(e) => updateAmount(it.id, e.target.value)}
                  />
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeItem(it.id)}>
                    Remove
                  </Button>
                </div>
                <div className="mt-2 space-y-1">
                  {settings.people.map((p, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-24 shrink-0 text-sm">{p}</span>
                      <Slider
                        aria-label={`${p} split for ${it.name}`}
                        value={[it.splits[i]]}
                        min={0}
                        max={100}
                        step={1}
                        onValueChange={(v) => updateSplit(it.id, i, v[0])}
                        className="flex-1"
                      />
                      <span className="w-12 text-right text-sm tabular-nums">{it.splits[i]}%</span>
                    </div>
                  ))}
                  {isFlagged && (
                    <p className="text-sm text-red-500">Splits sum to {splitSum.toFixed(0)}% — adjust to 100%.</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {activeItems.length > 0 && (
        <>
          <Separator />
          <div className="rounded-md border p-4">
            <h3 className="font-medium">Per-person totals</h3>
            <div className="mt-2 space-y-1">
              {settings.people.map((p, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span>{p}</span>
                  <span className="tabular-nums">${totals[i].toFixed(2)}</span>
                </div>
              ))}
              <Separator className="my-1" />
              <div className="flex justify-between text-sm font-medium">
                <span>Total</span>
                <span className="tabular-nums">${grandTotal.toFixed(2)}</span>
              </div>
            </div>
            <div className="mt-3 rounded-md bg-muted p-3">
              <pre className="whitespace-pre-wrap text-sm">{settlementText()}</pre>
            </div>
            <Button onClick={copySettlement} className="mt-3 min-h-11 w-full sm:w-auto">
              Copy settlement
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

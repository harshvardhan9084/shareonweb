'use client'

// Fridge Expiry Checker — track fridge items with purchase dates and expiry
// windows. Color-codes freshness, sorts by urgency, saves to localStorage, and
// downloads a printable reminder. All logic runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  PrivacyStrip,
  downloadBlob,
  safeFilename,
  localYMD,
  todayYMD,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface FridgeItem {
  id: string
  name: string
  purchaseDate: string
  daysToExpiry: number
}

const DEFAULTS = {
  items: [] as FridgeItem[],
}

function getStatus(daysLeft: number): 'fresh' | 'soon' | 'expired' {
  if (daysLeft < 0) return 'expired'
  if (daysLeft <= 3) return 'soon'
  return 'fresh'
}

const STATUS_STYLES: Record<string, string> = {
  fresh: 'bg-green-100 text-green-800 border-green-200',
  soon: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  expired: 'bg-red-100 text-red-800 border-red-200',
}

const STATUS_LABELS: Record<string, string> = {
  fresh: 'Fresh',
  soon: 'Eat soon',
  expired: 'Expired',
}

export function FridgeExpiryDateCheckerTool() {
  const [settings, set] = useToolSettings('fridge-expiry-date-checker', DEFAULTS)
  const [name, setName] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(todayYMD())
  const [daysToExpiry, setDaysToExpiry] = useState('7')

  const items = useMemo(() => {
    const now = new Date(todayYMD()).getTime()
    return [...settings.items]
      .map((item) => {
        const purchase = new Date(item.purchaseDate).getTime()
        const daysLeft = Math.floor((now - purchase) / 86400000)
        return { ...item, daysLeft: item.daysToExpiry - daysLeft }
      })
      .sort((a, b) => a.daysLeft - b.daysLeft)
  }, [settings.items])

  const addItem = useCallback(() => {
    const trimmed = name.trim()
    const days = parseInt(daysToExpiry, 10)
    if (!trimmed) {
      toast.error('Enter an item name.')
      return
    }
    if (!purchaseDate) {
      toast.error('Pick a purchase date.')
      return
    }
    if (isNaN(days) || days <= 0) {
      toast.error('Days until expiry must be a positive number.')
      return
    }
    const newItem: FridgeItem = {
      id: crypto.randomUUID(),
      name: trimmed,
      purchaseDate,
      daysToExpiry: days,
    }
    set({ items: [...settings.items, newItem] })
    setName('')
    setPurchaseDate(todayYMD())
    setDaysToExpiry('7')
  }, [name, purchaseDate, daysToExpiry, settings.items, set])

  const editItem = useCallback(
    (id: string, patch: Partial<Omit<FridgeItem, 'id'>>) => {
      set({
        items: settings.items.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      })
    },
    [settings.items, set]
  )

  const deleteItem = useCallback(
    (id: string) => {
      set({ items: settings.items.filter((item) => item.id !== id) })
    },
    [settings.items, set]
  )

  const downloadChecklist = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one item first.')
      return
    }
    const lines = [
      'Fridge Expiry Checklist',
      `Generated ${localYMD(new Date())}`,
      '',
      ...items.map((item) => {
        const status = getStatus(item.daysLeft)
        return `- ${item.name} (${STATUS_LABELS[status]}, ${Math.abs(item.daysLeft)} days ${item.daysLeft < 0 ? 'overdue' : 'left'})`
      }),
    ]
    const blob = new Blob([lines.join('\n')], {
      type: 'text/plain;charset=utf-8',
    })
    downloadBlob(blob, safeFilename('fridge-checklist'))
  }, [items])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your fridge list stays in this browser tab and is saved only on this device." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item name</Label>
          <Input
            id="item-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Milk"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchase-date">Purchase date</Label>
          <Input
            id="purchase-date"
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="days-expiry">Days until expiry</Label>
          <Input
            id="days-expiry"
            type="number"
            min="1"
            value={daysToExpiry}
            onChange={(e) => setDaysToExpiry(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="flex items-end">
          <Button onClick={addItem} className="min-h-11 w-full">
            <Plus className="mr-2 h-4 w-4" />
            Add item
          </Button>
        </div>
      </div>

      {items.length > 0 && (
        <div className="rounded-lg border bg-background">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <h2 className="text-sm font-medium">Your fridge</h2>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={downloadChecklist}
            >
              <Download className="mr-2 h-4 w-4" />
              Download checklist
            </Button>
          </div>
          <ul className="divide-y">
            {items.map((item) => {
              const status = getStatus(item.daysLeft)
              return (
                <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Bought {localYMD(new Date(item.purchaseDate))} ·{' '}
                      {item.daysLeft < 0
                        ? `${Math.abs(item.daysLeft)} days overdue`
                        : item.daysLeft === 0
                          ? 'Expires today'
                          : `${item.daysLeft} days left`}
                    </p>
                  </div>
                  <Badge variant="outline" className={STATUS_STYLES[status]}>
                    {STATUS_LABELS[status]}
                  </Badge>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      value={item.daysToExpiry}
                      onChange={(e) =>
                        editItem(item.id, {
                          daysToExpiry: parseInt(e.target.value, 10) || item.daysToExpiry,
                        })
                      }
                      className="h-11 w-20"
                      aria-label={`Days until expiry for ${item.name}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11"
                      onClick={() => deleteItem(item.id)}
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {items.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">
          No items yet — add something to your fridge.
        </p>
      )}
    </div>
  )
}

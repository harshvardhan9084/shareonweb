'use client'

// Cleaning Supplies Inventory — a CRUD tracker for shared household cleaning
// supplies. Items live in localStorage, so everything stays on this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Minus, Copy, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sortBy: 'name' }

interface Item {
  id: string
  name: string
  quantity: number
  threshold: number
}

const STORAGE_KEY = 'kontivo-cleaning-supplies-inventory-v1'

/** Read the key back, the house way: validate every field, drop what
 *  doesn't. An item with no name text is dropped; broken counts repair
 *  to zero. Anything structurally off returns null and the list starts
 *  empty. */
function loadStored(): Item[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const list: unknown[] = parsed
    const items: Item[] = []
    for (const e of list) {
      if (typeof e !== 'object' || e === null || Array.isArray(e)) continue
      const r = e as Record<string, unknown>
      if (typeof r.name !== 'string' || r.name.trim() === '') continue
      items.push({
        id: typeof r.id === 'string' && r.id !== '' ? r.id.slice(0, 64) : crypto.randomUUID(),
        name: r.name.slice(0, 80),
        quantity: typeof r.quantity === 'number' && Number.isFinite(r.quantity) ? Math.max(0, r.quantity) : 0,
        threshold: typeof r.threshold === 'number' && Number.isFinite(r.threshold) ? Math.max(0, r.threshold) : 0,
      })
    }
    return items
  } catch {
    return null
  }
}

export function CleaningSuppliesInventoryTool() {
  const [items, setItems] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [threshold, setThreshold] = useState('1')
  const [settings, set] = useToolSettings('cleaning-supplies-inventory', DEFAULTS)
  const [loaded, setLoaded] = useState(false)
  // Armed by clearAll: the save effect skips one round so the wiped key
  // stays dead instead of being rewritten with an empty list.
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and the save below never
  // runs before the stored list has had its chance to land.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setItems(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [items, loaded])

  const addItem = useCallback(() => {
    const trimmed = name.trim()
    const qty = parseInt(quantity, 10)
    const thr = parseInt(threshold, 10)
    if (!trimmed) {
      toast.error('Enter a name for the supply.')
      return
    }
    if (isNaN(qty) || qty < 0) {
      toast.error('Quantity must be 0 or more.')
      return
    }
    if (isNaN(thr) || thr < 0) {
      toast.error('Threshold must be 0 or more.')
      return
    }
    const item: Item = { id: crypto.randomUUID(), name: trimmed, quantity: qty, threshold: thr }
    setItems((prev) => [...prev, item])
    setName('')
    setQuantity('1')
    setThreshold('1')
    toast.success(`Added ${trimmed}.`)
  }, [name, quantity, threshold])

  const changeQuantity = useCallback((id: string, delta: number) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i,
      ),
    )
  }, [])

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }, [])

  const lowItems = items.filter((i) => i.quantity <= i.threshold)

  const sortedItems = [...items].sort((a, b) =>
    settings.sortBy === 'name' ? a.name.localeCompare(b.name) : a.quantity - b.quantity,
  )

  const shoppingList = lowItems.map((i) => `- ${i.name}`).join('\n')

  const copyList = useCallback(async () => {
    if (!shoppingList) {
      toast.error('No low-stock items to copy.')
      return
    }
    const ok = await copyWithFeedback(shoppingList)
    if (ok) toast.success('Shopping list copied.')
  }, [shoppingList])

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the in-memory list still clears */
    }
    setItems([])
    toast.success('All items cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your inventory is stored only in this browser's localStorage." />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="supply-name">Supply name</Label>
          <Input id="supply-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="All-purpose spray" className="min-h-11" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="supply-qty">Quantity</Label>
            <Input id="supply-qty" type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="supply-threshold">Low-stock at</Label>
            <Input id="supply-threshold" type="number" min={0} value={threshold} onChange={(e) => setThreshold(e.target.value)} className="min-h-11" />
          </div>
        </div>
      </div>
      <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add item
      </Button>
      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Sort items"
            value={settings.sortBy}
            onChange={(e) => set({ sortBy: e.target.value })}
            className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
          >
            <option value="name">Sort by name</option>
            <option value="quantity">Sort by quantity</option>
          </select>
          <TwoStepClear
            question="Clear all supplies?"
            onErase={clearAll}
          />
        </div>
      )}
      {sortedItems.length > 0 && (
        <ul className="space-y-2">
          {sortedItems.map((item) => {
            const isLow = item.quantity <= item.threshold
            return (
              <li
                key={item.id}
                className={`flex flex-wrap items-center gap-2 rounded-md border p-3 ${
                  isLow ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/20' : 'border-border'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.quantity} on hand · low at {item.threshold}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label={`Decrease ${item.name} by one`} onClick={() => changeQuantity(item.id, -1)}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-10 text-center font-semibold">{item.quantity}</span>
                  <Button variant="outline" size="icon" className="min-h-11 min-w-11" aria-label={`Increase ${item.name} by one`} onClick={() => changeQuantity(item.id, 1)}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="min-h-11 min-w-11 text-destructive" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {lowItems.length > 0 && (
        <div className="rounded-md border border-border p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-semibold">Want to buy</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyList}>
              <Copy className="mr-2 h-4 w-4" /> Copy list
            </Button>
          </div>
          <pre className="whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">{shoppingList}</pre>
        </div>
      )}
      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">No supplies yet. Add your first item above.</p>
      )}
    </div>
  )
}
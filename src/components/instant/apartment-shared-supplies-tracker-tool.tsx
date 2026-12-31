'use client'

// Shared Supplies Ledger — track bulk household items, estimate consumption,
// and generate a fair shopping list. All data stays in this tab via local storage.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { items: [] as Array<{ id: string; name: string; qty: number; unit: string; buyer: string; status: 'ok' | 'low' | 'out'; lastUpdated: string }>, log: [] as Array<{ id: string; itemId: string; event: 'add' | 'low' | 'out'; qty: number; unit: string; buyer: string; date: string }> }

const UNITS = ['roll', 'oz', 'pack', 'box', 'bottle', 'bag', 'count']
const ROOMMATES = ['Alex', 'Sam', 'Jordan', 'Riley']

export function ApartmentSharedSuppliesTrackerTool() {
  const [settings, set] = useToolSettings('apartment-shared-supplies-tracker', DEFAULTS)
  const [newName, setNewName] = useState('')
  const [newQty, setNewQty] = useState('')
  const [newUnit, setNewUnit] = useState('roll')
  const [newBuyer, setNewBuyer] = useState(ROOMMATES[0])
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all')

  const addItem = useCallback(() => {
    const name = newName.trim()
    const qty = Number(newQty)
    if (!name) { toast.error('Enter an item name.'); return }
    if (!qty || qty <= 0) { toast.error('Enter a positive quantity.'); return }
    const id = crypto.randomUUID()
    const date = new Date().toISOString()
    set({ items: [...settings.items, { id, name, qty, unit: newUnit, buyer: newBuyer, status: 'ok', lastUpdated: date }], log: [...settings.log, { id: crypto.randomUUID(), itemId: id, event: 'add', qty, unit: newUnit, buyer: newBuyer, date }] })
    setNewName(''); setNewQty(''); setNewUnit('roll')
    toast.success(`Added ${name} to the ledger.`)
  }, [newName, newQty, newUnit, newBuyer, settings, set])

  const markItem = useCallback((id: string, status: 'low' | 'out') => {
    const item = settings.items.find(i => i.id === id)
    if (!item) return
    const date = new Date().toISOString()
    set({ items: settings.items.map(i => i.id === id ? { ...i, status, lastUpdated: date } : i), log: [...settings.log, { id: crypto.randomUUID(), itemId: id, event: status, qty: item.qty, unit: item.unit, buyer: item.buyer, date }] })
    toast.success(`${item.name} marked as ${status}.`)
  }, [settings, set])

  const consumptionRate = useMemo(() => {
    const rates: Record<string, number> = {}
    settings.items.forEach(item => {
      const events = settings.log.filter(l => l.itemId === item.id && (l.event === 'out' || l.event === 'low'))
      if (events.length === 0) { rates[item.id] = 0; return }
      const last = new Date(events[events.length - 1].date).getTime()
      const first = new Date(events[0].date).getTime()
      const days = (last - first) / (1000 * 60 * 60 * 24) || 1
      rates[item.id] = item.qty / days
    })
    return rates
  }, [settings])

  const buyerSuggestions = useMemo(() => {
    const consumed: Record<string, number> = {}
    const bought: Record<string, number> = {}
    ROOMMATES.forEach(r => { consumed[r] = 0; bought[r] = 0 })
    settings.items.forEach(item => {
      const events = settings.log.filter(l => l.itemId === item.id && l.event === 'add')
      events.forEach(e => { bought[e.buyer] = (bought[e.buyer] || 0) + e.qty })
      const rate = consumptionRate[item.id] || 0
      const daysSince = (Date.now() - new Date(item.lastUpdated).getTime()) / (1000 * 60 * 60 * 24)
      const estConsumed = Math.min(rate * daysSince, item.qty)
      consumed[item.buyer] = (consumed[item.buyer] || 0) + estConsumed
    })
    return ROOMMATES.map(r => ({ name: r, net: (bought[r] || 0) - (consumed[r] || 0) })).sort((a, b) => b.net - a.net)
  }, [settings, consumptionRate])

  const reminderList = useMemo(() => {
    return settings.items.filter(i => i.status !== 'ok').map(i => {
      const buyer = buyerSuggestions.find(b => b.net < 0) || buyerSuggestions[0]
      return { ...i, suggestedBuyer: buyer.name }
    })
  }, [settings, buyerSuggestions])

  const exportShoppingList = useCallback(() => {
    if (reminderList.length === 0) { toast.error('No items need buying yet.'); return }
    const lines = reminderList.map(i => `${i.name} — ${i.qty} ${i.unit} (suggested buyer: ${i.suggestedBuyer})`)
    const blob = new Blob(['Shared Supplies Shopping List\n\n' + lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'shared-supplies-shopping-list.txt')
    toast.success('Shopping list downloaded.')
  }, [reminderList])

  const visibleItems = settings.items.filter(i => filter === 'all' || i.status === filter)

  const netContributions = useMemo(() => {
    const totals: Record<string, number> = {}
    ROOMMATES.forEach(r => { totals[r] = 0 })
    settings.items.forEach(item => {
      const events = settings.log.filter(l => l.itemId === item.id && l.event === 'add')
      events.forEach(e => { totals[e.buyer] = (totals[e.buyer] || 0) + e.qty })
    })
    return ROOMMATES.map(r => ({ name: r, qty: totals[r] || 0 }))
  }, [settings])

  const maxContribution = Math.max(...netContributions.map(n => n.qty), 1)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All item and log data stays in this browser tab via local storage." />

      <Card>
        <CardHeader><CardTitle className="text-base">Log a supply</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="item-name">Item name</Label>
              <Input id="item-name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Toilet paper" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-qty">Quantity</Label>
              <Input id="item-qty" type="number" min="1" value={newQty} onChange={e => setNewQty(e.target.value)} placeholder="12" className="min-h-11" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="item-unit">Unit</Label>
              <Select value={newUnit} onValueChange={setNewUnit}>
                <SelectTrigger id="item-unit" className="min-h-11 w-full"><span>{newUnit}</span></SelectTrigger>
                <SelectContent>
                  {UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-buyer">Buyer</Label>
              <Select value={newBuyer} onValueChange={setNewBuyer}>
                <SelectTrigger id="item-buyer" className="min-h-11 w-full"><span>{newBuyer}</span></SelectTrigger>
                <SelectContent>
                  {ROOMMATES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">Add item</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Current supplies</CardTitle>
          <div className="flex gap-2">
            <Select value={filter} onValueChange={(v: string) => setFilter(v as 'all' | 'low' | 'out')}>
              <SelectTrigger className="min-h-11 w-32"><span>{filter}</span></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="out">Out</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {visibleItems.length === 0 && <p className="text-sm text-muted-foreground">No supplies logged yet.</p>}
          {visibleItems.map(item => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate">{item.name}</p>
                <p className="text-sm text-muted-foreground">{item.qty} {item.unit} · bought by {item.buyer}</p>
              </div>
              <div className="flex items-center gap-2">
                {item.status === 'ok' && <Badge variant="outline">OK</Badge>}
                {item.status === 'low' && <Badge>Low</Badge>}
                {item.status === 'out' && <Badge variant="destructive">Out</Badge>}
                {item.status === 'ok' && (
                  <>
                    <Button variant="outline" size="sm" className="min-h-11" onClick={() => markItem(item.id, 'low')}>Mark low</Button>
                    <Button variant="outline" size="sm" className="min-h-11" onClick={() => markItem(item.id, 'out')}>Mark out</Button>
                  </>
                )}
                {item.status === 'low' && <Button variant="outline" size="sm" className="min-h-11" onClick={() => markItem(item.id, 'out')}>Mark out</Button>}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Buy reminders</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {reminderList.length === 0 && <p className="text-sm text-muted-foreground">Nothing needs buying right now.</p>}
          {reminderList.map(item => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-muted-foreground">Suggested buyer: {item.suggestedBuyer}</p>
              </div>
              <Badge>{item.status}</Badge>
            </div>
          ))}
          {reminderList.length > 0 && <Button onClick={exportShoppingList} className="min-h-11 w-full sm:w-auto">Export shopping list</Button>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Net contribution vs consumption</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {netContributions.map(entry => (
            <div key={entry.name} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{entry.name}</span>
                <span className="text-muted-foreground">{entry.qty} units</span>
              </div>
              <Progress value={(entry.qty / maxContribution) * 100} className="h-2" />
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Positive bars mean they bought more than the group average. Negative (red) means they owe a trip to the store.</p>
        </CardContent>
      </Card>

      <TwoStepClear
        question="Clear all supplies data?"
        onErase={() => set({ items: [], log: [] })}
        confirmLabel="Confirm clear"
        keepLabel="Keep data"
      />
    </div>
  )
}
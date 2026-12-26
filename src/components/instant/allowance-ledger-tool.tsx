'use client'

// Pocket Money Ledger — track kids' allowance, chores earnings and spending.
// All data is stored locally in the browser; nothing leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Coins, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Child {
  id: string
  name: string
  weeklyAllowance: number
  balance: number
}

interface Entry {
  id: string
  childId: string
  type: 'earn' | 'spend'
  amount: number
  note: string
  date: string
}

export function AllowanceLedgerTool() {
  const [children, setChildren] = useToolSettings<Child[]>('allowance-ledger-settings-v1', [])
  const [entries, setEntries] = useToolSettings<Entry[]>('allowance-ledger-entries-v1', [])
  const [newChildName, setNewChildName] = useState('')
  const [newAllowance, setNewAllowance] = useState('5')
  const [selectedChildId, setSelectedChildId] = useState('')
  const [entryType, setEntryType] = useState<'earn' | 'spend'>('earn')
  const [entryAmount, setEntryAmount] = useState('')
  const [entryNote, setEntryNote] = useState('')

  const addChild = useCallback(() => {
    const name = newChildName.trim()
    if (!name) {
      toast.error('Enter a child\'s name.')
      return
    }
    if (name.length > 40) {
      toast.error('Name is too long (max 40 characters).')
      return
    }
    const allowance = parseFloat(newAllowance)
    if (isNaN(allowance) || allowance < 0 || allowance > 10000) {
      toast.error('Enter a valid weekly allowance (0–10000).')
      return
    }
    const child: Child = { id: crypto.randomUUID(), name, weeklyAllowance: allowance, balance: 0 }
    setChildren([...children, child])
    setSelectedChildId(child.id)
    setNewChildName('')
    toast.success('Child added.')
  }, [newChildName, newAllowance, children, setChildren])

  const removeChild = useCallback((id: string) => {
    setChildren(children.filter(c => c.id !== id))
    setEntries(entries.filter(e => e.childId !== id))
    if (selectedChildId === id) setSelectedChildId('')
    toast.success('Child removed.')
  }, [children, entries, selectedChildId, setChildren, setEntries])

  const addEntry = useCallback(() => {
    if (!selectedChildId) {
      toast.error('Select a child first.')
      return
    }
    const amount = parseFloat(entryAmount)
    if (isNaN(amount) || amount <= 0 || amount > 100000) {
      toast.error('Enter a valid amount (0.01–100000).')
      return
    }
    const note = entryNote.trim()
    if (note.length > 100) {
      toast.error('Note is too long (max 100 characters).')
      return
    }
    const entry: Entry = {
      id: crypto.randomUUID(),
      childId: selectedChildId,
      type: entryType,
      amount: Math.round(amount * 100) / 100,
      note: note || (entryType === 'earn' ? 'Chore' : 'Spending'),
      date: new Date().toISOString().split('T')[0],
    }
    setEntries([...entries, entry])
    setChildren(children.map(c =>
      c.id === selectedChildId
        ? { ...c, balance: Math.round((c.balance + (entryType === 'earn' ? entry.amount : -entry.amount)) * 100) / 100 }
        : c
    ))
    setEntryAmount('')
    setEntryNote('')
    toast.success('Entry logged.')
  }, [selectedChildId, entryAmount, entryType, entryNote, entries, children, setEntries, setChildren])

  const selectedChild = useMemo(() => children.find(c => c.id === selectedChildId), [children, selectedChildId])
  const childEntries = useMemo(() => entries.filter(e => e.childId === selectedChildId).sort((a, b) => b.date.localeCompare(a.date)), [entries, selectedChildId])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your ledger is stored only on this device. Nothing is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Coins className="h-4 w-4" /> Add a child
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="child-name">Name</Label>
              <Input
                id="child-name"
                value={newChildName}
                onChange={e => setNewChildName(e.target.value)}
                placeholder="e.g. Sam"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weekly-allowance">Weekly allowance ($)</Label>
              <Input
                id="weekly-allowance"
                type="number"
                min="0"
                step="0.5"
                value={newAllowance}
                onChange={e => setNewAllowance(e.target.value)}
                className="min-h-11"
              />
            </div>
          </div>
          <Button onClick={addChild} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add child
          </Button>
        </CardContent>
      </Card>

      {children.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add a child to get started.</p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Children</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {children.map(child => (
                <div key={child.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <button
                    onClick={() => setSelectedChildId(child.id)}
                    className={`min-h-11 flex-1 text-left ${selectedChildId === child.id ? 'text-primary' : 'text-foreground'}`}
                  >
                    <span className="block font-medium">{child.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      ${child.weeklyAllowance.toFixed(2)}/week
                    </span>
                  </button>
                  <Badge variant={child.balance >= 0 ? 'default' : 'destructive'} className="min-w-20 justify-center">
                    ${child.balance.toFixed(2)}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="min-h-11 min-w-11"
                    onClick={() => removeChild(child.id)}
                    aria-label={`Remove ${child.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          {selectedChild && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Log entry for {selectedChild.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="entry-type">Type</Label>
                    <Select
                      id="entry-type"
                      value={entryType}
                      onChange={e => setEntryType(e.target.value as 'earn' | 'spend')}
                      className="min-h-11"
                    >
                      <option value="earn">Earn</option>
                      <option value="spend">Spend</option>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="entry-amount">Amount ($)</Label>
                    <Input
                      id="entry-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={entryAmount}
                      onChange={e => setEntryAmount(e.target.value)}
                      className="min-h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="entry-note">Note</Label>
                    <Input
                      id="entry-note"
                      value={entryNote}
                      onChange={e => setEntryNote(e.target.value)}
                      placeholder="e.g. Vacuumed"
                      className="min-h-11"
                    />
                  </div>
                </div>
                <Button onClick={addEntry} className="min-h-11 w-full sm:w-auto">
                  <Plus className="mr-2 h-4 w-4" /> Log entry
                </Button>

                <Separator />

                <div className="space-y-2">
                  <h3 className="text-sm font-medium">Recent activity</h3>
                  {childEntries.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No entries yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {childEntries.slice(0, 5).map(entry => (
                        <div key={entry.id} className="flex items-center justify-between gap-2 text-sm">
                          <span className="flex-1 truncate">
                            {entry.note}
                            <span className="ml-2 text-xs text-muted-foreground">{entry.date}</span>
                          </span>
                          <span className={entry.type === 'earn' ? 'text-green-600' : 'text-red-600'}>
                            {entry.type === 'earn' ? '+' : '−'}${entry.amount.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

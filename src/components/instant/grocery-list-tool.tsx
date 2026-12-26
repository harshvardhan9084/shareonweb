'use client'

// Grocery List — a categorized shopping list with quick-add common items.
// Everything stays in this tab; the final list can be downloaded as a text file.

import { useCallback, useState } from 'react'
import { Check, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename, PrivacyStrip, TwoStepClear } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Item = { id: number; name: string; category: string; done: boolean }

const CATEGORIES = ['Produce', 'Dairy', 'Meat', 'Pantry', 'Other'] as const

const QUICK_ADD: Record<string, string[]> = {
  Produce: ['Apples', 'Bananas', 'Lettuce', 'Tomatoes'],
  Dairy: ['Milk', 'Eggs', 'Cheese', 'Butter'],
  Meat: ['Chicken', 'Ground beef', 'Bacon'],
  Pantry: ['Bread', 'Rice', 'Pasta', 'Coffee'],
}

const DEFAULT_ITEMS: Item[] = [
  { id: 1, name: 'Milk', category: 'Dairy', done: false },
  { id: 2, name: 'Eggs', category: 'Dairy', done: false },
  { id: 3, name: 'Bananas', category: 'Produce', done: false },
  { id: 4, name: 'Bread', category: 'Pantry', done: false },
]

export function GroceryListTool() {
  const [items, setItems] = useState<Item[]>(DEFAULT_ITEMS)
  const [customName, setCustomName] = useState('')
  const [customCategory, setCustomCategory] = useState<string>('Other')
  const settings = useToolSettings('grocery-list-settings-v1', { showDone: true })

  const addItem = useCallback((name: string, category: string) => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter an item name first.')
      return
    }
    if (trimmed.length > 100) {
      toast.error('Item name is too long (max 100 characters).')
      return
    }
    setItems((prev) => [...prev, { id: Date.now(), name: trimmed, category, done: false }])
    setCustomName('')
  }, [])

  const toggleDone = useCallback((id: number) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, done: !it.done } : it)))
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setItems([])
    toast.success('List cleared.')
  }, [])

  const download = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one item before downloading.')
      return
    }
    const lines: string[] = ['Grocery List', '']
    for (const cat of CATEGORIES) {
      const catItems = items.filter((it) => it.category === cat && !it.done)
      if (catItems.length > 0) {
        lines.push(`${cat}:`)
        catItems.forEach((it) => lines.push(`  - ${it.name}`))
        lines.push('')
      }
    }
    const doneItems = items.filter((it) => it.done)
    if (doneItems.length > 0) {
      lines.push('Bought:')
      doneItems.forEach((it) => lines.push(`  - ${it.name}`))
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('grocery-list.txt'))
  }, [items])

  const visibleItems = settings.showDone ? items : items.filter((it) => !it.done)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="custom-item">Add a custom item</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="custom-item"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addItem(customName, customCategory)
            }}
            placeholder="e.g. Olive oil"
            className="min-h-11 flex-1"
          />
          <Select value={customCategory} onValueChange={(v) => setCustomCategory(v)}>
            <SelectTrigger className="min-h-11 w-full sm:w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => addItem(customName, customCategory)} className="min-h-11 w-full sm:w-auto">
            Add
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {CATEGORIES.map((cat) => {
          const quickItems = QUICK_ADD[cat] ?? []
          const catItems = visibleItems.filter((it) => it.category === cat)
          if (quickItems.length === 0 && catItems.length === 0) return null
          return (
            <Card key={cat}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{cat}</h3>
                  <Badge variant="outline">{catItems.length}</Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickItems.map((name) => {
                    const alreadyAdded = items.some((it) => it.name === name && it.category === cat)
                    return (
                      <Button
                        key={name}
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        disabled={alreadyAdded}
                        onClick={() => addItem(name, cat)}
                      >
                        {alreadyAdded ? <Check className="h-4 w-4" /> : `+ ${name}`}
                      </Button>
                    )
                  })}
                </div>
                {catItems.length > 0 && (
                  <ul className="space-y-1">
                    {catItems.map((it) => (
                      <li key={it.id} className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-h-11 flex-1 justify-start"
                          onClick={() => toggleDone(it.id)}
                        >
                          <span className={it.done ? 'line-through text-muted-foreground' : ''}>
                            {it.name}
                          </span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="min-h-11 min-w-11"
                          aria-label={`Remove ${it.name}`}
                          onClick={() => removeItem(it.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={download} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" />
          Download list
        </Button>
        <TwoStepClear onConfirm={clearAll} className="min-h-11 flex-1" />
      </div>
    </div>
  )
}

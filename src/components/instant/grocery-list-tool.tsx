'use client'

// Grocery List — build a categorized grocery list with quick-add staples.
// Everything runs on-device: no network, no upload, no server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { X } from 'lucide-react'

const CATEGORIES = ['Fruits', 'Vegetables', 'Dairy', 'Meat', 'Bakery', 'Pantry', 'Frozen', 'Household'] as const

const QUICK_ADD: Record<string, string[]> = {
  Fruits: ['Apples', 'Bananas', 'Oranges', 'Strawberries', 'Grapes'],
  Vegetables: ['Lettuce', 'Tomatoes', 'Carrots', 'Onions', 'Broccoli'],
  Dairy: ['Milk', 'Eggs', 'Cheese', 'Yogurt', 'Butter'],
  Meat: ['Chicken', 'Ground Beef', 'Bacon', 'Turkey', 'Salmon'],
  Bakery: ['Bread', 'Bagels', 'Tortillas', 'Croissants', 'Muffins'],
  Pantry: ['Rice', 'Pasta', 'Olive Oil', 'Canned Beans', 'Salt'],
  Frozen: ['Frozen Peas', 'Ice Cream', 'Frozen Pizza', 'Frozen Berries', 'Frozen Corn'],
  Household: ['Paper Towels', 'Trash Bags', 'Dish Soap', 'Laundry Detergent', 'Sponges'],
}

const DEFAULTS = { category: 'Fruits' as string }

export function GroceryListTool() {
  const [settings, set] = useToolSettings('grocery-list', DEFAULTS)
  const [items, setItems] = useState<Record<string, string[]>>({})
  const [custom, setCustom] = useState('')

  const addItem = useCallback((category: string, name: string) => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter an item name first.')
      return
    }
    if (trimmed.length > 100) {
      toast.error('Item name is too long (max 100 characters).')
      return
    }
    setItems((prev) => {
      const current = prev[category] ?? []
      if (current.includes(trimmed)) {
        toast.error('That item is already in the list.')
        return prev
      }
      return { ...prev, [category]: [...current, trimmed] }
    })
  }, [])

  const removeItem = useCallback((category: string, name: string) => {
    setItems((prev) => {
      const current = prev[category] ?? []
      return { ...prev, [category]: current.filter((i) => i !== name) }
    })
  }, [])

  const clearAll = useCallback(() => {
    setItems({})
    toast.success('List cleared.')
  }, [])

  const buildText = useCallback(() => {
    const lines: string[] = []
    for (const cat of CATEGORIES) {
      const catItems = items[cat] ?? []
      if (catItems.length > 0) {
        lines.push(`${cat}:`)
        catItems.forEach((item) => lines.push(`- ${item}`))
      }
    }
    return lines.join('\n')
  }, [items])

  const handleCopy = useCallback(() => {
    const text = buildText()
    if (!text) {
      toast.error('Your list is empty — add something first.')
      return
    }
    copyWithFeedback(text)
  }, [buildText])

  const handleDownload = useCallback(() => {
    const text = buildText()
    if (!text) {
      toast.error('Your list is empty — add something first.')
      return
    }
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'grocery-list.txt')
  }, [buildText])

  const totalItems = Object.values(items).reduce((sum, arr) => sum + arr.length, 0)

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your list is built and stored only in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="category-select">Category</Label>
        <Select value={settings.category} onValueChange={(v) => set({ category: v })}>
          <SelectTrigger id="category-select" className="min-h-11 w-full sm:w-64">
            <span>{settings.category}</span>
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="custom-item">Custom item</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="custom-item"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="e.g. Almond milk"
            className="min-h-11 flex-1"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                addItem(settings.category, custom)
                setCustom('')
              }
            }}
          />
          <Button
            className="min-h-11 sm:w-auto"
            onClick={() => {
              addItem(settings.category, custom)
              setCustom('')
            }}
          >
            Add
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <Label>Quick add — {settings.category}</Label>
        <div className="flex flex-wrap gap-2">
          {(QUICK_ADD[settings.category] ?? []).map((item) => (
            <Badge
              key={item}
              variant="outline"
              className="cursor-pointer min-h-11 px-3 py-2 text-sm select-none"
              onClick={() => addItem(settings.category, item)}
            >
              {item}
            </Badge>
          ))}
        </div>
      </div>

      {totalItems > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="min-h-11 px-3 py-2">
              {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </Badge>
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy list
            </Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>
              Download .txt
            </Button>
            <TwoStepClear
              question="Clear the entire grocery list?"
              onErase={clearAll}
              confirmLabel="Clear"
              keepLabel="Keep"
            />
          </div>

          <div className="space-y-4">
            {CATEGORIES.map((cat) => {
              const catItems = items[cat] ?? []
              if (catItems.length === 0) return null
              return (
                <div key={cat} className="space-y-2">
                  <h3 className="text-sm font-medium">{cat}</h3>
                  <ul className="space-y-1">
                    {catItems.map((item) => (
                      <li key={item} className="flex items-center justify-between rounded-md border bg-background px-3 py-2">
                        <span className="text-sm">{item}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="min-h-11 min-w-11 p-0"
                          onClick={() => removeItem(cat, item)}
                          aria-label={`Remove ${item}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

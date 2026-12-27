'use client'

// Packing List Builder — create packing lists from trip templates,
// check items off with live progress, and download as text.
// All logic runs on-device; no data leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Plus, Trash2, Download, Copy, Check } from 'lucide-react'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { template: 'beach' }

const TEMPLATES: Record<string, { label: string; items: string[] }> = {
  beach: { label: 'Beach Trip', items: ['Swimsuit', 'Sunscreen SPF 30+', 'Sunglasses', 'Sun hat', 'Flip-flops', 'Beach towel', 'Water bottle', 'Portable speaker', 'Books or magazine', 'Snacks'] },
  business: { label: 'Business Trip', items: ['Laptop and charger', 'Phone charger', 'Notebook and pens', 'Business cards', 'Formal shirt', 'Dress pants', 'Comfortable shoes', 'Toiletry kit', 'Passport or ID', 'Meeting documents'] },
  hiking: { label: 'Hiking', items: ['Hiking boots', 'Trail map', 'Compass', 'Backpack', 'Water filter or tablets', 'Energy bars', 'First aid kit', 'Rain jacket', 'Headlamp', 'Whistle'] },
  festival: { label: 'Festival', items: ['Tent', 'Sleeping bag', 'Portable charger', 'Earplugs', 'Rain poncho', 'Comfortable shoes', 'Hat and sunglasses', 'Cash and cards', 'Water bottle', 'Hand sanitizer'] },
}

const SAMPLE_CUSTOM = ['Passport', 'Travel adapter', 'Snacks']

export function PackingListTool() {
  const [settings, set] = useToolSettings('packing-list', DEFAULTS)
  const [customItems, setCustomItems] = useState<string[]>(SAMPLE_CUSTOM)
  const [newItem, setNewItem] = useState('')
  const [checked, setChecked] = useState<Set<string>>(new Set())

  const templateItems = useMemo(() => TEMPLATES[settings.template]?.items ?? [], [settings.template])
  const allItems = useMemo(() => [...templateItems, ...customItems], [templateItems, customItems])

  const toggleItem = useCallback((item: string) => {
    setChecked(prev => {
      const next = new Set(prev)
      if (next.has(item)) next.delete(item)
      else next.add(item)
      return next
    })
  }, [])

  const addItem = useCallback(() => {
    const trimmed = newItem.trim()
    if (!trimmed) {
      toast.error('Enter an item name first.')
      return
    }
    setCustomItems(prev => [...prev, trimmed])
    setNewItem('')
  }, [newItem])

  const removeCustomItem = useCallback((item: string) => {
    setCustomItems(prev => prev.filter(i => i !== item))
    setChecked(prev => {
      const next = new Set(prev)
      next.delete(item)
      return next
    })
  }, [])

  const progress = allItems.length ? Math.round((checked.size / allItems.length) * 100) : 0

  const buildText = useCallback(() => {
    const title = TEMPLATES[settings.template]?.label ?? 'Packing List'
    const lines = [`${title} — Packing List`, '']
    allItems.forEach(item => {
      lines.push(`${checked.has(item) ? '[x]' : '[ ]'} ${item}`)
    })
    lines.push('', `Progress: ${checked.size}/${allItems.length} items packed`)
    return lines.join('\n')
  }, [allItems, checked, settings.template])

  const handleDownload = useCallback(() => {
    if (!allItems.length) {
      toast.error('Your list is empty — add some items first.')
      return
    }
    const blob = new Blob([buildText()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'packing-list.txt')
    toast.success('Packing list downloaded.')
  }, [allItems.length, buildText])

  const handleCopy = useCallback(async () => {
    if (!allItems.length) {
      toast.error('Your list is empty — add some items first.')
      return
    }
    const ok = await copyWithFeedback(buildText())
    if (ok) toast.success('List copied to clipboard.')
  }, [allItems.length, buildText])

  const handleTemplateChange = useCallback((value: string) => {
    set({ template: value })
    setChecked(new Set())
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your trip details never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="template-select">Trip template</Label>
        <Select value={settings.template} onValueChange={handleTemplateChange}>
          <SelectTrigger id="template-select" className="min-h-11 w-full sm:w-64">
            {TEMPLATES[settings.template]?.label}
          </SelectTrigger>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="new-item">Add custom item</Label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            id="new-item"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addItem() }}
            placeholder="e.g. Passport"
            className="min-h-11 flex-1"
          />
          <Button onClick={addItem} className="min-h-11 w-full sm:w-auto" aria-label="Add item">
            <Plus className="mr-2 h-4 w-4" /> Add
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Items</h3>
          <span className="text-xs text-muted-foreground">{checked.size}/{allItems.length} packed</span>
        </div>
        <Progress value={progress} className="h-2" aria-label="Packing progress" />
        <ul className="space-y-1 rounded-md border border-border bg-background p-3">
          {allItems.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-center gap-2">
              <Checkbox
                id={`item-${index}`}
                checked={checked.has(item)}
                onCheckedChange={() => toggleItem(item)}
                className="h-5 w-5"
              />
              <Label htmlFor={`item-${index}`} className={`flex-1 cursor-pointer text-sm ${checked.has(item) ? 'line-through text-muted-foreground' : ''}`}>
                {item}
              </Label>
              {index >= templateItems.length && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 h-11 w-11 p-0"
                  onClick={() => removeCustomItem(item)}
                  aria-label={`Remove ${item}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </li>
          ))}
          {allItems.length === 0 && (
            <li className="py-4 text-center text-sm text-muted-foreground">No items yet — add some above.</li>
          )}
        </ul>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" onClick={() => { setChecked(new Set()); toast.success('Progress reset.') }} className="min-h-11 flex-1 sm:flex-none">
          <Check className="mr-2 h-4 w-4" /> Reset
        </Button>
      </div>
    </div>
  )
}

'use client'

// Fridge Inventory Date Check — track items by shelf life, show status clocks,
// and export a reminder label or poster. Everything runs on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { defaultShelfLife: 7 }

interface Item {
  id: number
  name: string
  added: string // yyyy-mm-dd
  shelfDays: number
}

function daysUntil(item: Item): number {
  const added = new Date(item.added + 'T00:00:00')
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.round((added.getTime() - now.getTime()) / 86400000) + item.shelfDays
}

function statusOf(item: Item): 'fresh' | 'soon' | 'expired' {
  const d = daysUntil(item)
  if (d < 0) return 'expired'
  if (d <= 2) return 'soon'
  return 'fresh'
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function FridgeInventoryDateCheckTool() {
  const [settings, set] = useToolSettings('fridge-inventory-date-check', DEFAULTS)
  const [items, setItems] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [added, setAdded] = useState(formatDate(new Date()))
  const [shelfDays, setShelfDays] = useState(String(settings.defaultShelfLife))
  const [nextId, setNextId] = useState(1)

  const addItem = useCallback(() => {
    const trimmed = name.trim()
    const days = parseInt(shelfDays, 10)
    if (!trimmed) {
      toast.error('Enter an item name.')
      return
    }
    if (!added) {
      toast.error('Pick a date.')
      return
    }
    if (isNaN(days) || days < 0) {
      toast.error('Shelf life must be 0 or more days.')
      return
    }
    const shelf = days > 0 ? days : settings.defaultShelfLife
    setItems((prev) => [...prev, { id: nextId, name: trimmed, added, shelfDays: shelf }])
    setNextId((id) => id + 1)
    setName('')
    setShelfDays(String(settings.defaultShelfLife))
  }, [name, added, shelfDays, nextId, settings.defaultShelfLife])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id))
  }, [])

  const soonItems = items.filter((it) => statusOf(it) === 'soon').sort((a, b) => daysUntil(a) - daysUntil(b))

  const buildPoster = useCallback(async (labelOnly: boolean): Promise<Blob> => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const W = 1200
    const H = labelOnly ? 600 : 900
    canvas.width = W
    canvas.height = H
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 48px sans-serif'
    ctx.fillText(labelOnly ? 'Use soon!' : 'Fridge Inventory', 40, 70)
    ctx.font = '24px sans-serif'
    ctx.fillText(labelOnly ? 'These items expire within 48 hours.' : 'Status as of ' + formatDate(new Date()), 40, 110)

    if (labelOnly) {
      let y = 170
      soonItems.forEach((it) => {
        ctx.fillStyle = '#b91c1c'
        ctx.font = 'bold 28px sans-serif'
        ctx.fillText(it.name, 40, y)
        ctx.fillStyle = '#334155'
        ctx.font = '22px sans-serif'
        ctx.fillText('Expires ' + (daysUntil(it) <= 0 ? 'today' : 'in ' + daysUntil(it) + ' day(s)'), 40, y + 35)
        y += 80
      })
    } else {
      let y = 170
      items.forEach((it) => {
        const st = statusOf(it)
        ctx.fillStyle = st === 'fresh' ? '#15803d' : st === 'soon' ? '#b91c1c' : '#64748b'
        ctx.font = 'bold 26px sans-serif'
        ctx.fillText(it.name, 40, y)
        ctx.fillStyle = '#334155'
        ctx.font = '20px sans-serif'
        ctx.fillText('Added ' + it.added + ' · ' + it.shelfDays + ' days', 40, y + 32)
        ctx.fillText('Status: ' + (st === 'fresh' ? 'Fresh' : st === 'soon' ? 'Use soon' : 'Expired'), 40, y + 62)
        y += 100
      })
    }
    return new Promise((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
  }, [items, soonItems])

  const downloadPoster = useCallback(async () => {
    const blob = await buildPoster(false)
    downloadBlob(blob, 'fridge-inventory.png')
  }, [buildPoster])

  const downloadLabel = useCallback(async () => {
    if (soonItems.length === 0) {
      toast.info('No items expiring within 48 hours.')
      return
    }
    const blob = await buildPoster(true)
    downloadBlob(blob, 'fridge-reminder.png')
  }, [soonItems, buildPoster])

  const today = formatDate(new Date())

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your fridge list never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item name</Label>
          <Input id="item-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Milk" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="added-date">Added on</Label>
          <Input id="added-date" type="date" value={added} max={today} onChange={(e) => setAdded(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="shelf-days">Shelf life (days)</Label>
          <Input id="shelf-days" type="number" min="0" value={shelfDays} onChange={(e) => setShelfDays(e.target.value)} className="min-h-11" />
        </div>
        <div className="flex items-end">
          <Button onClick={addItem} className="min-h-11 w-full">Add item</Button>
        </div>
      </div>

      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((it) => {
            const st = statusOf(it)
            const d = daysUntil(it)
            return (
              <div key={it.id} className="flex flex-wrap items-center gap-3 rounded-md border p-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-4" style={{ borderColor: st === 'fresh' ? '#15803d' : st === 'soon' ? '#b91c1c' : '#64748b' }}>
                  <span className="text-xs font-bold">{st === 'fresh' ? 'OK' : st === 'soon' ? '!' : '✕'}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{it.name}</p>
                  <p className="text-sm text-muted-foreground">Added {it.added} · {it.shelfDays} days · {st === 'fresh' ? 'Fresh' : st === 'soon' ? 'Use soon' : 'Expired'}{d >= 0 ? ' · ' + d + ' day(s) left' : ''}</p>
                </div>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeItem(it.id)}>Remove</Button>
              </div>
            )
          })}
        </div>
      )}

      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">No items yet. Add your first fridge item above.</p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button onClick={downloadLabel} className="min-h-11">Download 48h reminder label</Button>
        <Button variant="outline" onClick={downloadPoster} className="min-h-11">Download PNG poster</Button>
      </div>

      {soonItems.length > 0 && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Expiring within 48 hours:</p>
          <ul className="mt-2 list-inside list-disc text-sm text-red-700">
            {soonItems.map((it) => (
              <li key={it.id}>{it.name} — {daysUntil(it) <= 0 ? 'today' : 'in ' + daysUntil(it) + ' day(s)'}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

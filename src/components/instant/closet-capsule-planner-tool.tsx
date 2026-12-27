'use client'

// Closet Capsule Planner — build a capsule wardrobe and generate outfits.
// Everything runs on-device; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { DownloadAllButton, PrivacyStrip, localYMD, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { target: 5 }

interface Item { id: string; name: string; category: string; color: string; season: string }

const CATEGORIES = ['tops', 'bottoms', 'shoes', 'accessories']
const SEASONS = ['spring', 'summer', 'fall', 'winter', 'all']
const COLORS = ['black', 'white', 'navy', 'gray', 'beige', 'olive', 'denim', 'red', 'other']

export function ClosetCapsulePlannerTool() {
  const [items, setItems] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [category, setCategory] = useState('tops')
  const [color, setColor] = useState('black')
  const [season, setSeason] = useState('all')
  const [settings, set] = useToolSettings('closet-capsule-planner', DEFAULTS)

  const addItem = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Give the item a name first.')
      return
    }
    setItems(prev => [...prev, { id: crypto.randomUUID(), name: trimmed, category, color, season }])
    setName('')
    toast.success(`Added ${trimmed}`)
  }, [name, category, color, season])

  const removeItem = useCallback((id: string) => {
    setItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const outfits = useMemo(() => {
    const tops = items.filter(i => i.category === 'tops')
    const bottoms = items.filter(i => i.category === 'bottoms')
    const shoes = items.filter(i => i.category === 'shoes')
    const acc = items.filter(i => i.category === 'accessories')
    const combos: string[][] = []
    for (const t of tops) {
      for (const b of bottoms) {
        for (const s of shoes) {
          const base = [t.name, b.name, s.name]
          if (acc.length > 0) {
            for (const a of acc) combos.push([...base, a.name])
          } else {
            combos.push(base)
          }
        }
      }
    }
    return combos.slice(0, settings.target)
  }, [items, settings.target])

  const planText = useMemo(() => {
    const header = `Capsule Wardrobe Plan — ${localYMD(new Date())}\n\n`
    const list = items.map(i => `- ${i.name} (${i.category}, ${i.color}, ${i.season})`).join('\n')
    const outfitLines = outfits.map((o, idx) => `${idx + 1}. ${o.join(' + ')}`).join('\n')
    return `${header}Items:\n${list || 'None yet'}\n\nOutfits (${outfits.length}):\n${outfitLines || 'Add items to generate outfits.'}`
  }, [items, outfits])

  const downloadImage = useCallback(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 400 + outfits.length * 30
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#111111'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('Capsule Wardrobe Plan', 40, 50)
    ctx.font = '16px sans-serif'
    ctx.fillText(localYMD(new Date()), 40, 80)
    ctx.fillText('Items:', 40, 120)
    items.forEach((i, idx) => {
      ctx.fillText(`- ${i.name} (${i.category}, ${i.color}, ${i.season})`, 40, 150 + idx * 20)
    })
    const yStart = 150 + items.length * 20 + 20
    ctx.fillText('Outfits:', 40, yStart)
    outfits.forEach((o, idx) => {
      ctx.fillText(`${idx + 1}. ${o.join(' + ')}`, 40, yStart + 30 + idx * 30)
    })
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, safeFilename('capsule-plan.png'))
    })
  }, [items, outfits])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All items and plans are processed in this tab — nothing is uploaded." />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="item-name">Item name</Label>
              <Input id="item-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. White tee" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="item-category" className="min-h-11">
                  <span>{category}</span>
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-color">Color</Label>
              <Select value={color} onValueChange={setColor}>
                <SelectTrigger id="item-color" className="min-h-11">
                  <span>{color}</span>
                </SelectTrigger>
                <SelectContent>
                  {COLORS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-season">Season</Label>
              <Select value={season} onValueChange={setSeason}>
                <SelectTrigger id="item-season" className="min-h-11">
                  <span>{season}</span>
                </SelectTrigger>
                <SelectContent>
                  {SEASONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">Add item</Button>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <Label htmlFor="target-count">Target outfits</Label>
        <Input id="target-count" type="number" min={1} max={50} value={settings.target} onChange={e => set({ target: Math.max(1, Math.min(50, Number(e.target.value) || 1)) })} className="min-h-11 w-32" />
      </div>

      {items.length > 0 ? (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <h3 className="font-semibold">Your items ({items.length})</h3>
            <ul className="space-y-2">
              {items.map(item => (
                <li key={item.id} className="flex flex-wrap items-center gap-2 rounded-md border p-3">
                  <span className="font-medium">{item.name}</span>
                  <Badge variant="secondary">{item.category}</Badge>
                  <Badge variant="outline">{item.color}</Badge>
                  <Badge variant="outline">{item.season}</Badge>
                  <Button variant="ghost" size="sm" className="min-h-11 ml-auto" onClick={() => removeItem(item.id)}>Remove</Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : (
        <p className="text-muted-foreground text-sm">Add at least one top, bottom, and pair of shoes to generate outfits.</p>
      )}

      {outfits.length > 0 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <h3 className="font-semibold">Mix & match board ({outfits.length} outfits)</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {outfits.map((outfit, idx) => (
                <div key={idx} className="rounded-md border p-3">
                  <p className="font-medium">Outfit {idx + 1}</p>
                  <p className="text-sm text-muted-foreground">{outfit.join(' + ')}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <DownloadAllButton files={[{ name: 'capsule-plan.txt', blob: new Blob([planText], { type: 'text/plain' }) }]} archiveName="capsule-plan.zip" />
        <Button variant="outline" className="min-h-11" onClick={downloadImage}>Download image</Button>
        <TwoStepClear question="Clear all items?" onErase={() => setItems([])} />
      </div>
    </div>
  )
}
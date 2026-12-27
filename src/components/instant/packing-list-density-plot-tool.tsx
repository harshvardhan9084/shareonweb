'use client'

// Packing Density Plot — turn a packing list into a bubble chart where bubble
// size reflects volume and color reflects priority. Density (weight÷volume)
// ranks the list. All rendering happens with the Canvas API in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {}

interface Item {
  name: string
  category: string
  weight: number
  volume: number
  priority: number
}

const CATEGORIES = ['Clothing', 'Electronics', 'Toiletries', 'Tools', 'Food', 'Other']

function svgFromItems(items: Item[]): string {
  const w = 600
  const h = 400
  const maxVol = Math.max(1, ...items.map(i => i.volume))
  const maxR = 70
  const cols = Math.ceil(Math.sqrt(items.length))
  const spacing = 80
  const cx = w / 2
  const cy = h / 2
  let circles = ''
  items.forEach((item, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = cx + (col - (cols - 1) / 2) * spacing
    const y = cy + (row - (items.length / cols - 1) / 2) * spacing
    const r = Math.max(8, (item.volume / maxVol) * maxR)
    const hue = (item.priority - 1) * 45
    const safeName = item.name.replace(/[<>&"]/g, '').slice(0, 12)
    circles += `<circle cx="${x}" cy="${y}" r="${r}" fill="hsla(${hue},70%,55%,0.7)" stroke="#333" stroke-width="1.5"/>`
    circles += `<text x="${x}" y="${y + r + 12}" text-anchor="middle" font-size="10" font-family="sans-serif" fill="#111">${safeName}</text>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="white"/>${circles}</svg>`
}

export function PackingListDensityPlotTool() {
  const [items, setItems] = useState<Item[]>([])
  const [name, setName] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [weight, setWeight] = useState('')
  const [volume, setVolume] = useState('')
  const [priority, setPriority] = useState(3)
  const [warnings, setWarnings] = useState<string[]>([])
  const [settings, set] = useToolSettings('packing-list-density-plot', DEFAULTS)

  const addItem = useCallback(() => {
    if (!name.trim()) {
      toast.error('Enter an item name.')
      return
    }
    const w = parseFloat(weight)
    const v = parseFloat(volume)
    const itemW = isNaN(w) ? 1 : w
    const itemV = isNaN(v) ? 1 : v
    const newWarnings: string[] = []
    if (isNaN(w)) newWarnings.push(`${name}: weight missing, defaulted to 1`)
    if (isNaN(v)) newWarnings.push(`${name}: volume missing, defaulted to 1`)
    setWarnings(prev => [...prev, ...newWarnings])
    setItems(prev => [...prev, { name: name.trim(), category, weight: itemW, volume: itemV, priority }])
    setName('')
    setWeight('')
    setVolume('')
  }, [name, category, weight, volume, priority])

  const sorted = [...items].sort((a, b) => (b.weight / b.volume) - (a.weight / a.volume))

  const downloadSvg = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one item first.')
      return
    }
    const svg = svgFromItems(items)
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, 'packing-density.svg')
  }, [items])

  const copySorted = useCallback(() => {
    if (sorted.length === 0) {
      toast.error('Add at least one item first.')
      return
    }
    const text = sorted.map(i => `${i.name}: ${(i.weight / i.volume).toFixed(2)} g/ml`).join('\n')
    copyWithFeedback(text)
  }, [sorted])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your list never leaves your device." />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item name</Label>
          <Input id="item-name" value={name} onChange={(e) => setName(e.target.value)} className="min-h-11" placeholder="e.g. Tent" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="item-category">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="item-category" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="item-weight">Weight (g)</Label>
          <Input id="item-weight" type="number" min="0" value={weight} onChange={(e) => setWeight(e.target.value)} className="min-h-11" placeholder="e.g. 2500" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="item-volume">Volume (ml)</Label>
          <Input id="item-volume" type="number" min="0" value={volume} onChange={(e) => setVolume(e.target.value)} className="min-h-11" placeholder="e.g. 5000" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="item-priority">Priority: {priority}</Label>
          <Slider id="item-priority" min={1} max={5} step={1} value={[priority]} onValueChange={(v) => setPriority(v[0])} />
        </div>
      </div>
      <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">Add item</Button>

      {warnings.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <p className="font-medium">Warnings:</p>
          <ul className="list-disc pl-4">
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className="rounded-md border p-4">
            <h3 className="mb-2 text-sm font-medium">Bubble chart (size = volume, color = priority)</h3>
            <img src={`data:image/svg+xml;base64,${btoa(svgFromItems(items))}`} alt="Packing density bubble chart" className="w-full max-w-[600px]" />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSvg}>Download SVG</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copySorted}>Copy sorted list</Button>
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Sorted by density (weight ÷ volume)</h3>
            <ol className="list-decimal pl-5 space-y-1">
              {sorted.map(item => (
                <li key={`${item.name}-${item.weight}-${item.volume}`} className="text-sm">
                  {item.name} — {(item.weight / item.volume).toFixed(2)} g/ml <span className="text-muted-foreground">({item.category}, priority {item.priority})</span>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </div>
  )
}

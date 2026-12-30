'use client'

// Fridge Space Planner — map fridge shelves, assign per-person zones,
// and see used vs available volume. All rendering and math happen in the
// browser via Canvas and SVG; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  unit: 'cm',
  shelves: [
    { id: 's1', label: 'Shelf 1', width: 60, depth: 40, height: 15 },
    { id: 's2', label: 'Shelf 2', width: 60, depth: 40, height: 25 },
  ],
  zones: [
    { id: 'z1', person: 'Alex', shelfId: 's1', x: 0, y: 0, w: 30, h: 15, color: '#3b82f6' },
    { id: 'z2', person: 'Sam', shelfId: 's2', x: 10, y: 5, w: 25, h: 15, color: '#22c55e' },
  ],
}

interface FridgeZone {
  id: string
  person: string
  shelfId: string
  x: number
  y: number
  w: number
  h: number
  color: string
}

export function SharedFridgeSpacePlannerTool() {
  const [settings, set] = useToolSettings('shared-fridge-space-planner', DEFAULTS)
  const [selectedShelf, setSelectedShelf] = useState(settings.shelves[0]?.id ?? '')
  const [newPerson, setNewPerson] = useState('')
  const [newZone, setNewZone] = useState({ shelfId: settings.shelves[0]?.id ?? '', x: 0, y: 0, w: 20, h: 10, color: '#ef4444' })

  const unitLabel = settings.unit === 'cm' ? 'cm' : 'in'

  const shelfById = useCallback((id: string) => settings.shelves.find(s => s.id === id), [settings.shelves])

  const volumeOf = useCallback((s: { width: number; depth: number; height: number }) => {
    return s.width * s.depth * s.height
  }, [])

  const zoneVolume = useCallback((z: { shelfId: string; x: number; y: number; w: number; h: number }) => {
    const shelf = shelfById(z.shelfId)
    if (!shelf) return 0
    return z.w * z.h * shelf.depth
  }, [shelfById])

  const overlaps = useMemo(() => {
    const list: Array<[string, string]> = []
    const byShelf = new Map<string, FridgeZone[]>()
    settings.zones.forEach(z => {
      if (!byShelf.has(z.shelfId)) byShelf.set(z.shelfId, [])
      byShelf.get(z.shelfId)!.push(z)
    })
    byShelf.forEach(zones => {
      for (let i = 0; i < zones.length; i++) {
        for (let j = i + 1; j < zones.length; j++) {
          const a = zones[i], b = zones[j]
          const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
          const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
          if (overlapX > 0 && overlapY > 0) list.push([a.person, b.person])
        }
      }
    })
    return list
  }, [settings.zones])

  const totalUsed = useMemo(() => settings.zones.reduce((sum, z) => sum + zoneVolume(z), 0), [settings.zones, zoneVolume])
  const totalAvailable = useMemo(() => settings.shelves.reduce((sum, s) => sum + volumeOf(s), 0), [settings.shelves, volumeOf])

  const addZone = useCallback(() => {
    const person = newPerson.trim()
    if (!person) {
      toast.error('Enter a person name.')
      return
    }
    const shelf = shelfById(newZone.shelfId)
    if (!shelf) {
      toast.error('Pick a shelf.')
      return
    }
    if (newZone.w <= 0 || newZone.h <= 0 || newZone.x < 0 || newZone.y < 0 || newZone.x + newZone.w > shelf.width || newZone.y + newZone.h > shelf.height) {
      toast.error('Zone is outside the shelf bounds.')
      return
    }
    const id = 'z' + Date.now()
    set({ zones: [...settings.zones, { ...newZone, id, person }] })
    setNewPerson('')
    toast.success('Zone added.')
  }, [newPerson, newZone, settings.zones, shelfById, set])

  const addShelf = useCallback(() => {
    const id = 's' + Date.now()
    const shelf = { id, label: `Shelf ${settings.shelves.length + 1}`, width: 60, depth: 40, height: 20 }
    set({ shelves: [...settings.shelves, shelf] })
    setSelectedShelf(id)
    toast.success('Shelf added.')
  }, [settings.shelves, set])

  const exportPng = useCallback(() => {
    const svg = document.getElementById('fridge-plan-svg')
    if (!svg) return
    const xml = new XMLSerializer().serializeToString(svg)
    const svg64 = btoa(unescape(encodeURIComponent(xml)))
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = 600
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, 800, 600)
      canvas.toBlob(blob => {
        if (!blob) return
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'fridge-plan.png'
        a.click()
        URL.revokeObjectURL(a.href)
        toast.success('PNG downloaded.')
      }, 'image/png')
    }
    img.src = 'data:image/svg+xml;base64,' + svg64
  }, [])

  const copyTsv = useCallback(() => {
    const header = ['Zone', 'Person', 'Shelf', 'Width', 'Depth', 'Height', 'Volume']
    const rows = settings.zones.map(z => {
      const shelf = shelfById(z.shelfId)
      return [z.id, z.person, shelf?.label ?? '', String(z.w), String(z.h), String(shelf?.depth ?? 0), String(zoneVolume(z))]
    })
    const tsv = [header, ...rows].map(r => r.join('\t')).join('\n')
    copyWithFeedback(tsv)
  }, [settings.zones, shelfById, zoneVolume])

  const svgWidth = 600
  const svgHeight = 400

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No shelf data leaves your device." />
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Units</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit-select" className="min-h-11 w-32">
              <span>{settings.unit}</span>
            </SelectTrigger>
          </Select>
        </div>
        <Button onClick={addShelf} variant="outline" className="min-h-11">Add Shelf</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shelf-select">Shelf</Label>
            <Select value={selectedShelf} onValueChange={setSelectedShelf}>
              <SelectTrigger id="shelf-select" className="min-h-11">
                <span>{shelfById(selectedShelf)?.label ?? 'Pick a shelf'}</span>
              </SelectTrigger>
            </Select>
          </div>

          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-3 text-sm font-medium">Zone</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="person-input">Person</Label>
                <Input id="person-input" value={newPerson} onChange={(e) => setNewPerson(e.target.value)} placeholder="Name" className="min-h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zone-width">Width ({unitLabel})</Label>
                <Input id="zone-width" type="number" min="1" value={String(newZone.w)} onChange={(e) => setNewZone({ ...newZone, w: Number(e.target.value) })} className="min-h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zone-height">Height ({unitLabel})</Label>
                <Input id="zone-height" type="number" min="1" value={String(newZone.h)} onChange={(e) => setNewZone({ ...newZone, h: Number(e.target.value) })} className="min-h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zone-x">X ({unitLabel})</Label>
                <Input id="zone-x" type="number" min="0" value={String(newZone.x)} onChange={(e) => setNewZone({ ...newZone, x: Number(e.target.value) })} className="min-h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zone-y">Y ({unitLabel})</Label>
                <Input id="zone-y" type="number" min="0" value={String(newZone.y)} onChange={(e) => setNewZone({ ...newZone, y: Number(e.target.value) })} className="min-h-11" />
              </div>
            </div>
            <Button onClick={addZone} className="mt-4 min-h-11 w-full">Add Zone</Button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-2 text-sm font-medium">Plan</h3>
            <svg id="fridge-plan-svg" viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full rounded-md border border-border bg-background">
              {settings.shelves.map((shelf, idx) => {
                const scaleX = svgWidth / Math.max(shelf.width, 1)
                const scaleY = svgHeight / Math.max(shelf.height, 1)
                const scale = Math.min(scaleX, scaleY)
                const offsetX = (svgWidth - shelf.width * scale) / 2
                const offsetY = (svgHeight - shelf.height * scale) / 2
                const shelfZones = settings.zones.filter(z => z.shelfId === shelf.id)
                return (
                  <g key={shelf.id}>
                    <rect x={offsetX} y={offsetY} width={shelf.width * scale} height={shelf.height * scale} fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
                    <text x={offsetX + 5} y={offsetY + 16} fontSize="12" fill="#64748b">{shelf.label}</text>
                    {shelfZones.map(z => (
                      <rect key={z.id} x={offsetX + z.x * scale} y={offsetY + z.y * scale} width={z.w * scale} height={z.h * scale} fill={z.color} fillOpacity="0.5" stroke={z.color} strokeWidth="2" rx="4" />
                    ))}
                  </g>
                )
              })}
            </svg>
            {overlaps.length > 0 && (
              <div className="mt-3 rounded-md bg-red-500/10 p-3 text-sm text-red-600">
                Warning: overlapping zones — {overlaps.map(([a, b]) => `${a} & ${b}`).join(', ')}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPng} className="min-h-11">Export PNG</Button>
            <Button onClick={copyTsv} variant="outline" className="min-h-11">Copy TSV</Button>
          </div>

          <div className="rounded-lg border border-border p-4">
            <h3 className="mb-2 text-sm font-medium">Volume Summary</h3>
            <p className="text-sm">
              Used: <strong>{totalUsed.toFixed(0)}</strong> cubic {unitLabel} of{' '}
              <strong>{totalAvailable.toFixed(0)}</strong> available
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

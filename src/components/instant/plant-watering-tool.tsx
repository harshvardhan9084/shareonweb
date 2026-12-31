'use client'

// Plant Watering Tracker — keeps a per-plant watering schedule with due dates
// and overdue alerts. All data lives in this browser via localStorage.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { Droplets, Plus, Trash2, Download } from 'lucide-react'

const DEFAULTS = { intervalDays: 7 }

interface Plant {
  id: string
  name: string
  interval: number
  lastWatered: string // YYYY-MM-DD
}

function daysBetween(a: string, b: string): number {
  const da = new Date(a + 'T00:00:00')
  const db = new Date(b + 'T00:00:00')
  return Math.round((db.getTime() - da.getTime()) / 86400000)
}

function todayStr(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function loadPlants(): Plant[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem('plant-watering-plants')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((p): p is Plant => p && typeof p.id === 'string' && typeof p.name === 'string' && typeof p.interval === 'number' && typeof p.lastWatered === 'string')
  } catch {
    return []
  }
}

export function PlantWateringTool() {
  const [plants, setPlants] = useState<Plant[]>(loadPlants)
  const [name, setName] = useState('')
  const [settings, set] = useToolSettings('plant-watering', DEFAULTS)

  useEffect(() => {
    localStorage.setItem('plant-watering-plants', JSON.stringify(plants))
  }, [plants])

  const addPlant = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a plant name first.')
      return
    }
    const plant: Plant = {
      id: crypto.randomUUID(),
      name: trimmed,
      interval: settings.intervalDays,
      lastWatered: todayStr(),
    }
    setPlants(prev => [...prev, plant])
    setName('')
    toast.success(`${trimmed} added to your schedule.`)
  }, [name, settings.intervalDays])

  const waterPlant = useCallback((id: string) => {
    setPlants(prev => prev.map(p => p.id === id ? { ...p, lastWatered: todayStr() } : p))
    toast.success('Watered — countdown reset.')
  }, [])

  const removePlant = useCallback((id: string) => {
    setPlants(prev => prev.filter(p => p.id !== id))
  }, [])

  const exportData = useCallback(() => {
    const data = JSON.stringify(plants, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    downloadBlob(blob, 'plant-watering-schedule.json')
  }, [plants])

  const today = todayStr()

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your plant data is stored only in this browser's local storage — nothing is uploaded." />

      <div className="rounded-lg border border-border p-4 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="plant-name">Plant name</Label>
          <Input
            id="plant-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Monstera"
            className="min-h-11"
            onKeyDown={(e) => { if (e.key === 'Enter') addPlant() }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="interval-select">Water every</Label>
          <Select
            value={String(settings.intervalDays)}
            onValueChange={(v) => set({ intervalDays: Number(v) })}
          >
            <SelectTrigger id="interval-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">3 days</SelectItem>
              <SelectItem value="7">7 days</SelectItem>
              <SelectItem value="10">10 days</SelectItem>
              <SelectItem value="14">14 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={addPlant} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add plant
        </Button>
      </div>

      {plants.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center">
          <Droplets className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">No plants yet. Add your first one above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {plants.map(plant => {
            const daysSince = daysBetween(plant.lastWatered, today)
            const daysLeft = plant.interval - daysSince
            const overdue = daysLeft < 0
            const dueToday = daysLeft === 0
            return (
              <div key={plant.id} className={`rounded-lg border p-4 ${overdue ? 'border-red-300 bg-red-50/50' : 'border-border'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium break-words">{plant.name}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {overdue ? (
                        <span className="text-red-600 font-medium flex items-center gap-1">
                          Overdue by {Math.abs(daysLeft)} day{Math.abs(daysLeft) === 1 ? '' : 's'}
                        </span>
                      ) : dueToday ? (
                        <span className="text-amber-600 font-medium flex items-center gap-1">
                          Due today
                        </span>
                      ) : (
                        <span>Water in {daysLeft} day{daysLeft === 1 ? '' : 's'}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Last watered: {plant.lastWatered}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button variant="outline" size="sm" className="min-h-11" onClick={() => waterPlant(plant.id)}>
                      <Droplets className="mr-1 h-4 w-4" /> Watered
                    </Button>
                    <Button variant="ghost" size="sm" className="min-h-11 text-muted-foreground" onClick={() => removePlant(plant.id)}>
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Remove {plant.name}</span>
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={exportData}>
              <Download className="mr-2 h-4 w-4" /> Export JSON
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

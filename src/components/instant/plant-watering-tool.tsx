'use client'

// Plant Watering Tracker — keeps a list of plants with watering intervals,
// computes next-due dates, highlights overdue plants, and persists everything
// locally in this browser. No data ever leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Plus, Droplets, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Plant {
  id: string
  name: string
  intervalDays: number
  lastWatered: string // YYYY-MM-DD
}

export function PlantWateringTool() {
  const [plants, setPlants] = useToolSettings<Plant[]>('plant-watering-settings-v1', [])
  const [name, setName] = useState('')
  const [interval, setInterval] = useState('7')

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const addPlant = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a plant name first.')
      return
    }
    if (trimmed.length > 60) {
      toast.error('Plant name is too long (max 60 characters).')
      return
    }
    const days = parseInt(interval, 10)
    if (!days || days < 1 || days > 365) {
      toast.error('Interval must be between 1 and 365 days.')
      return
    }
    const newPlant: Plant = {
      id: crypto.randomUUID(),
      name: trimmed,
      intervalDays: days,
      lastWatered: today.toISOString().slice(0, 10),
    }
    setPlants([...plants, newPlant])
    setName('')
    setInterval('7')
    toast.success(`${trimmed} added to your schedule.`)
  }, [name, interval, plants, setPlants, today])

  const markWatered = useCallback(
    (id: string) => {
      setPlants(
        plants.map((p) =>
          p.id === id ? { ...p, lastWatered: today.toISOString().slice(0, 10) } : p
        )
      )
      toast.success('Watering recorded.')
    },
    [plants, setPlants, today]
  )

  const removePlant = useCallback(
    (id: string) => {
      setPlants(plants.filter((p) => p.id !== id))
      toast.success('Plant removed.')
    },
    [plants, setPlants]
  )

  const rows = useMemo(() => {
    return plants
      .map((p) => {
        const last = new Date(p.lastWatered + 'T00:00:00')
        const due = new Date(last)
        due.setDate(last.getDate() + p.intervalDays)
        const diffDays = Math.floor((due.getTime() - today.getTime()) / 86400000)
        return { ...p, due, diffDays }
      })
      .sort((a, b) => a.diffDays - b.diffDays)
  }, [plants, today])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-3 sm:grid-cols-[1fr_100px_auto]">
        <div className="space-y-2">
          <Label htmlFor="plant-name">Plant name</Label>
          <Input
            id="plant-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Monstera"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="interval">Days between watering</Label>
          <Input
            id="interval"
            type="number"
            min={1}
            max={365}
            value={interval}
            onChange={(e) => setInterval(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="flex items-end">
          <Button onClick={addPlant} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add plant
          </Button>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No plants yet. Add one above to start tracking.
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((p) => {
            const overdue = p.diffDays < 0
            const dueToday = p.diffDays === 0
            return (
              <div
                key={p.id}
                className={`flex flex-wrap items-center gap-2 rounded-md border p-3 ${
                  overdue ? 'border-red-300 bg-red-50' : dueToday ? 'border-amber-300 bg-amber-50' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {overdue
                      ? `Overdue by ${Math.abs(p.diffDays)} day${Math.abs(p.diffDays) === 1 ? '' : 's'}`
                      : dueToday
                        ? 'Due today'
                        : `Due in ${p.diffDays} day${p.diffDays === 1 ? '' : 's'}`}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => markWatered(p.id)}
                >
                  <Droplets className="mr-2 h-4 w-4" /> Watered
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => removePlant(p.id)}
                  aria-label={`Remove ${p.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

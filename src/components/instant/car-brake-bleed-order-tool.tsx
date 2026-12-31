'use client'

// Brake Bleed Order — generates the recommended brake-bleed sequence based on
// drive side, engine placement, and ABS routing. Everything is computed locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  drive: 'lhd',
  engine: 'front',
  abs: 'no'
}

interface Corner {
  id: string
  label: string
}

const CORNERS: Corner[] = [
  { id: 'lf', label: 'Left Front' },
  { id: 'rf', label: 'Right Front' },
  { id: 'rr', label: 'Right Rear' },
  { id: 'lr', label: 'Left Rear' }
]

function getOrder(drive: string, engine: string, abs: string): string[] {
  if (abs === 'yes') {
    return ['lf', 'rf', 'rr', 'lr']
  }
  if (drive === 'lhd') {
    return engine === 'front' ? ['rr', 'lr', 'rf', 'lf'] : ['lf', 'rf', 'lr', 'rr']
  }
  return engine === 'front' ? ['lr', 'rr', 'lf', 'rf'] : ['rf', 'lf', 'rr', 'lr']
}

function CornerPos({ id, order, done, onToggle }: { id: string; order: number; done: boolean; onToggle: () => void }) {
  const pos: Record<string, string> = {
    lf: 'top-6 left-4',
    rf: 'top-6 right-4',
    lr: 'bottom-6 left-4',
    rr: 'bottom-6 right-4'
  }
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`absolute ${pos[id]} flex h-11 w-11 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors ${
        done ? 'border-green-500 bg-green-500 text-white' : 'border-border bg-background hover:bg-muted'
      }`}
      aria-label={`${id} corner, order ${order}, ${done ? 'done' : 'pending'}`}
    >
      {done ? '✓' : order}
    </button>
  )
}

export function CarBrakeBleedOrderTool() {
  const [settings, set] = useToolSettings('car-brake-bleed-order', DEFAULTS)
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({})

  const order = useCallback(() => getOrder(settings.drive, settings.engine, settings.abs), [settings])
  const currentOrder = order()

  const toggleDone = useCallback((id: string) => {
    setDoneMap((prev) => ({ ...prev, [id]: !prev[id] }))
  }, [])

  const exportText = useCallback(() => {
    const lines = currentOrder.map((id, i) => {
      const corner = CORNERS.find((c) => c.id === id)!
      return `${i + 1}. ${corner.label}`
    })
    const blob = new Blob([`Brake Bleed Order\n${lines.join('\n')}`], { type: 'text/plain' })
    downloadBlob(blob, 'brake-bleed-order.txt')
  }, [currentOrder])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent to any server." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Drive side</Label>
          <Select value={settings.drive} onValueChange={(v) => set({ drive: v })}>
            <SelectTrigger id="drive" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lhd">Left-hand drive</SelectItem>
              <SelectItem value="rhd">Right-hand drive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Engine placement</Label>
          <Select value={settings.engine} onValueChange={(v) => set({ engine: v })}>
            <SelectTrigger id="engine" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="front">Front</SelectItem>
              <SelectItem value="rear">Rear</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>ABS module</Label>
          <Select value={settings.abs} onValueChange={(v) => set({ abs: v })}>
            <SelectTrigger id="abs" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="no">Not fitted</SelectItem>
              <SelectItem value="yes">Fitted</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-muted/30 p-6">
        <div className="relative mx-auto aspect-[2/1] w-full max-w-md rounded-lg border-2 border-border bg-background">
          <div className="absolute left-1/2 top-4 h-10 w-24 -translate-x-1/2 rounded-sm border border-border" />
          <div className="absolute bottom-4 left-1/2 h-8 w-20 -translate-x-1/2 rounded-sm border border-border" />
          {currentOrder.map((id, i) => (
            <CornerPos key={id} id={id} order={i + 1} done={!!doneMap[id]} onToggle={() => toggleDone(id)} />
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {currentOrder.map((id, i) => {
          const corner = CORNERS.find((c) => c.id === id)!
          return (
            <div key={id} className="flex items-center gap-3 rounded-md border border-border p-3">
              <Checkbox
                id={`check-${id}`}
                checked={!!doneMap[id]}
                onCheckedChange={() => toggleDone(id)}
              />
              <Label htmlFor={`check-${id}`} className="flex-1 cursor-pointer text-sm">
                <span className="font-semibold">{i + 1}.</span> {corner.label}
              </Label>
            </div>
          )
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={exportText} className="min-h-11 flex-1">
          Export as text
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={() => copyWithFeedback(currentOrder.map((id, i) => `${i + 1}. ${CORNERS.find((c) => c.id === id)!.label}`).join('\n'))}
        >
          Copy list
        </Button>
      </div>
    </div>
  )
}

'use client'

// Seating Chart Generator — builds a draggable, shuffleable classroom seating chart
// from a student list and exports it as a PNG. All rendering happens on-device
// with the Canvas API; no data ever leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { layout: 'rows' }
const LAYOUTS = { rows: 'Rows', groups: 'Groups', u: 'U-shape' }
const CARD_W = 96
const CARD_H = 48
const GAP = 12
const MAX_NAMES = 200

export function ClassSeatingChartGeneratorTool() {
  const [names, setNames] = useState('')
  const [seats, setSeats] = useState<{ id: number; name: string; x: number; y: number }[]>([])
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [settings, set] = useToolSettings('class-seating-chart-generator', DEFAULTS)

  const buildSeats = useCallback((nameList: string[], layout: string) => {
    const students = nameList.slice(0, MAX_NAMES)
    if (!students.length) return []
    const cols = layout === 'groups' ? 3 : layout === 'u' ? 5 : 4
    const rows = Math.ceil(students.length / cols)
    const w = cols * (CARD_W + GAP) - GAP
    const h = rows * (CARD_H + GAP) - GAP
    return students.map((name, i) => {
      let r = Math.floor(i / cols)
      let c = i % cols
      if (layout === 'u') {
        if (r === 0) {
          c = i
          r = 0
        } else if (c === cols - 1) {
          r = rows - 1 - (i - cols)
          c = cols - 1
        } else {
          r = rows - 1
        }
      }
      return { id: i, name, x: c * (CARD_W + GAP), y: r * (CARD_H + GAP) }
    })
  }, [])

  const generate = useCallback(() => {
    const students = names.split('\n').map((s) => s.trim()).filter(Boolean)
    if (!students.length) {
      toast.error('Enter at least one student name.')
      setSeats([])
      return
    }
    if (students.length > MAX_NAMES) {
      toast.warning(`Showing first ${MAX_NAMES} names.`)
    }
    setSeats(buildSeats(students, settings.layout))
  }, [names, settings.layout, buildSeats])

  const shuffle = useCallback(() => {
    if (!seats.length) return
    const shuffled = [...seats]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    setSeats(buildSeats(shuffled.map((s) => s.name), settings.layout))
  }, [seats, settings.layout, buildSeats])

  const handleDragStart = (e: React.DragEvent, id: number) => {
    setDraggingId(id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(id))
  }

  const handleDrop = (e: React.DragEvent, targetId: number) => {
    e.preventDefault()
    const sourceId = Number(e.dataTransfer.getData('text/plain'))
    if (sourceId === targetId) return
    setSeats((prev) =>
      prev.map((s) =>
        s.id === sourceId ? { ...s, x: prev.find((t) => t.id === targetId)!.x, y: prev.find((t) => t.id === targetId)!.y } :
        s.id === targetId ? { ...s, x: prev.find((t) => t.id === sourceId)!.x, y: prev.find((t) => t.id === sourceId)!.y } :
        s
      )
    )
    setDraggingId(null)
  }

  const exportPng = useCallback(() => {
    if (!seats.length) {
      toast.error('Generate a chart first.')
      return
    }
    const padding = 40
    const maxX = Math.max(...seats.map((s) => s.x + CARD_W))
    const maxY = Math.max(...seats.map((s) => s.y + CARD_H))
    const canvas = document.createElement('canvas')
    canvas.width = maxX + padding * 2
    canvas.height = maxY + padding * 2
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#18181b'
    ctx.font = 'bold 16px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText('Class Seating Chart', padding, 28)
    seats.forEach((s) => {
      ctx.fillStyle = '#f4f4f5'
      ctx.strokeStyle = '#d4d4d8'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.roundRect(s.x + padding, s.y + padding + 20, CARD_W, CARD_H, 6)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#18181b'
      ctx.font = '12px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(s.name, s.x + padding + CARD_W / 2, s.y + padding + 20 + CARD_H / 2 + 4)
    })
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('seating-chart', 'png'))
    }, 'image/png')
  }, [seats])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No student data is uploaded anywhere." />
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="student-names">Student names (one per line)</Label>
            <Textarea id="student-names" value={names} onChange={(e) => setNames(e.target.value)} placeholder={'Alice\nBob\nCharlie'} className="min-h-32" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="layout-select">Classroom layout</Label>
            <Select value={settings.layout} onValueChange={(v) => set({ layout: v })}>
              <SelectTrigger id="layout-select" className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LAYOUTS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={generate} className="min-h-11">Generate</Button>
            <Button onClick={shuffle} variant="outline" className="min-h-11" disabled={!seats.length}>Shuffle</Button>
            <Button onClick={exportPng} variant="outline" className="min-h-11" disabled={!seats.length}>Export PNG</Button>
          </div>
          <TwoStepClear
            question="Clear all entered names and the chart?"
            onErase={() => { setNames(''); setSeats([]) }}
          />
        </div>
        <div className="min-h-64 overflow-auto rounded-md border bg-background p-4">
          {seats.length ? (
            <div className="relative" style={{ width: Math.max(...seats.map((s) => s.x + CARD_W)) + 24, height: Math.max(...seats.map((s) => s.y + CARD_H)) + 24 }}>
              {seats.map((seat) => (
                <div
                  key={seat.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, seat.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, seat.id)}
                  className={cn('absolute flex items-center justify-center rounded-md border bg-muted px-2 text-center text-xs font-medium shadow-sm transition-shadow hover:shadow-md cursor-grab select-none', draggingId === seat.id && 'opacity-50')}
                  style={{ left: seat.x, top: seat.y, width: CARD_W, height: CARD_H }}
                >
                  {seat.name}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
              Enter names and click Generate to build your chart.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

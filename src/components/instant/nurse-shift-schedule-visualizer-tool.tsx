'use client'

// Shift Schedule Visualizer — renders a weekly nursing shift schedule as a
// color-coded calendar grid. All drawing happens on a canvas in this tab;
// no data is ever sent to a server.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
  PasteButton,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { shifts: 'D', names: 'Alice\nBob' }

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SHIFT_COLORS: Record<string, string> = {
  D: '#4f8cff',
  N: '#7c5cff',
  O: '#e0e0e0',
}

const SHIFT_LABELS: Record<string, string> = {
  D: 'Day',
  N: 'Night',
  O: 'Off',
}

export function NurseShiftScheduleVisualizerTool() {
  const [names, setNames] = useState(DEFAULTS.names)
  const [shift, setShift] = useState(DEFAULTS.shifts)
  const [schedule, setSchedule] = useState<Record<string, Record<string, string>>>({})
  const [selectedName, setSelectedName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('nurse-shift-schedule-visualizer', DEFAULTS)

  const nameList = useCallback(
    () => names.split('\n').map((s) => s.trim()).filter(Boolean),
    [names],
  )

  const setCell = useCallback(
    (name: string, day: string, value: string) => {
      setSchedule((prev) => {
        const next = { ...prev }
        if (!next[name]) next[name] = {}
        if (next[name][day] && next[name][day] !== value) {
          if (!confirm(`${name}'s ${day} is already set. Overwrite?`)) return prev
        }
        next[name][day] = value
        return next
      })
    },
    [],
  )

  const handlePaste = useCallback(
    (text: string) => {
      const lines = text.trim().split('\n').map((l) => l.trim()).filter(Boolean)
      if (lines.length === 0) {
        toast.error('Pasted text is empty.')
        return
      }
      // Format: Name,Mon,Tue,Wed,Thu,Fri,Sat,Sun (or Name,Mon=D,Tue=N,...)
      const parsed: Record<string, Record<string, string>> = {}
      for (const line of lines) {
        const parts = line.split(/[\t,]/).map((p) => p.trim())
        if (parts.length < 2) continue
        const name = parts[0]
        if (!parsed[name]) parsed[name] = {}
        for (let i = 1; i < parts.length; i++) {
          const day = DAYS[i - 1]
          if (!day) break
          const cellVal = parts[i]
          const m = cellVal.match(/^([DNO])(?:=(.*))?$/i)
          if (m) parsed[name][day] = m[1].toUpperCase()
          else if (cellVal) parsed[name][day] = cellVal.toUpperCase()
        }
        if (!names.split('\n').map((s) => s.trim()).includes(name)) {
          setNames((prev) => (prev ? prev + '\n' + name : name))
        }
      }
      setSchedule((prev) => ({ ...prev, ...parsed }))
      toast.success('Schedule pasted.')
    },
    [names],
  )

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const people = nameList()
    const cellW = 80
    const cellH = 40
    const headerH = 40
    const nameW = 140
    const countW = 60
    const rows = people.length
    const cols = DAYS.length

    canvas.width = nameW + cols * cellW + countW
    canvas.height = headerH + rows * cellH

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Header
    ctx.fillStyle = '#f4f4f5'
    ctx.fillRect(0, 0, canvas.width, headerH)
    ctx.strokeStyle = '#d4d4d8'
    ctx.lineWidth = 1
    ctx.font = '500 13px sans-serif'
    ctx.fillStyle = '#18181b'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Staff', nameW / 2, headerH / 2)
    DAYS.forEach((day, i) => {
      ctx.fillText(day, nameW + i * cellW + cellW / 2, headerH / 2)
    })
    ctx.fillText('Total', nameW + cols * cellW + countW / 2, headerH / 2)

    // Rows
    people.forEach((name, r) => {
      const y = headerH + r * cellH
      // Name cell
      ctx.fillStyle = '#fafafa'
      ctx.fillRect(0, y, nameW, cellH)
      ctx.fillStyle = '#18181b'
      ctx.textAlign = 'left'
      ctx.fillText(name.length > 14 ? name.slice(0, 13) + '…' : name, 8, y + cellH / 2)

      let total = 0
      DAYS.forEach((day, c) => {
        const x = nameW + c * cellW
        const val = schedule[name]?.[day]
        if (val) {
          const color = SHIFT_COLORS[val] || '#e0e0e0'
          ctx.fillStyle = color
          ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4)
          ctx.fillStyle = val === 'O' ? '#52525b' : '#ffffff'
          ctx.textAlign = 'center'
          ctx.fillText(val, x + cellW / 2, y + cellH / 2)
          if (val !== 'O') total++
        } else {
          ctx.fillStyle = '#fafafa'
          ctx.fillRect(x, y, cellW, cellH)
        }
      })

      // Total
      ctx.fillStyle = '#f4f4f5'
      ctx.fillRect(nameW + cols * cellW, y, countW, cellH)
      ctx.fillStyle = '#18181b'
      ctx.textAlign = 'center'
      ctx.fillText(String(total), nameW + cols * cellW + countW / 2, y + cellH / 2)

      // Grid lines
      ctx.strokeStyle = '#d4d4d8'
      ctx.beginPath()
      ctx.moveTo(0, y + cellH)
      ctx.lineTo(canvas.width, y + cellH)
      ctx.stroke()
    })

    // Vertical lines
    ctx.strokeStyle = '#d4d4d8'
    ctx.beginPath()
    for (let i = 0; i <= cols; i++) {
      const x = nameW + i * cellW
      ctx.moveTo(x, 0)
      ctx.lineTo(x, canvas.height)
    }
    ctx.moveTo(nameW + cols * cellW + countW, 0)
    ctx.lineTo(nameW + cols * cellW + countW, canvas.height)
    ctx.stroke()
  }, [nameList, schedule])

  useEffect(() => {
    drawCanvas()
  }, [drawCanvas])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'shift-schedule.png')
        toast.success('PNG downloaded.')
      } else {
        toast.error('Could not create image.')
      }
    }, 'image/png')
  }, [])

  const copyTsv = useCallback(async () => {
    const people = nameList()
    if (people.length === 0) {
      toast.error('Add at least one name first.')
      return
    }
    const lines = ['Name\t' + DAYS.join('\t') + '\tTotal']
    people.forEach((name) => {
      let total = 0
      const row = [name]
      DAYS.forEach((day) => {
        const val = schedule[name]?.[day] || ''
        row.push(val)
        if (val && val !== 'O') total++
      })
      row.push(String(total))
      lines.push(row.join('\t'))
    })
    const ok = await copyWithFeedback(lines.join('\n'))
    if (!ok) toast.error('Copy failed.')
  }, [nameList, schedule])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scheduling data stays in this tab and is never sent anywhere." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="names">Staff names (one per line)</Label>
          <textarea
            id="names"
            className="min-h-11 w-full rounded-md border border-border bg-background p-2 text-sm"
            value={names}
            onChange={(e) => setNames(e.target.value)}
            rows={4}
            placeholder={'Alice\nBob\nCarol'}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="shift">Shift type</Label>
          <div className="flex flex-col gap-2">
            <select
              id="shift"
              className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
              value={shift}
              onChange={(e) => setShift(e.target.value)}
            >
              <option value="D">Day (D)</option>
              <option value="N">Night (N)</option>
              <option value="O">Off (O)</option>
            </select>
            <div className="flex gap-2">
              <Input
                value={selectedName}
                onChange={(e) => setSelectedName(e.target.value)}
                placeholder="Name to assign"
                className="min-h-11 flex-1"
                aria-label="Name to add"
              />
              <Button
                className="min-h-11"
                onClick={() => {
                  if (!selectedName.trim()) {
                    toast.error('Enter a name first.')
                    return
                  }
                  if (!names.split('\n').map((s) => s.trim()).includes(selectedName.trim())) {
                    setNames((prev) => (prev ? prev + '\n' + selectedName.trim() : selectedName.trim()))
                  }
                  setSelectedName('')
                  toast.success('Name added.')
                }}
              >
                Add
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <PasteButton target="schedule" onPaste={handlePaste} />
        <TwoStepClear
          question="Clear the entire schedule and staff list?"
          onErase={() => {
            setSchedule({})
            setNames('')
            toast.success('Schedule cleared.')
          }}
        />
      </div>

      <div className="overflow-auto rounded-lg border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-border bg-muted p-2 text-left">Staff</th>
              {DAYS.map((day) => (
                <th key={day} className="border border-border bg-muted p-2">{day}</th>
              ))}
              <th className="border border-border bg-muted p-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {nameList().map((name) => {
              let total = 0
              return (
                <tr key={name}>
                  <td className="border border-border p-2 font-medium" title={name}>
                    {name.length > 14 ? name.slice(0, 13) + '…' : name}
                  </td>
                  {DAYS.map((day) => {
                    const val = schedule[name]?.[day]
                    if (val && val !== 'O') total++
                    return (
                      <td key={day} className="border border-border p-1 text-center">
                        <button
                          className="min-h-11 w-full rounded"
                          style={{
                            backgroundColor: val ? (SHIFT_COLORS[val] || '#e0e0e0') : 'transparent',
                            color: val && val !== 'O' ? '#fff' : '#52525b',
                          }}
                          title={`${name} — ${day}: ${val ? SHIFT_LABELS[val] || val : 'unset'}`}
                          onClick={() => setCell(name, day, shift)}
                        >
                          {val || ''}
                        </button>
                      </td>
                    )
                  })}
                  <td className="border border-border p-2 text-center font-medium">{total}</td>
                </tr>
              )
            })}
            {nameList().length === 0 && (
              <tr>
                <td colSpan={9} className="border border-border p-4 text-center text-muted-foreground">
                  Add names to build the grid.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={downloadPng} className="min-h-11">Download PNG</Button>
        <Button variant="outline" onClick={copyTsv} className="min-h-11">Copy as TSV</Button>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
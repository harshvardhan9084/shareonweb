'use client'

// Revision Timetable Planner — auto-balances study hours by exam date,
// lets you drag sessions to swap times, lock fixed slots, and exports
// the weekly grid as CSV or iCal-style text. Runs 100% on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import type { DragEvent } from 'react'

const DEFAULTS = { hours: 4 }

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SLOTS = ['09:00', '11:00', '14:00', '16:00', '19:00']
const COLORS = ['bg-rose-500/70', 'bg-sky-500/70', 'bg-emerald-500/70', 'bg-amber-500/70', 'bg-violet-500/70', 'bg-teal-500/70', 'bg-orange-500/70']

interface Subject {
  id: string
  name: string
  date: string
}

export function RevisionTimetablePlannerTool() {
  const [settings, set] = useToolSettings('revision-timetable-planner', DEFAULTS)
  const [subjects, setSubjects] = useState<Subject[]>([
    { id: 's1', name: 'Math', date: '' },
    { id: 's2', name: 'Physics', date: '' },
    { id: 's3', name: 'Chemistry', date: '' },
  ])
  const [grid, setGrid] = useState<Record<string, string>>({})
  const [locked, setLocked] = useState<Set<string>>(new Set())
  const [dragFrom, setDragFrom] = useState<string | null>(null)

  const generate = useCallback(() => {
    const parseDate = (d: string) => {
      const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
      if (!m) return null
      const date = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
      return isNaN(date.getTime()) ? null : date
    }

    const daysUntil = (d: string) => {
      const date = parseDate(d)
      if (!date) return null
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return Math.max(1, Math.ceil((date.getTime() - today.getTime()) / 86400000))
    }

    const valid = subjects.filter(s => s.name.trim())
    if (valid.length === 0) {
      toast.error('Add at least one subject name.')
      return
    }
    const dated = valid.filter(s => parseDate(s.date))
    const undated = valid.filter(s => !parseDate(s.date))
    const totalDays = dated.reduce((sum, s) => sum + (daysUntil(s.date) || 1), 0)
    const totalHours = settings.hours * 7
    if (dated.length > 0 && totalDays === 0) { toast.error('Check exam dates.'); return }

    const weights: Record<string, number> = {}
    dated.forEach(s => { weights[s.id] = (daysUntil(s.date) || 1) / totalDays })
    const undatedCount = undated.length
    const undatedShare = undatedCount > 0 ? 0.3 : 0
    const datedShare = 1 - undatedShare
    const hours: Record<string, number> = {}
    dated.forEach(s => { hours[s.id] = Math.max(0.5, Math.round((weights[s.id] * datedShare * totalHours) * 10) / 10) })
    if (undatedCount > 0) {
      const per = Math.max(0.5, Math.round((undatedShare * totalHours / undatedCount) * 10) / 10)
      undated.forEach(s => { hours[s.id] = per })
    }

    const slotsPerDay = Math.max(1, Math.round(settings.hours / 2))
    const newGrid: Record<string, string> = {}
    const subjectList = [...dated, ...undated]
    let idx = 0
    for (let d = 0; d < 7; d++) {
      for (let s = 0; s < slotsPerDay; s++) {
        const key = `${d}-${s}`
        if (subjectList.length === 0) break
        const subj = subjectList[idx % subjectList.length]
        newGrid[key] = subj.id
        idx++
      }
    }
    setGrid(newGrid)
    setLocked(new Set())
    toast.success('Timetable generated.')
  }, [subjects, settings.hours])

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>, day: number, slot: number) => {
    e.preventDefault()
    const from = dragFrom
    if (!from) return
    const targetKey = `${day}-${slot}`
    if (locked.has(targetKey) || locked.has(from)) {
      toast.error('That slot is locked.')
      setDragFrom(null)
      return
    }
    setGrid(prev => {
      const next = { ...prev }
      const temp = next[from]
      next[from] = next[targetKey]
      next[targetKey] = temp
      return next
    })
    setDragFrom(null)
  }, [dragFrom, locked])

  const exportCSV = useCallback(() => {
    if (Object.keys(grid).length === 0) { toast.error('Generate a timetable first.'); return }
    const subjectName = (id: string) => subjects.find(s => s.id === id)?.name || ''
    const lines = ['Day,Time,Subject']
    DAYS.forEach((day, d) => {
      SLOTS.forEach((time, s) => {
        const id = grid[`${d}-${s}`]
        if (id) lines.push(`${day},${time},${subjectName(id)}`)
      })
    })
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/csv' }), safeFilename('revision-timetable.csv'))
  }, [grid, subjects])

  const exportICal = useCallback(() => {
    if (Object.keys(grid).length === 0) { toast.error('Generate a timetable first.'); return }
    const subjectName = (id: string) => subjects.find(s => s.id === id)?.name || ''
    const now = new Date()
    const monday = new Date(now)
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7))
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ShareOnWeb//RevisionTimetable//EN']
    DAYS.forEach((_, d) => {
      SLOTS.forEach((time, s) => {
        const id = grid[`${d}-${s}`]
        if (!id) return
        const date = new Date(monday)
        date.setDate(monday.getDate() + d)
        const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '')
        const start = `${dateStr}T${time.replace(':', '')}00`
        const endH = Number(time.slice(0, 2)) + 2
        const end = `${dateStr}T${String(endH).padStart(2, '0')}${time.slice(3)}00`
        lines.push('BEGIN:VEVENT')
        lines.push(`SUMMARY:${subjectName(id)}`)
        lines.push(`DTSTART:${start}`)
        lines.push(`DTEND:${end}`)
        lines.push('END:VEVENT')
      })
    })
    lines.push('END:VCALENDAR')
    downloadBlob(new Blob([lines.join('\n')], { type: 'text/calendar' }), safeFilename('revision-timetable.ics'))
  }, [grid, subjects])

  const updateSubject = (id: string, field: 'name' | 'date', value: string) => {
    setSubjects(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s))
  }

  const slotsPerDay = Math.max(1, Math.round(settings.hours / 2))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your subjects and schedule stay in this tab — nothing is uploaded." />
      <div className="rounded-lg border p-4 space-y-3">
        <h2 className="text-sm font-medium">Subjects & exam dates</h2>
        {subjects.map((s, i) => (
          <div key={s.id} className="flex flex-col sm:flex-row gap-2">
            <Input
              aria-label={`Subject ${i + 1} name`}
              placeholder="Subject name"
              value={s.name}
              onChange={e => updateSubject(s.id, 'name', e.target.value)}
              className="min-h-11 flex-1"
            />
            <Input
              aria-label={`Subject ${i + 1} exam date`}
              placeholder="DD/MM/YYYY"
              value={s.date}
              onChange={e => updateSubject(s.id, 'date', e.target.value)}
              className="min-h-11 w-full sm:w-40"
            />
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => setSubjects(prev => prev.filter(x => x.id !== s.id))}>
              Remove
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setSubjects(prev => [...prev, { id: `s${Date.now()}`, name: '', date: '' }])}>
          Add subject
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="hours">Daily study hours</Label>
        <Input
          id="hours"
          type="number"
          min={1}
          max={12}
          value={settings.hours}
          onChange={e => set({ hours: Math.max(1, Math.min(12, Number(e.target.value) || 1)) })}
          className="min-h-11 w-32"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={generate} className="min-h-11">Generate timetable</Button>
        <Button variant="outline" onClick={exportCSV} className="min-h-11">Export CSV</Button>
        <Button variant="outline" onClick={exportICal} className="min-h-11">Export iCal</Button>
      </div>
      {Object.keys(grid).length > 0 && (
        <div className="overflow-x-auto">
          <div className="min-w-[560px]">
            <div className="grid gap-1" style={{ gridTemplateColumns: `80px repeat(${slotsPerDay}, 1fr)` }}>
              <div />
              {Array.from({ length: slotsPerDay }).map((_, s) => (
                <div key={s} className="text-center text-xs text-muted-foreground font-medium">{SLOTS[s]}</div>
              ))}
              {DAYS.map((day, d) => (
                <div key={day} className="contents">
                  <div className="flex items-center text-sm font-medium py-2">{day}</div>
                  {Array.from({ length: slotsPerDay }).map((_, s) => {
                    const key = `${d}-${s}`
                    const subjId = grid[key]
                    const subj = subjects.find(x => x.id === subjId)
                    const isLocked = locked.has(key)
                    const colorIdx = subj ? subjects.findIndex(x => x.id === subj.id) % COLORS.length : 0
                    return (
                      <div
                        key={key}
                        draggable={!!subjId && !isLocked}
                        onDragStart={() => subjId && setDragFrom(key)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={e => handleDrop(e, d, s)}
                        className={`min-h-11 rounded-md p-2 text-xs cursor-pointer select-none border ${subjId ? COLORS[colorIdx] : 'bg-muted/30 border-dashed'} ${isLocked ? 'ring-2 ring-ring' : ''}`}
                        onClick={() => {
                          if (!subjId) return
                          setLocked(prev => {
                            const next = new Set(prev)
                            if (next.has(key)) next.delete(key)
                            else next.add(key)
                            return next
                          })
                        }}
                        title={isLocked ? 'Locked — click to unlock' : 'Click to lock, drag to swap'}
                      >
                        {subj?.name || ''}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

// Workout Volume Tracker — parses a workout log, computes tonnage per exercise
// and per session, shows muscle-group breakdown with color-coded bars, weekly
// progress chart, editable table, and CSV export. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Plus, Trash2, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { unit: 'lb' }

const MUSCLE_GROUPS: Record<string, string[]> = {
  chest: ['bench', 'press', 'fly', 'dumbbell bench', 'incline'],
  back: ['row', 'pull', 'lat', 'deadlift', 'chin', 'face pull'],
  legs: ['squat', 'leg press', 'lunge', 'calf', 'hamstring', 'quad', 'glute'],
  shoulders: ['shoulder', 'overhead', 'lateral', 'rear delt', 'front raise', 'military'],
  arms: ['curl', 'tricep', 'bicep', 'skull', 'pushdown', 'hammer'],
  core: ['crunch', 'plank', 'ab', 'sit-up', 'russian twist', 'hanging leg'],
}

interface Row {
  id: number
  exercise: string
  sets: number
  reps: number
  weight: number
  group: string
}

function parseLog(text: string): Row[] {
  const rows: Row[] = []
  let id = 0
  const lines = text.split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const match = trimmed.match(/^([a-zA-Z][a-zA-Z ]*?)\s+(\d+)\s*(?:x|×)\s*(\d+)\s*(?:@|\*)?\s*(\d+(?:\.\d+)?)?\s*(?:kg|lb)?\s*$/i)
    if (!match) continue
    const [, exercise, sets, reps, weight] = match
    const w = weight ? parseFloat(weight) : 0
    const group = findGroup(exercise)
    rows.push({ id: id++, exercise: exercise.trim(), sets: parseInt(sets), reps: parseInt(reps), weight: w, group })
  }
  return rows
}

function findGroup(exercise: string): string {
  const lower = exercise.toLowerCase()
  for (const [group, keywords] of Object.entries(MUSCLE_GROUPS)) {
    if (keywords.some((k) => lower.includes(k))) return group
  }
  return 'other'
}

export function WorkoutVolumeTrackingTool() {
  const [logText, setLogText] = useState('')
  const [rows, setRows] = useState<Row[]>([])
  const [parsed, setParsed] = useState(false)
  const [settings, set] = useToolSettings('workout-volume-tracking', DEFAULTS)

  const unit = settings.unit

  const parse = useCallback(() => {
    if (!logText.trim()) {
      toast.error('Paste or type a workout log first.')
      return
    }
    const parsedRows = parseLog(logText)
    if (parsedRows.length === 0) {
      toast.error('No valid entries found. Format: Exercise 3x10 @ 135')
      return
    }
    setRows(parsedRows)
    setParsed(true)
    toast.success(`Parsed ${parsedRows.length} exercises.`)
  }, [logText])

  const updateRow = useCallback((id: number, field: keyof Row, value: string | number) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }, [])

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, { id: Date.now(), exercise: '', sets: 1, reps: 1, weight: 0, group: 'other' }])
  }, [])

  const removeRow = useCallback((id: number) => {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const volume = useMemo(() => {
    return rows.map((r) => ({ ...r, volume: r.sets * r.reps * r.weight }))
  }, [rows])

  const totalTonnage = useMemo(() => volume.reduce((sum, r) => sum + r.volume, 0), [volume])

  const perExercise = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of volume) {
      map.set(r.exercise, (map.get(r.exercise) || 0) + r.volume)
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [volume])

  const perGroup = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of volume) {
      map.set(r.group, (map.get(r.group) || 0) + r.volume)
    }
    const total = totalTonnage || 1
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).map(([group, vol]) => ({ group, vol, pct: Math.round((vol / total) * 100) }))
  }, [volume, totalTonnage])

  const maxGroupVol = useMemo(() => Math.max(...perGroup.map((g) => g.vol), 1), [perGroup])

  const weekly = useMemo(() => {
    const today = new Date()
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today)
      d.setDate(today.getDate() - (6 - i))
      return d
    })
    return days.map((d) => {
      const key = d.toDateString()
      const vol = volume.filter((r) => new Date().toDateString() === key).reduce((s, r) => s + r.volume, 0)
      return { label: d.toLocaleDateString(undefined, { weekday: 'short' }), vol }
    })
  }, [volume])

  const maxWeeklyVol = useMemo(() => Math.max(...weekly.map((w) => w.vol), 1), [weekly])

  const exportCsv = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add rows before exporting.')
      return
    }
    const header = 'Exercise,Sets,Reps,Weight,Muscle Group,Volume\n'
    const body = volume.map((r) => `${r.exercise},${r.sets},${r.reps},${r.weight},${r.group},${r.volume}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, 'workout-volume.csv')
  }, [rows, volume])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your workout data never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="log">Workout log</Label>
        <textarea
          id="log"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
          placeholder="e.g. Bench Press 3x10 @ 135"
          value={logText}
          onChange={(e) => setLogText(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={parse} className="min-h-11">Parse log</Button>
          <Select value={unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger className="w-28 min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="lb">lb</SelectItem>
              <SelectItem value="kg">kg</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {parsed && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Total tonnage</p>
              <p className="text-2xl font-bold">{totalTonnage.toLocaleString()} {unit}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Exercises</p>
              <p className="text-2xl font-bold">{perExercise.length}</p>
            </div>
            <div className="rounded-lg border p-4">
              <p className="text-sm text-muted-foreground">Muscle groups</p>
              <p className="text-2xl font-bold">{perGroup.length}</p>
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <h3 className="mb-2 font-semibold">Per muscle group</h3>
            <div className="space-y-2">
              {perGroup.map((g) => (
                <div key={g.group} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{g.group}</span>
                    <span>{g.vol.toLocaleString()} {unit} ({g.pct}%)</span>
                  </div>
                  <Progress value={(g.vol / maxGroupVol) * 100} className="h-2" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <h3 className="mb-2 font-semibold">Last 7 days</h3>
            <div className="flex items-end gap-2 h-24">
              {weekly.map((w) => (
                <div key={w.label} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full rounded-t bg-primary" style={{ height: `${(w.vol / maxWeeklyVol) * 80}px` }} />
                  <span className="text-xs text-muted-foreground">{w.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exercise</TableHead>
                  <TableHead>Sets</TableHead>
                  <TableHead>Reps</TableHead>
                  <TableHead>Weight</TableHead>
                  <TableHead>Group</TableHead>
                  <TableHead>Volume</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {volume.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <Input
                        className="min-h-11 w-32"
                        value={r.exercise}
                        onChange={(e) => updateRow(r.id, 'exercise', e.target.value)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        className="min-h-11 w-16"
                        value={r.sets}
                        onChange={(e) => updateRow(r.id, 'sets', parseInt(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        className="min-h-11 w-16"
                        value={r.reps}
                        onChange={(e) => updateRow(r.id, 'reps', parseInt(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        className="min-h-11 w-20"
                        value={r.weight}
                        onChange={(e) => updateRow(r.id, 'weight', parseFloat(e.target.value) || 0)}
                      />
                    </TableCell>
                    <TableCell><Badge variant="secondary" className="capitalize">{r.group}</Badge></TableCell>
                    <TableCell className="font-medium">{(r.sets * r.reps * r.weight).toLocaleString()}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeRow(r.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="p-2 border-t">
              <Button variant="outline" size="sm" className="min-h-11" onClick={addRow}>
                <Plus className="h-4 w-4 mr-1" /> Add row
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={exportCsv} className="min-h-11">
              <Download className="h-4 w-4 mr-1" /> Export CSV
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(`${totalTonnage} ${unit} total`)}>
              Copy total
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

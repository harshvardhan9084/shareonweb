'use client'

// Chore Chart — assign weekly chores across people with an automatic rotation view.
// Everything stays on this device: no uploads, no servers, just the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { weeks: '4' }

const WEEK_OPTIONS = ['2', '3', '4', '6', '8', '12']

export function ChoreChartTool() {
  const [people, setPeople] = useState<string[]>([''])
  const [chores, setChores] = useState<string[]>([''])
  const [settings, set] = useToolSettings('chore-chart', DEFAULTS)

  const weeks = Number(settings.weeks)

  const updatePeople = useCallback((index: number, value: string) => {
    setPeople(prev => prev.map((p, i) => i === index ? value : p))
  }, [])

  const updateChores = useCallback((index: number, value: string) => {
    setChores(prev => prev.map((c, i) => i === index ? value : c))
  }, [])

  const addPerson = useCallback(() => setPeople(prev => [...prev, '']), [])
  const addChore = useCallback(() => setChores(prev => [...prev, '']), [])

  const removePerson = useCallback((index: number) => {
    setPeople(prev => prev.filter((_, i) => i !== index))
  }, [])

  const removeChore = useCallback((index: number) => {
    setChores(prev => prev.filter((_, i) => i !== index))
  }, [])

  const validPeople = useMemo(() => people.map(p => p.trim()).filter(Boolean), [people])
  const validChores = useMemo(() => chores.map(c => c.trim()).filter(Boolean), [chores])

  const schedule = useMemo(() => {
    if (validPeople.length === 0 || validChores.length === 0) return []
    const rows: { week: number; chore: string; person: string }[] = []
    for (let week = 1; week <= weeks; week++) {
      validChores.forEach((chore, choreIndex) => {
        const personIndex = (choreIndex + week - 1) % validPeople.length
        rows.push({ week, chore, person: validPeople[personIndex] })
      })
    }
    return rows
  }, [validPeople, validChores, weeks])

  const run = useCallback(() => {
    if (validPeople.length === 0) {
      toast.error('Add at least one person.')
      return
    }
    if (validChores.length === 0) {
      toast.error('Add at least one chore.')
      return
    }
    toast.success('Chore chart ready!')
  }, [validPeople.length, validChores.length])

  const downloadCsv = useCallback(() => {
    if (schedule.length === 0) {
      toast.error('Add people and chores first.')
      return
    }
    const header = 'Week,Chore,Person\n'
    const body = schedule.map(row => `${row.week},${row.chore},${row.person}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'chore-chart.csv')
    toast.success('CSV downloaded.')
  }, [schedule])

  const clearAll = useCallback(() => {
    setPeople([''])
    setChores([''])
    toast.success('Cleared everything.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything stays on this device. No data leaves your browser." />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm font-medium">People</Label>
            <Button variant="outline" size="sm" onClick={addPerson} className="min-h-11">Add Person</Button>
          </div>
          {people.map((person, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={person}
                onChange={(e) => updatePeople(index, e.target.value)}
                placeholder={`Person ${index + 1}`}
                aria-label={`Person ${index + 1}`}
                className="min-h-11 flex-1"
              />
              {people.length > 1 && (
                <Button variant="ghost" size="sm" onClick={() => removePerson(index)} className="min-h-11 text-muted-foreground" aria-label={`Remove person ${index + 1}`}>
                  ✕
                </Button>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-sm font-medium">Chores</Label>
            <Button variant="outline" size="sm" onClick={addChore} className="min-h-11">Add Chore</Button>
          </div>
          {chores.map((chore, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                value={chore}
                onChange={(e) => updateChores(index, e.target.value)}
                placeholder={`Chore ${index + 1}`}
                aria-label={`Chore ${index + 1}`}
                className="min-h-11 flex-1"
              />
              {chores.length > 1 && (
                <Button variant="ghost" size="sm" onClick={() => removeChore(index)} className="min-h-11 text-muted-foreground" aria-label={`Remove chore ${index + 1}`}>
                  ✕
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="weeks-select" className="text-sm font-medium">Weeks to plan</Label>
          <Select value={settings.weeks} onValueChange={(v) => set({ weeks: v })}>
            <SelectTrigger id="weeks-select" className="min-h-11 w-32">
              <SelectValue placeholder="Weeks" />
            </SelectTrigger>
            <SelectContent>
              {WEEK_OPTIONS.map(week => (
                <SelectItem key={week} value={week}>{week} weeks</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={run} className="min-h-11">Generate Chart</Button>
          <Button variant="outline" onClick={downloadCsv} className="min-h-11">Download CSV</Button>
          <TwoStepClear question="Clear all people and chores?" onErase={clearAll} confirmLabel="Clear" keepLabel="Cancel" />
        </div>
      </div>

      {schedule.length > 0 && (
        <div className="rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Week</TableHead>
                <TableHead>Chore</TableHead>
                <TableHead>Person</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedule.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>{row.week}</TableCell>
                  <TableCell>{row.chore}</TableCell>
                  <TableCell>{row.person}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
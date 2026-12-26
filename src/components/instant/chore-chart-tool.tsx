'use client'

// Chore Chart — builds a rotating weekly chore assignment across people.
// All logic runs here in the browser: no servers, no network.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const ROTATIONS = [
  { value: 'fixed', label: 'Fixed — same every week' },
  { value: 'rotate', label: 'Rotate — chores move each week' },
  { value: 'balanced', label: 'Balanced — everyone gets a fair share' },
]

export function ChoreChartTool() {
  const [people, setPeople] = useState([''])
  const [chores, setChores] = useState([''])
  const [week, setWeek] = useState(1)
  const [settings, setSettings] = useToolSettings('chore-chart', { rotation: 'rotate' })

  const updatePerson = useCallback((i: number, v: string) => {
    setPeople((p) => p.map((x, idx) => (idx === i ? v : x)))
  }, [])

  const updateChore = useCallback((i: number, v: string) => {
    setChores((c) => c.map((x, idx) => (idx === i ? v : x)))
  }, [])

  const addPerson = useCallback(() => {
    setPeople((p) => [...p, ''])
  }, [])

  const addChore = useCallback(() => {
    setChores((c) => [...c, ''])
  }, [])

  const removePerson = useCallback((i: number) => {
    setPeople((p) => p.filter((_, idx) => idx !== i))
  }, [])

  const removeChore = useCallback((i: number) => {
    setChores((c) => c.filter((_, idx) => idx !== i))
  }, [])

  const validPeople = useMemo(() => people.map((p) => p.trim()).filter(Boolean), [people])
  const validChores = useMemo(() => chores.map((c) => c.trim()).filter(Boolean), [chores])

  const assignments = useMemo(() => {
    if (!validPeople.length || !validChores.length) return []
    const out: { person: string; chore: string }[] = []
    if (settings.rotation === 'fixed') {
      validChores.forEach((chore, i) => {
        out.push({ person: validPeople[i % validPeople.length], chore })
      })
    } else if (settings.rotation === 'rotate') {
      const offset = (week - 1) % validPeople.length
      validChores.forEach((chore, i) => {
        const personIndex = (i + offset) % validPeople.length
        out.push({ person: validPeople[personIndex], chore })
      })
    } else {
      // balanced: cycle through people evenly
      validChores.forEach((chore, i) => {
        out.push({ person: validPeople[i % validPeople.length], chore })
      })
    }
    return out
  }, [validPeople, validChores, settings.rotation, week])

  const chartText = useMemo(() => {
    if (!assignments.length) return ''
    const lines = [`Chore Chart — Week ${week}`, '']
    validPeople.forEach((person) => {
      const personChores = assignments.filter((a) => a.person === person).map((a) => a.chore)
      if (personChores.length) {
        lines.push(`${person}: ${personChores.join(', ')}`)
      }
    })
    return lines.join('\n')
  }, [assignments, validPeople, week])

  const handleCopy = useCallback(() => {
    if (!chartText) {
      toast.error('Add at least one person and one chore first.')
      return
    }
    copyWithFeedback(chartText)
  }, [chartText])

  const handleDownload = useCallback(() => {
    if (!chartText) {
      toast.error('Nothing to download yet.')
      return
    }
    downloadBlob(chartText, safeFilename(`chore-chart-week-${week}.txt`), 'text/plain')
  }, [chartText, week])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">People</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={addPerson}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
          {people.map((person, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={person}
                onChange={(e) => updatePerson(i, e.target.value)}
                placeholder={`Person ${i + 1}`}
                aria-label={`Person ${i + 1}`}
                className="min-h-11"
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                onClick={() => removePerson(i)}
                aria-label={`Remove person ${i + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Separator />
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Chores</h2>
            <Button variant="outline" size="sm" className="min-h-11" onClick={addChore}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
          {chores.map((chore, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={chore}
                onChange={(e) => updateChore(i, e.target.value)}
                placeholder={`Chore ${i + 1}`}
                aria-label={`Chore ${i + 1}`}
                className="min-h-11"
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                onClick={() => removeChore(i)}
                aria-label={`Remove chore ${i + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </Card>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rotation">Rotation style</Label>
            <Select
              id="rotation"
              value={settings.rotation}
              onValueChange={(v) => setSettings({ rotation: v })}
            >
              {ROTATIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="week">Week number</Label>
            <Input
              id="week"
              type="number"
              min={1}
              value={week}
              onChange={(e) => setWeek(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-11"
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={handleCopy} className="min-h-11 flex-1">
              <Copy className="h-4 w-4" /> Copy
            </Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
              <Download className="h-4 w-4" /> Download
            </Button>
          </div>

          {assignments.length > 0 && (
            <div className="rounded-md border bg-background p-4">
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="secondary">Week {week}</Badge>
              </div>
              <div className="space-y-2">
                {validPeople.map((person) => {
                  const personChores = assignments.filter((a) => a.person === person).map((a) => a.chore)
                  if (!personChores.length) return null
                  return (
                    <div key={person} className="flex items-start gap-2">
                      <Check className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                      <div>
                        <span className="font-medium">{person}</span>
                        <span className="text-muted-foreground">: {personChores.join(', ')}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
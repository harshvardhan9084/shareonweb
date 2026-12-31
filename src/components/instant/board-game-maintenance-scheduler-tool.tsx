'use client'

// Board Game Maintenance Log — tracks per-game wear, cleaning, and storage
// maintenance. Everything runs locally in this tab — no servers involved.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { games: [] as GameEntry[] }

type GameEntry = {
  title: string
  lastPlay: string
  sleeved: boolean
  intervalMonths: number
}

function nextMaintenance(entry: GameEntry): string {
  const date = new Date(entry.lastPlay)
  date.setMonth(date.getMonth() + entry.intervalMonths)
  return date.toISOString().slice(0, 10)
}

function statusFor(next: string): 'healthy' | 'soon' | 'overdue' {
  const today = new Date().toISOString().slice(0, 10)
  const diff = Math.floor((new Date(next).getTime() - new Date(today).getTime()) / 86400000)
  if (diff < 0) return 'overdue'
  if (diff <= 30) return 'soon'
  return 'healthy'
}

export function BoardGameMaintenanceSchedulerTool() {
  const [settings, set] = useToolSettings('board-game-maintenance-scheduler', DEFAULTS)
  const [title, setTitle] = useState('')
  const [lastPlay, setLastPlay] = useState('')
  const [sleeved, setSleeved] = useState('No')
  const [intervalMonths, setIntervalMonths] = useState('3')

  const addGame = useCallback(() => {
    if (!title.trim()) return toast.error('Enter a game title.')
    if (!lastPlay) return toast.error('Pick the last play date.')
    const months = parseInt(intervalMonths, 10)
    if (isNaN(months) || months < 1) return toast.error('Interval must be at least 1 month.')
    const entry: GameEntry = { title: title.trim(), lastPlay, sleeved: sleeved === 'Yes', intervalMonths: months }
    set({ games: [...settings.games, entry] })
    setTitle(''); setLastPlay(''); setSleeved('No'); setIntervalMonths('3')
    toast.success(`${entry.title} added.`)
  }, [title, lastPlay, sleeved, intervalMonths, settings.games, set])

  const removeGame = useCallback((index: number) => {
    const games = settings.games.filter((_, i) => i !== index)
    set({ games })
  }, [settings.games, set])

  const downloadCsv = useCallback(() => {
    if (settings.games.length === 0) return toast.error('Add a game first.')
    const rows = [
      ['Game', 'Last Played', 'Sleeved', 'Interval (months)', 'Next Maintenance', 'Status'],
      ...settings.games.map((g) => {
        const next = nextMaintenance(g)
        return [g.title, g.lastPlay, g.sleeved ? 'Yes' : 'No', String(g.intervalMonths), next, statusFor(next)]
      })
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'board-game-maintenance.csv')
  }, [settings.games])

  const exportText = useCallback(() => {
    return settings.games.map((g) => `${g.title} — next maintenance ${nextMaintenance(g)}`).join('\n')
  }, [settings.games])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All game data stays in this tab and your browser's local storage." />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="game-title">Game title</Label>
            <Input id="game-title" placeholder="e.g. Gloomhaven" value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="last-play">Last play date</Label>
            <Input id="last-play" type="date" value={lastPlay} onChange={(e) => setLastPlay(e.target.value)} className="min-h-11" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Sleeved</Label>
              <Select value={sleeved} onValueChange={setSleeved}>
                <SelectTrigger id="sleeved" className="min-h-11 w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="interval">Maintenance interval (months)</Label>
              <Input id="interval" type="number" min={1} value={intervalMonths} onChange={(e) => setIntervalMonths(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <Button onClick={addGame} className="min-h-11 w-full sm:w-auto">Add game</Button>
        </CardContent>
      </Card>

      {settings.games.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" className="min-h-11" onClick={downloadCsv}>Download CSV</Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(exportText())}>Copy summary</Button>
            <TwoStepClear
              question="Clear all games?"
              onErase={() => set({ games: [] })}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-3">Game</th>
                  <th className="text-left py-2 pr-3">Last played</th>
                  <th className="text-left py-2 pr-3">Sleeved</th>
                  <th className="text-left py-2 pr-3">Next maintenance</th>
                  <th className="text-left py-2 pr-3">Status</th>
                  <th className="text-right py-2"></th>
                </tr>
              </thead>
              <tbody>
                {settings.games.map((g, i) => {
                  const next = nextMaintenance(g)
                  const status = statusFor(next)
                  return (
                    <tr key={i} className="border-b">
                      <td className="py-2 pr-3 font-medium">{g.title}</td>
                      <td className="py-2 pr-3">{g.lastPlay}</td>
                      <td className="py-2 pr-3">{g.sleeved ? 'Yes' : 'No'}</td>
                      <td className="py-2 pr-3">{next}</td>
                      <td className="py-2 pr-3">
                        <Badge variant={status === 'overdue' ? 'destructive' : status === 'soon' ? 'secondary' : 'default'}>
                          {status === 'overdue' ? 'Overdue' : status === 'soon' ? 'Due soon' : 'Healthy'}
                        </Badge>
                      </td>
                      <td className="py-2 text-right">
                        <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeGame(i)}>Remove</Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
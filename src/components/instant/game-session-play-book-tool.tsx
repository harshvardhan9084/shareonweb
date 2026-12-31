'use client'

// Session Play Book — log game sessions with scores, highlights, and notes,
// then view a timeline and download the history. All data stays on this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

const DEFAULTS = { sessions: [] as Session[] }

type Session = { id: string; title: string; date: string; players: { name: string; score: number }[]; notes: string }

export function GameSessionPlayBookTool() {
  const [settings, set] = useToolSettings('game-session-play-book', DEFAULTS)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [playersText, setPlayersText] = useState('')
  const [notes, setNotes] = useState('')

  const sessions = settings.sessions

  const addSession = useCallback(() => {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error('Enter a game title.')
      return
    }
    if (!date) {
      toast.error('Pick a date.')
      return
    }
    const lines = playersText.split('\n').map((l) => l.trim()).filter(Boolean)
    const players = lines.map((line) => {
      const [name, scoreStr] = line.split(',').map((s) => s.trim())
      return { name: name || 'Player', score: Number(scoreStr) || 0 }
    })
    if (players.length === 0) {
      toast.error('Add at least one player as name,score per line.')
      return
    }
    const session: Session = { id: crypto.randomUUID(), title: trimmedTitle, date, players, notes: notes.trim() }
    set({ sessions: [...sessions, session] })
    setTitle('')
    setPlayersText('')
    setNotes('')
    toast.success('Session added.')
  }, [title, date, playersText, notes, sessions, set])

  const playerAverages = useMemo(() => {
    const totals: Record<string, { sum: number; count: number }> = {}
    sessions.forEach((s) => {
      s.players.forEach((p) => {
        if (!totals[p.name]) totals[p.name] = { sum: 0, count: 0 }
        totals[p.name].sum += p.score
        totals[p.name].count += 1
      })
    })
    return Object.entries(totals).map(([name, { sum, count }]) => ({ name, avg: Math.round((sum / count) * 10) / 10 })).sort((a, b) => b.avg - a.avg)
  }, [sessions])

  const toCSV = useCallback((): Blob => {
    const rows = ['Session,Date,Player,Score,Notes']
    sessions.forEach((s) => {
      s.players.forEach((p) => {
        rows.push(`${s.title.replace(/,/g, ' ')},${s.date},${p.name.replace(/,/g, ' ')},${p.score},${s.notes.replace(/,/g, ' ')}`)
      })
    })
    return new Blob([rows.join('\n')], { type: 'text/csv' })
  }, [sessions])

  const toPDF = useCallback(async (): Promise<Blob> => {
    const doc = await PDFDocument.create()
    let page = doc.addPage([612, 792])
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const bold = await doc.embedFont(StandardFonts.HelveticaBold)
    let y = 750
    page.drawText('Session Play Book', { x: 50, y, size: 20, font: bold, color: rgb(0.1, 0.1, 0.1) })
    y -= 30
    page.drawText('Game session history', { x: 50, y, size: 12, font, color: rgb(0.3, 0.3, 0.3) })
    y -= 30
    sessions.forEach((s) => {
      if (y < 60) {
        page = doc.addPage([612, 792])
        y = 750
        page.drawText('Session Play Book (continued)', { x: 50, y, size: 14, font: bold, color: rgb(0.1, 0.1, 0.1) })
        y -= 30
      }
      page.drawText(`${s.date} — ${s.title}`, { x: 50, y, size: 14, font: bold, color: rgb(0.1, 0.1, 0.1) })
      y -= 20
      s.players.forEach((p) => {
        page.drawText(`  ${p.name}: ${p.score}`, { x: 50, y, size: 12, font, color: rgb(0.2, 0.2, 0.2) })
        y -= 16
      })
      if (s.notes) {
        page.drawText(`  Notes: ${s.notes}`, { x: 50, y, size: 11, font, color: rgb(0.4, 0.4, 0.4) })
        y -= 16
      }
      y -= 12
    })
    return doc.save().then((bytes) => new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  }, [sessions])

  const downloadCSV = useCallback(() => {
    if (sessions.length === 0) {
      toast.error('Add a session before downloading.')
      return
    }
    const blob = toCSV()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = safeFilename('session-play-book.csv', 'session-play-book.csv')
    a.click()
    URL.revokeObjectURL(url)
  }, [sessions, toCSV])

  const downloadPDF = useCallback(() => {
    if (sessions.length === 0) {
      toast.error('Add a session before downloading.')
      return
    }
    toPDF().then((blob) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = safeFilename('session-play-book.pdf', 'session-play-book.pdf')
      a.click()
      URL.revokeObjectURL(url)
    })
  }, [sessions, toPDF])

  const clearAll = useCallback(() => {
    set({ sessions: [] })
    toast.success('All sessions cleared.')
  }, [set])

  const removeSession = useCallback((id: string) => {
    set({ sessions: sessions.filter((s) => s.id !== id) })
  }, [sessions, set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All sessions are stored only in this browser. Nothing leaves your device." />
      <Card>
        <CardHeader>
          <CardTitle>Add a session</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="game-title">Game title</Label>
              <Input id="game-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Catan" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="game-date">Date</Label>
              <Input id="game-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="players">Players — one per line, name,score</Label>
            <Textarea id="players" value={playersText} onChange={(e) => setPlayersText(e.target.value)} placeholder="Alice, 42\nBob, 37" className="min-h-24" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Highlights / notes (optional)</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Alice won with longest road." className="min-h-20" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={addSession} className="min-h-11 flex-1">Add session</Button>
            <TwoStepClear question="Clear all sessions?" onErase={clearAll} confirmLabel="Clear" keepLabel="Cancel" className="min-h-11" />
          </div>
        </CardContent>
      </Card>

      {sessions.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Average scores</CardTitle>
            </CardHeader>
            <CardContent>
              {playerAverages.length === 0 ? (
                <p className="text-muted-foreground text-sm">No players yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {playerAverages.map((p) => (
                    <Badge key={p.name} variant="secondary" className="min-h-9 px-3 py-1.5">
                      {p.name}: {p.avg}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Session timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[...sessions].sort((a, b) => b.date.localeCompare(a.date)).map((s) => (
                <div key={s.id} className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground text-sm">{s.date}</p>
                    </div>
                    <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeSession(s.id)}>Remove</Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {s.players.map((p) => (
                      <Badge key={p.name} variant="outline" className="min-h-8 px-2 py-1">
                        {p.name}: {p.score}
                      </Badge>
                    ))}
                  </div>
                  {s.notes && <p className="text-sm text-muted-foreground">{s.notes}</p>}
                  <Separator />
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={downloadCSV} className="min-h-11 flex-1">Download CSV</Button>
            <Button onClick={downloadPDF} className="min-h-11 flex-1">Download PDF</Button>
          </div>
        </>
      )}
    </div>
  )
}

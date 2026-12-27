'use client'

// Anki to Spaced CSV — parses a tab-separated Anki card dump and turns it
// into a spaced-repetition CSV with interval and due-date columns.
// All computation happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  step1: 1,
  step2: 10,
  step3: 30,
  graduate: 1,
  dailyLimit: 20,
}

interface ParsedCard {
  index: number
  front: string
  back: string
  tags: string
  interval: string
  dueDate: string
}

export function AnkiToSpacedCsvTool() {
  const [raw, setRaw] = useState('')
  const [cards, setCards] = useState<ParsedCard[]>([])
  const [skipped, setSkipped] = useState(0)
  const [settings, set] = useToolSettings('anki-to-spaced-csv', DEFAULTS)

  const parseCards = useCallback(() => {
    if (!raw.trim()) {
      toast.error('Paste your Anki card dump first.')
      return
    }

    const lines = raw.split(/\r?\n/).filter(l => l.trim().length > 0)
    const now = new Date()
    const steps = [settings.step1, settings.step2, settings.step3].map(n => n * 60 * 1000)
    const gradDays = settings.graduate
    const dailyLimit = settings.dailyLimit
    const out: ParsedCard[] = []
    let bad = 0

    lines.forEach((line, i) => {
      const parts = line.split('\t')
      if (parts.length < 2 || !parts[0].trim() || !parts[1].trim()) {
        bad++
        return
      }
      const front = parts[0].trim()
      const back = parts[1].trim()
      const tags = parts.length > 2 ? parts[2].trim() : ''
      const dayIndex = Math.floor(out.length / dailyLimit)
      const baseDate = new Date(now.getTime() + dayIndex * 24 * 60 * 60 * 1000)
      const stepIndex = out.length % steps.length
      const intervalMs = steps[stepIndex]
      const due = new Date(baseDate.getTime() + intervalMs)
      const intervalLabel = stepIndex < steps.length - 1
        ? `${settings.step1}/${settings.step2}/${settings.step3} min`
        : `${gradDays} day`
      out.push({
        index: out.length + 1,
        front,
        back,
        tags,
        interval: intervalLabel,
        dueDate: due.toISOString().split('T')[0],
      })
    })

    setCards(out)
    setSkipped(bad)
    if (bad > 0) toast.warning(`${bad} malformed line(s) skipped.`)
    if (out.length === 0) toast.error('No valid cards found in your input.')
  }, [raw, settings])

  const csvContent = useMemo(() => {
    if (cards.length === 0) return ''
    const header = 'front,back,tags,interval,due-date\n'
    const rows = cards.map(c => {
      const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
      return [esc(c.front), esc(c.back), esc(c.tags), esc(c.interval), esc(c.dueDate)].join(',')
    })
    return header + rows.join('\n')
  }, [cards])

  const downloadCsv = useCallback(() => {
    if (!csvContent) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'anki-spaced-repetition.csv')
  }, [csvContent])

  const copyCsv = useCallback(() => {
    if (!csvContent) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(csvContent)
  }, [csvContent])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your card dump is parsed in this tab and never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="anki-raw">Anki card dump (tab-separated)</Label>
        <Textarea
          id="anki-raw"
          placeholder="front\tback\ttags\nWhat is photosynthesis?\tProcess plants use to make food.\tbiology"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          className="min-h-40 font-mono text-sm"
        />
        <TwoStepClear
          question="Clear the pasted card dump and results?"
          onErase={() => { setRaw(''); setCards([]); setSkipped(0) }}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-2">
          <Label htmlFor="step1">Step 1 (min)</Label>
          <Input id="step1" type="number" min={1} max={1440} value={settings.step1} onChange={(e) => set({ step1: parseInt(e.target.value) || 1 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="step2">Step 2 (min)</Label>
          <Input id="step2" type="number" min={1} max={1440} value={settings.step2} onChange={(e) => set({ step2: parseInt(e.target.value) || 10 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="step3">Step 3 (min)</Label>
          <Input id="step3" type="number" min={1} max={1440} value={settings.step3} onChange={(e) => set({ step3: parseInt(e.target.value) || 30 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="graduate">Graduating interval (days)</Label>
          <Input id="graduate" type="number" min={1} max={365} value={settings.graduate} onChange={(e) => set({ graduate: parseInt(e.target.value) || 1 })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="daily-limit">Daily new-card limit</Label>
          <Input id="daily-limit" type="number" min={1} max={500} value={settings.dailyLimit} onChange={(e) => set({ dailyLimit: parseInt(e.target.value) || 20 })} className="min-h-11" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={parseCards} className="min-h-11">Convert</Button>
        <Button variant="outline" onClick={downloadCsv} className="min-h-11" disabled={!csvContent}>Download CSV</Button>
        <Button variant="outline" onClick={copyCsv} className="min-h-11" disabled={!csvContent}>Copy CSV</Button>
      </div>

      {cards.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {cards.length} card(s) converted · {skipped} line(s) skipped
          </p>
          <div className="max-h-80 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Front</TableHead>
                  <TableHead>Back</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Interval</TableHead>
                  <TableHead>Due date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cards.map(c => (
                  <TableRow key={c.index}>
                    <TableCell>{c.index}</TableCell>
                    <TableCell className="max-w-32 truncate">{c.front}</TableCell>
                    <TableCell className="max-w-32 truncate">{c.back}</TableCell>
                    <TableCell>{c.tags || '—'}</TableCell>
                    <TableCell>{c.interval}</TableCell>
                    <TableCell>{c.dueDate}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
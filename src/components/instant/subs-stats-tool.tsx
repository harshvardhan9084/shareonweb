'use client'

// Subtitle Stats — parses SRT/VTT subtitle files and computes line counts,
// reading speed (characters per second), and flags cues that are too fast.
// All parsing happens locally with plain browser APIs; no file is uploaded.

import { useCallback, useState } from 'react'
import { Copy, Download, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Cue {
  index: number
  start: number
  end: number
  text: string
}

interface Stats {
  cueCount: number
  wordCount: number
  charCount: number
  totalMs: number
  avgCueMs: number
  maxCps: number
  fastCues: number
  fastCueIndexes: number[]
}

function parseSubtitles(input: string): Cue[] {
  const normalized = input.replace(/\r\n?/g, '\n')
  const blocks = normalized.split(/\n{2,}/).filter((b) => b.trim().length > 0)
  const cues: Cue[] = []

  for (const block of blocks) {
    const lines = block.split('\n')
    let timeLineIndex = -1
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('-->')) {
        timeLineIndex = i
        break
      }
    }
    if (timeLineIndex === -1) continue

    const timeLine = lines[timeLineIndex]
    const timeMatch = timeLine.match(/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/)
    if (!timeMatch) continue

    const toMs = (h: string, m: string, s: string, ms: string) =>
      parseInt(h) * 3600000 + parseInt(m) * 60000 + parseInt(s) * 1000 + parseInt(ms.padEnd(3, '0'))

    const start = toMs(timeMatch[1], timeMatch[2], timeMatch[3], timeMatch[4])
    const end = toMs(timeMatch[5], timeMatch[6], timeMatch[7], timeMatch[8])
    const text = lines.slice(timeLineIndex + 1).join(' ').trim()

    if (text.length > 0) {
      cues.push({ index: cues.length + 1, start, end, text })
    }
  }

  return cues
}

function computeStats(cues: Cue[]): Stats {
  const cueCount = cues.length
  const wordCount = cues.reduce((sum, cue) => sum + cue.text.split(/\s+/).filter(Boolean).length, 0)
  const charCount = cues.reduce((sum, cue) => sum + cue.text.length, 0)
  const totalMs = cueCount > 0 ? cues[cueCount - 1].end - cues[0].start : 0
  const avgCueMs = cueCount > 0 ? Math.round(totalMs / cueCount) : 0

  let maxCps = 0
  let fastCues = 0
  const fastCueIndexes: number[] = []

  for (const cue of cues) {
    const durationMs = cue.end - cue.start
    if (durationMs <= 0) continue
    const cps = cue.text.length / (durationMs / 1000)
    if (cps > maxCps) maxCps = cps
    if (cps > 21) {
      fastCues++
      fastCueIndexes.push(cue.index)
    }
  }

  return { cueCount, wordCount, charCount, totalMs, avgCueMs, maxCps, fastCues, fastCueIndexes }
}

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return h > 0 ? `${h}h ${m}m ${s}s` : m > 0 ? `${m}m ${s}s` : `${s}s`
}

function formatCps(cps: number): string {
  return cps.toFixed(2)
}

function buildReport(cues: Cue[], stats: Stats): string {
  const lines = [
    'Subtitle Stats Report',
    '=====================',
    '',
    `Cues: ${stats.cueCount}`,
    `Words: ${stats.wordCount}`,
    `Characters: ${stats.charCount}`,
    `Total runtime: ${formatDuration(stats.totalMs)}`,
    `Average cue duration: ${formatDuration(stats.avgCueMs)}`,
    `Max reading speed: ${formatCps(stats.maxCps)} CPS`,
    `Cues over 21 CPS: ${stats.fastCues}`,
    '',
    'Fast cues (index: CPS):',
  ]

  for (const idx of stats.fastCueIndexes) {
    const cue = cues[idx - 1]
    if (cue) {
      const durationSec = (cue.end - cue.start) / 1000
      const cps = cue.text.length / durationSec
      lines.push(`  #${idx}: ${formatCps(cps)} CPS — "${cue.text.slice(0, 50)}${cue.text.length > 50 ? '…' : ''}"`)
    }
  }

  return lines.join('\n')
}

export function SubsStatsTool() {
  const [input, setInput] = useState('')
  const [cues, setCues] = useState<Cue[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [report, setReport] = useState('')
  const [settings, setSettings] = useToolSettings('subs-stats', { threshold: 21 })

  const pickFile = useFilePick((file) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setInput(text)
      analyze(text)
    }
    reader.readAsText(file)
  })

  const analyze = useCallback((raw: string) => {
    if (!raw.trim()) {
      toast.error('Paste subtitle content or pick a file first.')
      return
    }
    const parsed = parseSubtitles(raw)
    if (parsed.length === 0) {
      toast.error('No valid SRT/VTT cues found. Check the format.')
      setStats(null)
      setReport('')
      return
    }
    const s = computeStats(parsed)
    setCues(parsed)
    setStats(s)
    setReport(buildReport(parsed, s))
  }, [])

  const handleAnalyze = useCallback(() => {
    analyze(input)
  }, [input, analyze])

  const handleDownload = useCallback(() => {
    if (!report) return
    downloadBlob(report, safeFilename('subtitle-stats.txt'), 'text/plain')
  }, [report])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your subtitle file is parsed in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="subs-input">Subtitle content (SRT or VTT)</Label>
        <Textarea
          id="subs-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste SRT or VTT content here…"
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={handleAnalyze} className="min-h-11 flex-1 sm:flex-none">
          <FileText className="mr-2 h-4 w-4" />
          Analyze
        </Button>
        <Button variant="outline" onClick={pickFile} className="min-h-11 flex-1 sm:flex-none">
          Pick a file
        </Button>
      </div>

      {stats && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{stats.cueCount} cues</Badge>
              <Badge variant="secondary">{stats.wordCount} words</Badge>
              <Badge variant="secondary">{stats.charCount} chars</Badge>
              <Badge variant="secondary">{formatDuration(stats.totalMs)} runtime</Badge>
            </div>
            <Separator />
            <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <div className="rounded-md border bg-background p-3">
                <div className="text-muted-foreground">Average cue length</div>
                <div className="text-lg font-semibold">{formatDuration(stats.avgCueMs)}</div>
              </div>
              <div className="rounded-md border bg-background p-3">
                <div className="text-muted-foreground">Max reading speed</div>
                <div className="text-lg font-semibold">{formatCps(stats.maxCps)} CPS</div>
              </div>
              <div className="rounded-md border bg-background p-3">
                <div className="text-muted-foreground">Cues over 21 CPS</div>
                <div className={`text-lg font-semibold ${stats.fastCues > 0 ? 'text-destructive' : 'text-foreground'}`}>
                  {stats.fastCues}
                </div>
              </div>
              {stats.fastCueIndexes.length > 0 && (
                <div className="rounded-md border bg-background p-3">
                  <div className="text-muted-foreground">Fast cue indexes</div>
                  <div className="text-sm font-medium">{stats.fastCueIndexes.slice(0, 8).join(', ')}{stats.fastCueIndexes.length > 8 ? '…' : ''}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {report && (
        <div className="space-y-2">
          <Label htmlFor="subs-report">Report</Label>
          <pre
            id="subs-report"
            className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border bg-background p-3 text-xs"
          >
            {report}
          </pre>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={() => copyWithFeedback(report)}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

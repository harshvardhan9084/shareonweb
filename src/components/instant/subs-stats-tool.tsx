'use client'

// Subtitle Stats — counts lines, words, and characters in subtitle files
// and flags lines that exceed the 21 CPS reading-speed guideline.
// All parsing happens in this tab via plain browser APIs; nothing is sent
// to any server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { maxCps: 21 }

interface LineStat {
  number: number
  text: string
  duration: number
  cps: number
}

interface Stats {
  lines: number
  words: number
  chars: number
  avgDuration: number
  maxDuration: number
  slowLines: LineStat[]
}

function parseDuration(time: string): number {
  const hms = time.split(':')
  let secs = 0
  if (hms.length === 3) {
    secs = Number(hms[0]) * 3600 + Number(hms[1]) * 60 + Number(hms[2])
  } else if (hms.length === 2) {
    secs = Number(hms[0]) * 60 + Number(hms[1])
  }
  return Number.isFinite(secs) ? secs : 0
}

function parseSubtitles(raw: string): { lines: string[], durations: number[] } {
  const lines: string[] = []
  const durations: number[] = []
  const entries = raw.split(/\n{2,}/)
  for (const entry of entries) {
    const parts = entry.split(/\n/)
    const timeMatch = parts.find(p => p.includes('-->'))
    if (!timeMatch) continue
    const times = timeMatch.split('-->')
    if (times.length !== 2) continue
    const start = parseDuration(times[0].trim())
    const end = parseDuration(times[1].trim())
    const textLines = parts.filter(p => !p.includes('-->') && !/^\d+$/.test(p.trim()))
    const text = textLines.join(' ').trim()
    if (text) {
      lines.push(text)
      durations.push(Math.max(0, end - start))
    }
  }
  return { lines, durations }
}

function computeStats(raw: string, maxCps: number): Stats {
  const { lines, durations } = parseSubtitles(raw)
  let words = 0
  let chars = 0
  let durationSum = 0
  let maxDuration = 0
  const slowLines: LineStat[] = []
  lines.forEach((text, i) => {
    const w = text.split(/\s+/).filter(Boolean).length
    const c = text.replace(/\s/g, '').length
    words += w
    chars += c
    const dur = durations[i] || 0
    durationSum += dur
    maxDuration = Math.max(maxDuration, dur)
    const cps = dur > 0 ? c / dur : 0
    if (cps > maxCps) {
      slowLines.push({ number: i + 1, text, duration: dur, cps })
    }
  })
  return {
    lines: lines.length,
    words,
    chars,
    avgDuration: lines.length ? durationSum / lines.length : 0,
    maxDuration,
    slowLines,
  }
}

function formatDuration(secs: number): string {
  if (secs <= 0) return '0s'
  const m = Math.floor(secs / 60)
  const s = secs - m * 60
  return m > 0 ? `${m}m ${s.toFixed(1)}s` : `${s.toFixed(1)}s`
}

export function SubsStatsTool() {
  const [text, setText] = useState('')
  const [stats, setStats] = useState<Stats | null>(null)
  const [settings, set] = useToolSettings('subs-stats', DEFAULTS)

  const { pick, input } = useFilePick('.srt,.vtt,.txt', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setText(String(reader.result || ''))
      setStats(null)
    }
    reader.readAsText(file)
  })

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste a subtitle file or pick one first.')
      return
    }
    setStats(computeStats(text, settings.maxCps))
  }, [text, settings.maxCps])

  const buildReport = useCallback(() => {
    if (!stats) return ''
    const lines = [
      `Subtitle Stats Report`,
      `Total lines: ${stats.lines}`,
      `Total words: ${stats.words}`,
      `Total characters: ${stats.chars}`,
      `Average line duration: ${formatDuration(stats.avgDuration)}`,
      `Longest line duration: ${formatDuration(stats.maxDuration)}`,
      `CPS threshold: ${settings.maxCps}`,
      `Lines over threshold: ${stats.slowLines.length}`,
    ]
    if (stats.slowLines.length) {
      lines.push('', 'Over-threshold lines:')
      stats.slowLines.slice(0, 10).forEach(l => {
        lines.push(`  #${l.number} (${l.cps.toFixed(1)} CPS, ${formatDuration(l.duration)}): ${l.text}`)
      })
    }
    return lines.join('\n')
  }, [stats, settings.maxCps])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Subtitle parsing happens in this tab. Your files never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="subtitle-input">Subtitle content</Label>
        <Textarea
          id="subtitle-input"
          value={text}
          onChange={(e) => { setText(e.target.value); setStats(null) }}
          placeholder="Paste SRT or VTT content here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Analyze</Button>
        <Button onClick={pick} variant="outline" className="min-h-11">Pick file</Button>
        <TwoStepClear question="Clear all subtitle content?" onErase={() => { setText(''); setStats(null) }} />
      </div>
      {input}
      {stats && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Lines</p>
                <p className="text-2xl font-bold">{stats.lines}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Words</p>
                <p className="text-2xl font-bold">{stats.words}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Chars</p>
                <p className="text-2xl font-bold">{stats.chars}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">Avg duration</p>
                <p className="text-2xl font-bold">{formatDuration(stats.avgDuration)}</p>
              </CardContent>
            </Card>
          </div>
          <Card className={stats.slowLines.length ? 'border-destructive' : ''}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                <p className="font-medium">CPS check</p>
                <Badge variant={stats.slowLines.length ? 'destructive' : 'default'}>
                  {stats.slowLines.length} over {settings.maxCps} CPS
                </Badge>
              </div>
              {stats.slowLines.length > 0 ? (
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {stats.slowLines.slice(0, 20).map(l => (
                    <p key={l.number} className="text-sm">
                      <span className="font-medium">#{l.number}</span> — {l.cps.toFixed(1)} CPS ({formatDuration(l.duration)}) — {l.text}
                    </p>
                  ))}
                  {stats.slowLines.length > 20 && <p className="text-sm text-muted-foreground">…and {stats.slowLines.length - 20} more</p>}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">All lines are within the {settings.maxCps} CPS readability guideline.</p>
              )}
            </CardContent>
          </Card>
          <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(buildReport())}>
            Copy report
          </Button>
        </div>
      )}
    </div>
  )
}
'use client'

// Timeline Script Generator — splits a pasted narration into sentences and
// assigns each to a segment of a 30/60/90-second timeline, with reading-speed
// estimates. Runs 100% on-device; no text ever leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { duration: '60', speed: 'normal' }

const SPEED_WORDS_PER_SEC = { slow: 2.2, normal: 2.8, fast: 3.4 }
const SPEED_LABEL = { slow: 'Slow', normal: 'Normal', fast: 'Fast' }

function splitSentences(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

export function VideoTimelineScriptTool() {
  const [script, setScript] = useState('')
  const [settings, set] = useToolSettings('video-timeline-script', DEFAULTS)

  const totalSeconds = Number(settings.duration)
  const wps = SPEED_WORDS_PER_SEC[settings.speed as keyof typeof SPEED_WORDS_PER_SEC] ?? 2.8

  const segments = useMemo(() => {
    const sentences = splitSentences(script)
    if (!sentences.length) return []

    const raw = sentences.map((sentence) => {
      const wordCount = sentence.split(/\s+/).length
      const estimated = Math.max(1, Math.round(wordCount / wps))
      return { sentence, estimated }
    })

    const rawTotal = raw.reduce((sum, s) => sum + s.estimated, 0)
    const scale = totalSeconds / rawTotal
    let elapsed = 0

    return raw.map((s, i) => {
      const scaled = i === raw.length - 1
        ? totalSeconds - elapsed
        : Math.max(1, Math.round(s.estimated * scale))
      const start = elapsed
      elapsed += scaled
      return { ...s, start, scaled }
    })
  }, [script, totalSeconds, wps])

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0')
    const s = Math.floor(sec % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const buildShootingList = useCallback(() => {
    if (!segments.length) return ''
    const lines = segments.map(
      (seg, i) =>
        `${i + 1}. ${formatTime(seg.start)} – ${formatTime(seg.start + seg.scaled)} (${seg.scaled}s) ${seg.sentence}`
    )
    return `Timeline Script — ${totalSeconds}s total\n\n` + lines.join('\n')
  }, [segments, totalSeconds])

  const handleCopy = useCallback(() => {
    const list = buildShootingList()
    if (!list) {
      toast.error('Paste a script first.')
      return
    }
    copyWithFeedback(list)
  }, [buildShootingList])

  const handleDownload = useCallback(() => {
    if (!segments.length) {
      toast.error('Paste a script first.')
      return
    }
    const header = 'Segment,Start,End,Seconds,Sentence\n'
    const rows = segments
      .map(
        (seg, i) =>
          `${i + 1},${formatTime(seg.start)},${formatTime(seg.start + seg.scaled)},${seg.scaled},"${seg.sentence.replace(/"/g, '""')}"`
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'timeline-script.csv')
  }, [segments])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your script is processed right here in your browser — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="script-input">Narration script</Label>
        <Textarea
          id="script-input"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Paste your narration script here…"
          className="min-h-32 min-h-11"
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => setScript('')}>
            Clear
          </Button>
          <TwoStepClear
            question="Clear the script?"
            onErase={() => setScript('')}
            trigger={<Button variant="outline" size="sm" className="min-h-11">Clear</Button>}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label htmlFor="duration-select">Total duration</Label>
          <Select
            value={settings.duration}
            onValueChange={(v) => set({ duration: v })}
          >
            <SelectTrigger id="duration-select" className="min-h-11 w-36">
              <SelectValue placeholder="Duration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 seconds</SelectItem>
              <SelectItem value="60">60 seconds</SelectItem>
              <SelectItem value="90">90 seconds</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="speed-select">Reading speed</Label>
          <Select value={settings.speed} onValueChange={(v) => set({ speed: v })}>
            <SelectTrigger id="speed-select" className="min-h-11 w-36">
              <SelectValue placeholder="Speed" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SPEED_LABEL).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          Copy shooting list
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          Download CSV
        </Button>
      </div>

      {segments.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Timeline</h2>
          <div className="max-h-80 space-y-1 overflow-y-auto rounded-md border border-border p-3">
            {segments.map((seg, i) => (
              <div key={i} className="flex gap-3 text-sm">
                <span className="w-24 shrink-0 font-mono text-muted-foreground">
                  {formatTime(seg.start)} – {formatTime(seg.start + seg.scaled)}
                </span>
                <span className="w-10 shrink-0 text-muted-foreground">{seg.scaled}s</span>
                <span>{seg.sentence}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
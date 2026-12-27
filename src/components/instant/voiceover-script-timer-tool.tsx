'use client'

// Voiceover Script Timer — paste a script, estimate duration, get timed chunks
// with pause markers, and download a printable cue sheet. All processing uses
// the Web Audio API and text analysis in this tab — nothing leaves the device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import {
  copyWithFeedback,
  downloadBlob,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  wpm: 150 as number,
  targetSeconds: 60 as number,
  chunkMinutes: 1 as number,
}

interface Section {
  text: string
  start: number
  end: number
  words: number
  flagged: 'short' | 'long' | null
}

function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

function splitSections(text: string, chunkMinutes: number): string[] {
  const words = text.trim().split(/\s+/)
  const perChunk = Math.max(1, Math.round(chunkMinutes * 150))
  const chunks: string[] = []
  for (let i = 0; i < words.length; i += perChunk) {
    chunks.push(words.slice(i, i + perChunk).join(' '))
  }
  return chunks
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.round(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function buildCueSheet(
  sections: Section[],
  totalSeconds: number,
  wpm: number,
): Blob {
  const lines = [
    'Voiceover Cue Sheet',
    `Total duration: ${formatTime(totalSeconds)}`,
    `Speaking speed: ${wpm} WPM`,
    '',
  ]
  sections.forEach((s, i) => {
    lines.push(`Section ${i + 1} | ${formatTime(s.start)} – ${formatTime(s.end)}`)
    lines.push(s.text)
    lines.push('')
  })
  return new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
}

export function VoiceoverScriptTimerTool() {
  const [script, setScript] = useState('')
  const [recording, setRecording] = useState(false)
  const [recordedWpm, setRecordedWpm] = useState<number | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const [settings, set] = useToolSettings('voiceover-script-timer', DEFAULTS)

  const totalWords = useMemo(() => countWords(script), [script])

  const effectiveWpm = recordedWpm ?? settings.wpm
  const totalSeconds = useMemo(() => {
    if (!totalWords) return 0
    return Math.round((totalWords / effectiveWpm) * 60)
  }, [totalWords, effectiveWpm])

  const sections = useMemo(() => {
    if (!totalWords) return []
    const chunks = splitSections(script, settings.chunkMinutes)
    let cursor = 0
    return chunks.map((text) => {
      const words = countWords(text)
      const start = cursor
      const duration = Math.round((words / effectiveWpm) * 60)
      cursor += duration
      return {
        text,
        start,
        end: cursor,
        words,
        flagged: duration > settings.targetSeconds ? 'long' : duration < settings.targetSeconds * 0.5 ? 'short' : null,
      } as Section
    })
  }, [script, totalWords, effectiveWpm, settings.chunkMinutes, settings.targetSeconds])

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => chunks.push(e.data)
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' })
        const buffer = await blob.arrayBuffer()
        const audioCtx = new AudioContext()
        const audioBuffer = await audioCtx.decodeAudioData(buffer)
        const duration = audioBuffer.duration
        if (duration < 1) {
          toast.error('Recording too short — speak for a few seconds.')
          return
        }
        const wpm = Math.round((totalWords / duration) * 60)
        setRecordedWpm(wpm)
        toast.success(`Recorded pace: ${wpm} WPM`)
        stream.getTracks().forEach((t) => t.stop())
      }
      mediaRecorderRef.current = recorder
      recorder.start()
      setRecording(true)
    } catch {
      toast.error('Microphone access denied or unavailable.')
    }
  }, [totalWords])

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop()
    setRecording(false)
  }, [])

  const downloadCue = useCallback(() => {
    if (!sections.length) {
      toast.error('Paste a script first.')
      return
    }
    const blob = buildCueSheet(sections, totalSeconds, effectiveWpm)
    downloadBlob(blob, 'voiceover-cue-sheet.txt')
  }, [sections, totalSeconds, effectiveWpm])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your script and microphone audio are processed in this tab and never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="script">Script</Label>
        <Textarea
          id="script"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="Paste your voiceover script here…"
          className="min-h-40"
        />
        <TwoStepClear
          question="Clear the script?"
          onErase={() => setScript('')}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="wpm">Speaking speed (WPM)</Label>
          <Input
            id="wpm"
            type="number"
            min={50}
            max={300}
            value={settings.wpm}
            onChange={(e) => set({ wpm: Number(e.target.value) || 150 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target">Target duration (seconds)</Label>
          <Input
            id="target"
            type="number"
            min={10}
            max={600}
            value={settings.targetSeconds}
            onChange={(e) => set({ targetSeconds: Number(e.target.value) || 60 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="chunk">Chunk length (minutes)</Label>
          <Select
            value={String(settings.chunkMinutes)}
            onValueChange={(v) => set({ chunkMinutes: Number(v) })}
          >
            <SelectTrigger id="chunk" className="min-h-11">
              <span>{settings.chunkMinutes} min</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0.5">30 sec</SelectItem>
              <SelectItem value="1">1 min</SelectItem>
              <SelectItem value="2">2 min</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={recording ? stopRecording : startRecording}
          variant={recording ? 'destructive' : 'default'}
          className="min-h-11"
        >
          {recording ? 'Stop Recording' : 'Record My Pace'}
        </Button>
        {recordedWpm && (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => { setRecordedWpm(null); toast.success('Using manual WPM again.') }}
          >
            Clear Recording
          </Button>
        )}
      </div>

      {totalWords > 0 && (
        <div className="rounded-lg border bg-background p-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="text-muted-foreground">Words: <strong className="text-foreground">{totalWords}</strong></span>
            <span className="text-muted-foreground">Estimated: <strong className="text-foreground">{formatTime(totalSeconds)}</strong></span>
            {recordedWpm && (
              <span className="text-muted-foreground">Measured pace: <strong className="text-foreground">{recordedWpm} WPM</strong></span>
            )}
          </div>
        </div>
      )}

      {sections.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Timed Sections</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCue}>
              Download Cue Sheet
            </Button>
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {sections.map((s, i) => (
              <div
                key={i}
                className={`rounded-md border p-3 text-sm ${
                  s.flagged === 'long'
                    ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
                    : s.flagged === 'short'
                      ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'
                      : 'border-border bg-background'
                }`}
              >
                <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                  <span>#{i + 1} · {formatTime(s.start)} – {formatTime(s.end)}</span>
                  <span>{s.words} words</span>
                </div>
                <p className="line-clamp-2">{s.text}</p>
                {s.flagged && (
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    {s.flagged === 'long' ? 'Over target — consider cutting.' : 'Well under target — may need more.'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {totalWords > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => copyWithFeedback(`Words: ${totalWords}\nEstimated duration: ${formatTime(totalSeconds)}\nSections: ${sections.length}`)}
          >
            Copy Summary
          </Button>
        </div>
      )}
    </div>
  )
}
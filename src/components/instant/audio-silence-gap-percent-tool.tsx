'use client'

// Silence Gap Analyzer — decodes an audio file with the Web Audio API,
// finds silent regions below a loudness threshold, and shows them on a
// mini waveform with jump-to-gap playback. All processing stays in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Play, Pause, Download, Copy } from 'lucide-react'
import { useFilePick, PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { threshold: 0.02, minGap: 0.25 }

interface Gap { start: number; end: number }

interface Analysis {
  duration: number
  gaps: Gap[]
  silenceMs: number
  percent: number
  peaks: number[]
  sampleRate: number
}

function decodeAudio(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    const ctx = new AudioContext()
    ctx.decodeAudioData(arrayBuffer, (buffer) => {
      resolve(buffer)
      void ctx.close()
    }, reject)
  })
}

function analyze(buffer: AudioBuffer, threshold: number, minGap: number): Analysis {
  const channel = buffer.getChannelData(0)
  const hop = Math.max(1, Math.floor(channel.length / 2000))
  const peaks: number[] = []
  let max = 1e-6
  for (let i = 0; i < channel.length; i += hop) {
    const v = Math.abs(channel[i])
    if (v > max) max = v
    peaks.push(v)
  }
  const normalized = peaks.map((v) => v / max)
  const silent = normalized.map((v) => v < threshold)
  const gapLen = Math.max(1, Math.floor(minGap * buffer.sampleRate / hop))
  const gaps: Gap[] = []
  let i = 0
  while (i < silent.length) {
    if (silent[i]) {
      let j = i
      while (j < silent.length && silent[j]) j++
      if (j - i >= gapLen) {
        gaps.push({ start: i * hop / buffer.sampleRate, end: j * hop / buffer.sampleRate })
      }
      i = j
    } else {
      i++
    }
  }
  const silenceMs = gaps.reduce((sum, g) => sum + (g.end - g.start) * 1000, 0)
  const percent = buffer.duration > 0 ? (silenceMs / 1000 / buffer.duration) * 100 : 0
  return { duration: buffer.duration, gaps, silenceMs, percent, peaks: normalized, sampleRate: buffer.sampleRate }
}

export function AudioSilenceGapPercentTool() {
  const [settings, set] = useToolSettings('audio-silence-gap-percent', DEFAULTS)
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [fileName, setFileName] = useState('')
  const [playing, setPlaying] = useState<number | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlRef = useRef<string>('')

  const handleFiles = useCallback(async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      const arrayBuffer = await file.arrayBuffer()
      const buffer = await decodeAudio(arrayBuffer)
      const result = analyze(buffer, settings.threshold, settings.minGap)
      setAnalysis(result)
      setFileName(file.name)
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      urlRef.current = URL.createObjectURL(file)
      if (audioRef.current) audioRef.current.pause()
      setPlaying(null)
      if (result.gaps.length === 0) {
        toast.success('No silence gaps found — zero gap time.')
      }
    } catch {
      toast.error('Could not decode that audio file. Try a WAV or MP3.')
    }
  }, [settings.threshold, settings.minGap])

  const { pick, input } = useFilePick('audio/*', false, false, handleFiles)

  const jumpToGap = useCallback((index: number) => {
    if (!analysis || !urlRef.current) return
    const audio = audioRef.current
    if (!audio) return
    const gap = analysis.gaps[index]
    if (playing === index) {
      audio.pause()
      setPlaying(null)
    } else {
      audio.src = urlRef.current
      audio.currentTime = gap.start
      void audio.play()
      setPlaying(index)
      audio.onended = () => setPlaying(null)
    }
  }, [analysis, playing])

  const exportCsv = useCallback(() => {
    if (!analysis) return
    const rows = [
      ['file', fileName],
      ['duration_s', analysis.duration.toFixed(3)],
      ['silence_s', (analysis.silenceMs / 1000).toFixed(3)],
      ['silence_percent', analysis.percent.toFixed(2)],
      ['gap_count', String(analysis.gaps.length)],
      ['', ''],
      ['gap_start_s', 'gap_end_s', 'gap_duration_s'],
      ...analysis.gaps.map((g) => [g.start.toFixed(3), g.end.toFixed(3), (g.end - g.start).toFixed(3)]),
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'silence-gaps.csv')
  }, [analysis, fileName])

  const summaryText = analysis
    ? `${fileName}: ${analysis.percent.toFixed(1)}% silence, ${(analysis.silenceMs / 1000).toFixed(1)}s of ${analysis.duration.toFixed(1)}s, ${analysis.gaps.length} gap(s)`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Audio is decoded with the Web Audio API in this tab — nothing ever leaves your device." />
      {input}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={pick} className="min-h-11">Choose audio file</Button>
        <span className="text-sm text-muted-foreground">WAV, MP3, OGG — processed here.</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="threshold">Silence threshold</Label>
          <Slider
            id="threshold"
            value={[settings.threshold]}
            onValueChange={(v) => set({ threshold: v[0] })}
            min={0.001}
            max={0.2}
            step={0.001}
            className="min-h-11"
          />
          <p className="text-xs text-muted-foreground">Loudness below this is treated as silence.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="minGap">Minimum gap length</Label>
          <Select value={String(settings.minGap)} onValueChange={(v) => set({ minGap: parseFloat(v) })}>
            <SelectTrigger id="minGap" className="min-h-11 w-full">
              <span>{settings.minGap}s</span>
            </SelectTrigger>
          </Select>
          <p className="text-xs text-muted-foreground">Shorter quiet moments are ignored.</p>
        </div>
      </div>

      {analysis && (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">{fileName}</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summaryText)}>
                <Copy className="mr-1 h-4 w-4" /> Copy summary
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={exportCsv}>
                <Download className="mr-1 h-4 w-4" /> CSV
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <div className="rounded-md bg-background p-2">
              <span className="text-muted-foreground">Duration </span>
              <span className="font-medium">{analysis.duration.toFixed(1)}s</span>
            </div>
            <div className="rounded-md bg-background p-2">
              <span className="text-muted-foreground">Silence </span>
              <span className="font-medium">{(analysis.silenceMs / 1000).toFixed(1)}s</span>
            </div>
            <div className="rounded-md bg-background p-2">
              <span className="text-muted-foreground">Gaps </span>
              <span className="font-medium">{analysis.gaps.length}</span>
            </div>
            <div className="rounded-md bg-primary/10 p-2">
              <span className="text-muted-foreground">Silence share </span>
              <span className="font-medium text-primary">{analysis.percent.toFixed(1)}%</span>
            </div>
          </div>

          <div className="flex h-16 items-end gap-px overflow-hidden rounded-md border border-border bg-background">
            {analysis.peaks.map((v, i) => {
              const inGap = analysis.gaps.some((g) => i / analysis.peaks.length >= g.start / analysis.duration && i / analysis.peaks.length <= g.end / analysis.duration)
              return (
                <div
                  key={i}
                  className={`flex-1 ${inGap ? 'bg-destructive/70' : 'bg-primary/70'}`}
                  style={{ height: `${Math.max(4, v * 100)}%` }}
                />
              )
            })}
          </div>

          {analysis.gaps.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">Silent gaps</p>
              {analysis.gaps.map((gap, i) => (
                <div key={i} className="flex items-center justify-between gap-2 rounded-md border border-border p-2">
                  <span className="text-sm">
                    Gap {i + 1}: {gap.start.toFixed(1)}s – {gap.end.toFixed(1)}s ({((gap.end - gap.start) * 1000).toFixed(0)}ms)
                  </span>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => jumpToGap(i)}>
                    {playing === i ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {playing === i ? 'Pause' : 'Play'}
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No silent gaps found — zero gap time.</p>
          )}
        </div>
      )}

      <audio ref={audioRef} className="hidden" />
    </div>
  )
}

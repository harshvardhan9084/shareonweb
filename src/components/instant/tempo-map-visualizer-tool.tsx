'use client'

// Tempo Map Visualizer — plot tempo changes as a beat-based curve, hear a
// click-track preview, and export a soundtrack or text timeline. All
// processing uses Canvas and WebAudio APIs on this device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { beatsPerBar: 4 }

type TempoEntry = { time: number; bpm: number }

function parseEntries(text: string): TempoEntry[] {
  const entries: TempoEntry[] = []
  for (const line of text.split(/[\n,;]+/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const m = trimmed.match(/^(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\s+(\d+(?:\.\d+)?)$/)
    if (m) {
      const min = parseInt(m[1], 10)
      const sec = parseInt(m[2], 10)
      const frac = m[3] ? parseFloat('0.' + m[3]) : 0
      const time = min * 60 + sec + frac
      const bpm = parseFloat(m[4])
      if (bpm > 0) entries.push({ time, bpm })
    } else {
      const parts = trimmed.split(/\s+/)
      if (parts.length === 2) {
        const time = parseFloat(parts[0])
        const bpm = parseFloat(parts[1])
        if (!isNaN(time) && bpm > 0) entries.push({ time, bpm })
      }
    }
  }
  return entries.sort((a, b) => a.time - b.time)
}

function bpmAt(entries: TempoEntry[], time: number): number {
  if (entries.length === 0) return 120
  if (time <= entries[0].time) return entries[0].bpm
  for (let i = 1; i < entries.length; i++) {
    if (time <= entries[i].time) {
      const t0 = entries[i - 1].time
      const t1 = entries[i].time
      const frac = (time - t0) / (t1 - t0)
      return entries[i - 1].bpm + frac * (entries[i].bpm - entries[i - 1].bpm)
    }
  }
  return entries[entries.length - 1].bpm
}

function buildClickTrack(entries: TempoEntry[], totalDuration: number, beatsPerBar: number): Blob {
  const sampleRate = 44100
  const duration = Math.max(totalDuration, 1)
  const numSamples = Math.floor(sampleRate * duration)
  const buffer = new AudioBuffer({ length: numSamples, sampleRate })
  const data = buffer.getChannelData(0)
  const clickDur = 0.03
  const clickFreq = 1200
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate
    const bpm = bpmAt(entries, t)
    const beatDur = 60 / bpm
    const beatPos = t / beatDur
    const beatIndex = Math.floor(beatPos)
    const withinBeat = beatPos - beatIndex
    const isDownbeat = beatIndex % beatsPerBar === 0
    if (withinBeat < clickDur) {
      const env = Math.sin(Math.PI * withinBeat / clickDur)
      const freq = isDownbeat ? 1800 : clickFreq
      data[i] += env * Math.sin(2 * Math.PI * freq * withinBeat) * 0.5
    }
  }
  const wav = new ArrayBuffer(44 + numSamples * 2)
  const view = new DataView(wav)
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
  }
  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + numSamples * 2, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, numSamples * 2, true)
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, data[i]))
    view.setInt16(44 + i * 2, s * 32767, true)
  }
  return new Blob([wav], { type: 'audio/wav' })
}

export function TempoMapVisualizerTool() {
  const [input, setInput] = useState('0:00 120\n0:30 140\n1:00 120')
  const [totalDuration, setTotalDuration] = useState('120')
  const [previewStart, setPreviewStart] = useState('0')
  const [previewEnd, setPreviewEnd] = useState('30')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const [settings, set] = useToolSettings('tempo-map-visualizer', DEFAULTS)

  const entries = useMemo(() => parseEntries(input), [input])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)
    const dur = parseFloat(totalDuration) || 60
    const maxBpm = Math.max(...entries.map(e => e.bpm), 200)
    const minBpm = Math.min(...entries.map(e => e.bpm), 60)
    const pad = 30
    const plotW = w - pad * 2
    const plotH = h - pad * 2
    ctx.strokeStyle = 'hsl(var(--border))'
    ctx.fillStyle = 'hsl(var(--muted-foreground))'
    ctx.font = '10px sans-serif'
    for (let i = 0; i <= 4; i++) {
      const y = pad + (plotH / 4) * i
      ctx.beginPath()
      ctx.moveTo(pad, y)
      ctx.lineTo(w - pad, y)
      ctx.stroke()
      const val = maxBpm - (maxBpm - minBpm) * (i / 4)
      ctx.fillText(Math.round(val).toString(), 4, y + 3)
    }
    const beatDur = 60 / (maxBpm + minBpm) / 2
    const beats = Math.floor(dur / beatDur)
    for (let i = 0; i <= beats; i += settings.beatsPerBar) {
      const x = pad + (i / beats) * plotW
      ctx.beginPath()
      ctx.moveTo(x, pad)
      ctx.lineTo(x, h - pad)
      ctx.strokeStyle = 'hsl(var(--border))'
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.strokeStyle = 'hsl(var(--primary))'
    ctx.lineWidth = 2
    for (let i = 0; i <= w; i++) {
      const t = (i / w) * dur
      const bpm = bpmAt(entries, t)
      const y = pad + (1 - (bpm - minBpm) / (maxBpm - minBpm)) * plotH
      if (i === 0) ctx.moveTo(i, y)
      else ctx.lineTo(i, y)
    }
    ctx.stroke()
    for (const e of entries) {
      const x = pad + (e.time / dur) * plotW
      const y = pad + (1 - (e.bpm - minBpm) / (maxBpm - minBpm)) * plotH
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fillStyle = 'hsl(var(--primary))'
      ctx.fill()
    }
  }, [entries, totalDuration, settings.beatsPerBar])

  const handlePreview = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Add at least one tempo entry.')
      return
    }
    const start = parseFloat(previewStart) || 0
    const end = parseFloat(previewEnd) || 30
    if (end <= start) {
      toast.error('Preview end must be after start.')
      return
    }
    const blob = buildClickTrack(entries, end, settings.beatsPerBar)
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext()
    const ctx = audioCtxRef.current
    ctx.resume().then(() => {
      blob.arrayBuffer().then(buf => {
        ctx.decodeAudioData(buf).then(audioBuf => {
          const src = ctx.createBufferSource()
          src.buffer = audioBuf
          src.connect(ctx.destination)
          src.start(0, start)
        })
      })
    })
  }, [entries, previewStart, previewEnd, settings.beatsPerBar])

  const handleExportWav = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Add tempo entries first.')
      return
    }
    const dur = parseFloat(totalDuration) || 60
    const blob = buildClickTrack(entries, dur, settings.beatsPerBar)
    downloadBlob(blob, 'tempo-map-clicktrack.wav')
  }, [entries, totalDuration, settings.beatsPerBar])

  const handleExportText = useCallback(() => {
    if (entries.length === 0) {
      toast.error('Add tempo entries first.')
      return
    }
    const lines = entries.map(e => {
      const min = Math.floor(e.time / 60)
      const sec = Math.floor(e.time % 60)
      return `${min}:${sec.toString().padStart(2, '0')} ${e.bpm.toFixed(1)}`
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'tempo-map-timeline.txt')
  }, [entries])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your tempo map never leaves your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tempo-input">Tempo changes (time BPM per line)</Label>
          <Textarea
            id="tempo-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={5}
            className="min-h-11 font-mono text-sm"
            placeholder="0:00 120"
          />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => setInput('0:00 120\n0:30 140\n1:00 120')}>Load example</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setInput(''); toast.info('Input cleared.') }}>Clear</Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="duration">Total duration (seconds)</Label>
          <Input id="duration" type="number" min="1" value={totalDuration} onChange={(e) => setTotalDuration(e.target.value)} className="min-h-11" />
          <Label htmlFor="beats">Beats per bar</Label>
          <Select value={settings.beatsPerBar.toString()} onValueChange={(v) => set({ beatsPerBar: parseInt(v, 10) })}>
            <SelectTrigger id="beats" className="min-h-11 w-full">
              <SelectValue placeholder="Beats per bar" />
            </SelectTrigger>
            <SelectContent>
              {[3, 4, 6, 8].map(b => <SelectItem key={b} value={b.toString()}>{b}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <canvas ref={canvasRef} className="h-64 w-full rounded-md border bg-background" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="preview-start">Preview start (seconds)</Label>
          <Input id="preview-start" type="number" min="0" value={previewStart} onChange={(e) => setPreviewStart(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="preview-end">Preview end (seconds)</Label>
          <Input id="preview-end" type="number" min="1" value={previewEnd} onChange={(e) => setPreviewEnd(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handlePreview} className="min-h-11">Preview click track</Button>
        <Button variant="outline" onClick={handleExportWav} className="min-h-11">Export soundtrack (WAV)</Button>
        <Button variant="outline" onClick={handleExportText} className="min-h-11">Export text timeline</Button>
      </div>
    </div>
  )
}

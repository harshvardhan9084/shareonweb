'use client'

// Tuning Fork — a reference tone generator for instrument tuning.
// Uses the Web Audio API to synthesize sine waves entirely on-device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Play, Square } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const NOTES = [
  { name: 'A0', freq: 27.5 },
  { name: 'A1', freq: 55 },
  { name: 'A2', freq: 110 },
  { name: 'A3', freq: 220 },
  { name: 'A4', freq: 440 },
  { name: 'A5', freq: 880 },
  { name: 'A6', freq: 1760 },
]

const STANDARDS = [
  { label: 'A440 (standard)', a4: 440 },
  { label: 'A432 (low)', a4: 432 },
  { label: 'A442 (orchestral)', a4: 442 },
]

export function TuningForkTool() {
  const settings = useToolSettings('sow-tuning-fork-settings-v1', {
    standard: '440',
    volume: 0.5,
    note: 'A4',
  })

  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const oscRef = useRef<OscillatorNode | null>(null)
  const gainRef = useRef<GainNode | null>(null)

  const standard = STANDARDS.find((s) => s.a4.toString() === settings.standard) ?? STANDARDS[0]
  const note = NOTES.find((n) => n.name === settings.note) ?? NOTES[4]
  const freq = note.freq * (standard.a4 / 440)

  const cleanup = useCallback(() => {
    if (oscRef.current) {
      try { oscRef.current.stop() } catch { /* already stopped */ }
      oscRef.current.disconnect()
      oscRef.current = null
    }
    if (gainRef.current) {
      gainRef.current.disconnect()
      gainRef.current = null
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close()
      audioCtxRef.current = null
    }
    setIsPlaying(false)
  }, [])

  useEffect(() => cleanup, [cleanup])

  const play = useCallback(() => {
    if (isPlaying) { cleanup(); return }
    try {
      const ctx = new AudioContext()
      audioCtxRef.current = ctx
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.value = 0
      osc.connect(gain)
      gain.connect(ctx.destination)
      const now = ctx.currentTime
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(settings.volume, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5)
      osc.start(now)
      osc.stop(now + 3.6)
      osc.onended = () => {
        try { osc.disconnect() } catch {}
        try { gain.disconnect() } catch {}
        setIsPlaying(false)
      }
      oscRef.current = osc
      gainRef.current = gain
      setIsPlaying(true)
    } catch {
      toast.error('Could not start audio on this device.')
    }
  }, [freq, isPlaying, settings.volume, cleanup])

  const downloadTone = useCallback(() => {
    const sampleRate = 44100
    const duration = 3.5
    const n = Math.floor(sampleRate * duration)
    const buffer = new Float32Array(n)
    const decay = 0.001
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate
      const env = Math.min(1, t / 0.02) * Math.exp(-decay * t)
      buffer[i] = Math.sin(2 * Math.PI * freq * t) * env * settings.volume
    }
    const wav = new ArrayBuffer(44 + n * 2)
    const view = new DataView(wav)
    const writeStr = (offset: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
    }
    writeStr(0, 'RIFF')
    view.setUint32(4, 36 + n * 2, true)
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
    view.setUint32(40, n * 2, true)
    for (let i = 0; i < n; i++) {
      view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, buffer[i])) * 32767, true)
    }
    const blob = new Blob([wav], { type: 'audio/wav' })
    downloadBlob(blob, safeFilename(`tuning-${settings.note}-${Math.round(freq)}hz.wav`))
  }, [freq, settings.note, settings.volume])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the Web Audio API. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="note-select">Note</Label>
          <Select value={settings.note} onValueChange={(v) => settings.set({ note: v })}>
            <SelectTrigger id="note-select" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NOTES.map((n) => (
                <SelectItem key={n.name} value={n.name}>{n.name} — {Math.round(n.freq * (standard.a4 / 440))} Hz</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="standard-select">Concert pitch</Label>
          <Select value={settings.standard} onValueChange={(v) => settings.set({ standard: v })}>
            <SelectTrigger id="standard-select" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STANDARDS.map((s) => (
                <SelectItem key={s.a4} value={s.a4.toString()}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="volume-slider">Volume</Label>
        <Slider
          id="volume-slider"
          min={0}
          max={1}
          step={0.05}
          value={[settings.volume]}
          onValueChange={([v]) => settings.set({ volume: v })}
          className="min-h-11"
        />
        <p className="text-sm text-muted-foreground">{Math.round(settings.volume * 100)}%</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={play} className="min-h-11 flex-1 sm:flex-none">
          {isPlaying ? <><Square className="mr-2 h-4 w-4" /> Stop</> : <><Play className="mr-2 h-4 w-4" /> Play {Math.round(freq)} Hz</>}
        </Button>
        <Button onClick={downloadTone} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" /> Download WAV
        </Button>
      </div>
      <div className="rounded-md border bg-background p-3 text-sm">
        <span className="font-medium">Frequency:</span> {freq.toFixed(2)} Hz
      </div>
    </div>
  )
}